import { createRequire } from "node:module";
import { analyze, type Analysis } from "./analyze.ts";
import { DEFAULTS, loadConfig, type Config } from "./config.ts";
import { WEIGHTS, scoreLayers, type LayerScore } from "./score.ts";

const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

const HELP = `diffcarve ${version}

Usage:
  diffcarve analyze <branch> [--dry-run]
                               Split a branch's diff into dependency-ordered layers
                               and score each one. Diffs against the merge base with
                               HEAD, so run it from the branch the PR targets.
                               --dry-run prints the proposed stack as the markdown
                               a PR comment would carry. Budgets, the pass line
                               and excluded files come from diffcarve.yml on HEAD.
  diffcarve --version          Print the version
  diffcarve --help             Print this help
`;

type Io = { out: (s: string) => void; err: (s: string) => void };

const defaultIo: Io = {
  out: (s) => process.stdout.write(s),
  err: (s) => process.stderr.write(s),
};

// Returns the process exit code. Kept free of process.exit so tests can call it.
export function run(argv: string[], io: Io = defaultIo, cwd = process.cwd()): number {
  const [cmd] = argv;
  if (cmd === undefined || cmd === "--help" || cmd === "-h") {
    io.out(HELP);
    return 0;
  }
  if (cmd === "--version" || cmd === "-v") {
    io.out(`${version}\n`);
    return 0;
  }
  if (cmd === "analyze") {
    const args = argv.slice(1);
    const dryRun = args.includes("--dry-run");
    const [branch, ...extra] = args.filter((x) => x !== "--dry-run");
    if (branch === undefined || extra.length) {
      io.err("Usage: diffcarve analyze <branch> [--dry-run]\n");
      return 1;
    }
    const start = performance.now();
    let a: Analysis;
    let config: Config;
    try {
      config = loadConfig(cwd, "HEAD");
      a = analyze(cwd, branch, "HEAD", config.languages.typescript.exclude);
    } catch (e) {
      // git failures carry the useful text on stderr.
      const msg = (e as { stderr?: string }).stderr?.trim() || (e as Error).message;
      io.err(`diffcarve: could not analyze ${branch}: ${msg}\n`);
      return 1;
    }
    io.out((dryRun ? markdown : format)(a, (performance.now() - start) / 1000, config));
    return 0;
  }
  io.err(`Unknown command: ${cmd}\n\n${HELP}`);
  return 1;
}

export function format(a: Analysis, seconds: number, config: Config = DEFAULTS): string {
  const base = a.mergeBase.slice(0, 7);
  if (a.changed.length === 0) return `${a.branch} changes nothing since merge base ${base}. Nothing to partition.\n`;
  if (a.changed.length === 1) return `${a.branch} changes one file (${a.changed[0]}). Nothing to partition.\n`;
  let s = `${a.branch}: ${a.changed.length} files changed since merge base ${base}, ${a.layers.length} layers.\n`;
  const scores = scoreLayers(a, config);
  a.layers.forEach((files, i) => {
    const l = scores[i];
    s += `\nLayer ${i + 1}: score ${l.score}, ${l.pass ? "pass" : "fail"} (${l.lines} lines, ${l.files} files, `;
    s += `complexity ${signed(l.complexity)}, ${l.reverseDeps} reverse deps)\n`;
    for (const f of files) {
      const deps = a.imports.get(f) ?? [];
      s += `  ${f}${deps.length ? `  <- imports ${deps.join(", ")}` : ""}\n`;
    }
  });
  if (a.outside.length) s += `\nOutside the import graph (deleted, excluded, or not TS/JS)\n${a.outside.map((f) => `  ${f}\n`).join("")}`;
  return `${s}\nAnalyzed in ${seconds.toFixed(2)}s.\n`;
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

// Repo text (a path, a branch name) as a markdown code span that renders as text whatever it holds:
// the fence is one backtick longer than any run inside, a space pads a leading or trailing backtick,
// and control characters show as \uXXXX, since a blank line would end the span early. Pipes and
// angle brackets are literal in a code span; a pipe would only split a table cell, and the score
// table holds numbers only.
export function code(s: string): string {
  s = s.replace(/\p{Cc}/gu, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
  const fence = "`".repeat(Math.max(0, ...(s.match(/`+/g) ?? []).map((r) => r.length)) + 1);
  const pad = /^[` ]|[` ]$/.test(s) ? " " : "";
  return `${fence}${pad}${s}${pad}${fence}`;
}

// The proposed stack as the body of a PR comment. `gate` says what the Action's status does with
// it; markdown itself blocks nothing and approves nothing.
export function markdown(a: Analysis, seconds: number, config: Config = DEFAULTS, gate = "Dry run: nothing is blocked."): string {
  if (a.changed.length < 2) return format(a, seconds, config);
  const { pass, budgets: b } = config;
  const w = WEIGHTS;
  const scores = scoreLayers(a, config);
  const failing = scores.filter((l) => !l.pass).length;
  let s = `### DiffCarve: ${a.layers.length} layers proposed\n\n`;
  s += `${code(a.branch)} changes ${a.changed.length} files since \`${a.mergeBase.slice(0, 7)}\`. `;
  s += failing ? `${failing} of ${a.layers.length} layers score under ${pass}.\n\n` : `Every layer scores ${pass} or more.\n\n`;
  s += "| Layer | Score | Lines | Files | Complexity Δ | Reverse deps |\n|--:|--:|--:|--:|--:|--:|\n";
  scores.forEach((l: LayerScore, i) => {
    s += `| ${i + 1} | ${l.score} ${l.pass ? "✅" : "❌"} | ${l.lines} | ${l.files} | ${signed(l.complexity)} | ${l.reverseDeps} |\n`;
  });
  a.layers.forEach((files, i) => {
    s += `\n<details><summary>Layer ${i + 1}</summary>\n\n${files.map((f) => `- ${code(f)}`).join("\n")}\n\n</details>\n`;
  });
  if (a.outside.length) s += `\nOutside the import graph: ${a.outside.map(code).join(", ")}\n`;
  s += `\nEach input spends its share of 100 points as it climbs from 0 to twice its budget: `;
  s += `lines ${w.lines} (budget ${b.lines}), files ${w.files} (${b.files}), `;
  s += `complexity ${w.complexity} (${b.complexity}), reverse deps ${w.reverseDeps} (${b.reverseDeps}). `;
  s += `${pass} or more passes. ${gate} Analyzed in ${seconds.toFixed(2)}s.\n`;
  return s;
}
// gate proof: throwaway change
