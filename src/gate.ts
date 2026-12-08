import type { Analysis } from "./analyze.ts";
import type { Config } from "./config.ts";
import { code } from "./run.ts";
import { scoreLayers } from "./score.ts";
import type { Call, Pr } from "./stack.ts";

// The commit status DiffCarve sets with `block: true`. Branch protection that requires this
// context is what turns a failing layer into a blocked merge.
export const CONTEXT = "DiffCarve";
// What a reviewer named in diffcarve.yml writes in an approving review to override a failing status.
export const OVERRIDE = "/diffcarve override";

type Review = { user?: { login: string } | null; state: string; body?: string | null; commit_id: string; html_url: string; submitted_at?: string };
export type Status = { state: "success" | "failure"; description: string; target_url?: string };
// `text` replaces the comment's "Dry run" sentence; `audit` lists every override on the PR.
export type Gate = { status: Status; text: string; audit: string } | { res: Response; what: string };

// Decides the DiffCarve status for the PR head. Fails when any layer scores under the pass line,
// unless a login in `override.reviewers` (read from the base branch, never the PR author) approved
// this very commit with OVERRIDE in the review. DiffCarve only reads reviews: it never approves,
// dismisses or merges. Overrides are recomputed from the PR's reviews on every run, so the
// comment's audit list can't lose one.
export async function gate(a: Analysis, config: Config, pr: Pr, call: Call): Promise<Gate> {
  const failing = scoreLayers(a, config).filter((l) => !l.pass).length;
  const { pass } = config;
  const named = new Set(config.override.reviewers.map((r) => r.toLowerCase()));
  const author = pr.user?.login.toLowerCase();
  const overrides: Review[] = [];
  for (let page = 1; named.size; page++) {
    const res = await call(`/pulls/${pr.number}/reviews?per_page=100&page=${page}`);
    if (!res.ok) return { res, what: "list reviews" };
    const reviews = (await res.json()) as Review[];
    for (const r of reviews) {
      const login = r.user?.login.toLowerCase();
      if (login && login !== author && named.has(login) && r.state === "APPROVED" && r.body?.toLowerCase().includes(OVERRIDE)) overrides.push(r);
    }
    if (reviews.length < 100) break;
  }
  const audit = overrides.length
    ? `\nOverrides on this PR:\n${overrides.map((r) => `- ${r.user!.login} on \`${r.commit_id.slice(0, 7)}\`, ${r.submitted_at ?? ""} ([review](${r.html_url}))`).join("\n")}\n`
    : "";
  if (!failing) return { status: { state: "success", description: `Every layer scores ${pass} or more.` }, text: `Every layer passes, so the ${CONTEXT} status passes.`, audit };

  const under = `${failing} of ${a.layers.length} layers score under ${pass}`;
  const current = overrides.filter((r) => r.commit_id === pr.head.sha).at(-1);
  if (current) {
    const by = current.user!.login;
    return {
      status: { state: "success", description: `${under}, overridden by ${by}.`, target_url: current.html_url },
      text: `${by} overrode the failing ${CONTEXT} status for \`${pr.head.sha.slice(0, 7)}\` in [an approving review](${current.html_url}), so it passes.`,
      audit,
    };
  }
  const how = named.size
    ? `To override, one of ${[...config.override.reviewers].map(code).join(", ")} approves with \`${OVERRIDE}\` in the review; it holds for that commit only.`
    : "No one can override it: diffcarve.yml names no `override.reviewers`.";
  return {
    status: { state: "failure", description: `${under}.${named.size ? " A named reviewer can override." : ""}` },
    text: `The ${CONTEXT} status fails, which blocks merging where branch protection requires it. ${how}`,
    audit,
  };
}
