<h1 align="center">📋 DiffCarve Changelog</h1>

<p align="center">
  <em>What changed in DiffCarve, newest first.</em>
</p>

<p align="center">
  <a href="ROADMAP.md"><img src="https://img.shields.io/badge/plan-ROADMAP-8B5CF6?style=for-the-badge" alt="Roadmap"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/↩-docs-6B7280?style=for-the-badge" alt="Docs home"></a>
</p>

---

Entries that close a roadmap item carry the roadmap phase in italics.

## Unreleased

- The user docs moved to https://diff-carve.ai-automation-tools.dev/docs/ (`diff-carve-site` repo, `docs/`): seven pages (Setup, Reading the output, The score, Configuration, The Action, Stacked PR chains, Merge gate) built from the README and the agent skill. The README drops its Action and `diffcarve.yml` reference for a quick start and links to the pages, `docs/README.md` points users there, and `AGENTS.md` has a *Docs site* section with the page map. *Fast-follow slices*
- `skills/diff-carve/SKILL.md`: the workflow example pins `actions/checkout@v7`, matching the README and the workflows. It said `@v4`.
- `docs/UPSTREAMS.md`: upstream check of 2026-12-07. A new row for the `skills` CLI behind `npx skills add`, the composite-action docs link follows its move, and the typescript-eslint notes move to 8.74.0 (still `<6.1.0`); every other row rechecked and unchanged. *Security and upkeep*
- `CLAUDE.md` is gone: Claude Code reads `AGENTS.md` directly.

**Security**
- The dry-run comment and the layer PRs' bodies escape repo-supplied text. Every path and the branch name goes through `code()` in `src/run.ts`: a code span whose fence outruns any backtick inside, with control characters shown as `\uXXXX`, so a path or branch holding backticks, pipes, tags or newlines can't break out into markdown or HTML. *Security and upkeep*

**Docs**
- Roadmap refresh: a new Fast-follow slices item, **Carve into local branches for `gh stack`**: `diffcarve analyze <branch> --branches` writes the layers as local branches and prints the `gh stack init` that adopts them. Why now: GitHub's `gh stack` CLI reached v0.3.0 on 2026-10-26 with an agent skill and adopts existing branches into a stack, so the split can happen before any PR is opened, not only in the Action.
- `docs/UPSTREAMS.md`: upstream check of 2026-11-23. A new row for the Stacks and Git Data API calls in `src/stack.ts` (the Stacks API is still at version 2026-03-10, public preview); every other row rechecked and unchanged. *Security and upkeep*
- `docs/OPEN-QUESTIONS.md`: the PR #13 question moves to Answered. It was moot once #13 merged on 2026-11-03.
- Roadmap rechecked against the org's 2026-11 requirements. The intro names the routine instead of its days and the badges say public. The Node 20 Actions and ESLint 10 items move out of Public release (DiffCarve has been public since 2026-11-03) into a new Security and upkeep group, behind a new first item that escapes repo-supplied text in the PR comment. A Docs and agents group adds a carve pipeline diagram and an agent skill.
- Custom subdomain ticked: since graduation the homepage serves at `https://diff-carve.ai-automation-tools.dev/` (diff-carve-site) and the demo at `https://diff-carve-demo.ai-automation-tools.dev/`. *Publish and promote*

**Changed**
- The workflows and `action.yml` run on Node 24 action runtimes: `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5` and `actions/deploy-pages@v5`, up from v4/v4/v3/v4 on Node 20. The README's workflow example pins `checkout@v7` too, and `docs/UPSTREAMS.md` lists the new pins. *Security and upkeep*
- Lint runs on ESLint 10 (`eslint` and `@eslint/js` `^10`), up from 9, which is past its last release. The flat config needed no change. *Security and upkeep*
- `docs/UPSTREAMS.md`: first full check of all rows; the pinned-Actions row now records that checkout, setup-node and deploy-pages v4 still run on Node 20, and the ESLint row records that ESLint 9 is past its last release. Two ROADMAP items queue the Actions bump and the ESLint 10 move.

**Fixed**
- `README.md`: the intro box no longer says "No config file yet"; it points at `diffcarve.yml`, which the Features table and the `diffcarve.yml` entry under **Added** call built.

**Added**
- Merge gate, opt-in: the Action's new `block` input (`false` by default). Set to `true`, with `statuses: write`, it sets a `DiffCarve` commit status on the PR head: `failure` when a layer scores under the pass line, `success` when all pass or the diff is under the threshold. Requiring `DiffCarve` in branch protection makes it block merges. A login under the new `override.reviewers` key in the base branch's `diffcarve.yml`, never the PR author, overrides a failure for one head commit with an approving review containing `/diffcarve override`; the status links the review and the comment lists every override on the PR. DiffCarve reads reviews only and never approves or merges. `src/gate.ts`, `tests/gate.test.ts`; this repo's own workflow stays on dry run. *Fast-follow: Slice 5*
- The live demo is stamped with the commit it was built from: `<meta name="build" content="<sha>">`, filled in by `demo/build.ts`, so the org's surface drift check can tell a stale deploy from a current one. `tests/demo.test.ts` checks the stamp. *Fast-follow: Stamp the demo build*
- `skills/diff-carve/SKILL.md`: an agent skill for using DiffCarve from any repo: install from source, `diffcarve analyze` and `--dry-run`, exit codes, how to read the layers and the score, `diffcarve.yml`, the Action's inputs and behavior, a split-before-you-open-a-PR workflow, and the traps (run from the base branch, committed content only, TS/JS only, shallow clones). Linked from the README; `npx skills add` finds it. *Docs and agents*
- Stacked PR chains: the Action's new `dry-run` input (`true` by default). Set to `false`, with `contents: write`, it builds one `diffcarve/<pr>/layer-<n>` branch per layer through the Git Data API, opens a PR per layer based on the one below, joins them with GitHub's Stacks API, and names the stack in its comment. Once per PR; nothing is merged, closed or approved. `src/stack.ts`, `tests/stack.test.ts`. This repo's own workflow stays on dry run. *Fast-follow: Slice 4*
- `docs/UPSTREAMS.md` and `.github/dependabot.yml`: the upstream worklist for the biweekly upstream check, and weekly grouped minor/patch Dependabot updates for npm and GitHub Actions.
- `diffcarve.yml`: the trigger threshold, the pass line, the four score budgets (lines, files, complexity, reverse deps) and per-language `exclude` globs, all optional over documented defaults and read from the branch the PR targets. Unknown keys and wrong types fail with the key named. The Action's `threshold` input now defaults to empty, so the config's value applies unless the input is set. Adds the `yaml` dependency. *Fast-follow: Slice 2*
- Live demo at https://ai-automation-tools.dev/diff-carve/: pick one of four synthetic sample PRs (a layered feature, path aliases with a failing layer, two unrelated changes, a one-file fix) and see its layers, scores, the PR comment the Action would post, the CLI output and the diff. `demo/build.ts` (`npm run demo`) carves the samples with the real CLI at build time; the page is static, in the org house style with the source bar on top. `.github/workflows/pages.yml` builds it on every PR and deploys it to GitHub Pages from `main`. The README carries a Live Demo badge and nav link. *Public release: Live demo*
- `.github/workflows/ci.yml`: `npm ci`, build, test and lint on every push to `main` and every PR. *Public release: CI*
- `SECURITY.md`: report vulnerabilities privately through GitHub's advisory form; a full-history `gitleaks` scan came back clean. *Public release: Security*
- GitHub Action, dry run only: `action.yml` runs on `pull_request` opened/synchronize, carves the PR head against its base, and under the threshold (400 changed lines, the `threshold` input) does nothing. Over it, it posts one comment with the proposed stack, or updates the one it posted before. Needs only `GITHUB_TOKEN` and calls nothing but the GitHub API; a fork's read-only token logs a warning instead of failing. `.github/workflows/diffcarve.yml` runs it on this repo's own PRs from `./`. `analyze()` takes an optional base ref (HEAD by default). *Build: Slice 3*
- `diffcarve analyze` resolves path aliases: tsconfig and jsconfig `paths` (from the config nearest each file, following relative `extends`) and package.json `imports`, all read from the branch. Re-run on the ten spike PRs, #5 and #9 now carve sensibly and #10 fails for the same reason as #8 (unconnected backend and frontend share layers): 8 of 10 proposed, recorded in `SPIKE_RESULTS.md`. *Build: Path aliases*
- Reviewability score: each layer scores 0 to 100 (pass at 50) and shows its inputs, lines changed, files touched, cyclomatic complexity delta (branch points after minus before) and reverse-dependency count. `diffcarve analyze <branch> --dry-run` prints the proposed stack as PR-comment markdown. Re-run on the ten spike PRs, the score's pass/fail agrees with the verdicts on 6 of 10, recorded in `SPIKE_RESULTS.md`. *Build: Slice 1*

**Changed**
- Moved to the org folder layout: the agent instructions are in `AGENTS.md` now (Codex, Gemini CLI and opencode read it), and `CLAUDE.md` is a bare `@AGENTS.md` import for Claude Code. The test folder is `tests/` instead of `test/`, with every path that named it updated.

**Docs**
- `docs/README.md` now links `UPSTREAMS.md`, which no doc pointed to before.
- README usage checked against the real build: every command, flag and Action input behaves as written, no changes needed. *Public release: README usage*
- `OPEN-QUESTIONS.md`: Mike's answer on path aliases applied; the roadmap gains a Path aliases item after Slice 1.
- 2026-10-19: release scope cut to the MVP (pipeline change, Mike). Slice 2, config, moved below `## After public release`; the demo-safety and README-hero items folded into the live-demo item; the routine now runs Mon/Wed/Fri and batches up to six `small` items. No item dropped.
- 2026-10-19: the roadmap moved onto the lab's roadmap standard: `now` and `stage` badges, an intro naming the Diff-Carve Weekly Roadmap routine, the Build section split into one heading per build-plan slice (Slices 0 and 1 marked done), done notes moved to the end of each item (`— done YYYY-MM-DD: …`), and Monetize renamed Revenue. No items added or dropped, and every state is unchanged.
- `OPEN-QUESTIONS.md`: where path-alias resolution goes on the roadmap.
- Spike signed off: Mike accepted the results as they stand, 6 of 10 sensible (2026-10-12). `SPIKE_RESULTS.md` records the verdicts and the spike gate is lifted. *Build: spike sign-off*
- `docs/SPIKE_RESULTS.md`: `diffcarve analyze` run on ten public, merged, AI-written PRs over 400 lines, with every layer breakdown, analysis times (all under 2.3s), and a proposed verdict per PR: 6 of 10 sensible, three of the misses from unresolved path aliases. Awaiting Mike's sign-off. *Build: Slice 0b*
- `docs/OPEN-QUESTIONS.md`, where the roadmap agent asks Mike for decisions.

**Added**
- `diffcarve analyze <branch>` builds a ts-morph import graph over the files a branch changes since its merge base with HEAD and prints dependency-ordered layers, with each file's imports, the files outside the graph, and the analysis time. Import cycles share a layer. Empty and one-file diffs say there's nothing to partition and exit 0. *Build: Slice 0a*

## 2026-09-22

**Added**
- Project scaffold: a TypeScript CLI that answers `--help` and `--version` and nothing else yet, with `npm run build`, `npm test` and `npm run lint` all passing.
- MIT license.

**Docs**
- Root README, docs hub, roadmap with release gates, and this changelog.
- The product spec and build plan, copied from the business plan into `docs/product/`.
- `CLAUDE.md` for the weekly roadmap agent.

---

<p align="center">
  <a href="README.md">← Docs home</a> ·
  <a href="ROADMAP.md">← Roadmap</a>
</p>
