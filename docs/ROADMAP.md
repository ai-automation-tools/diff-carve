<h1 align="center">🗺️ Roadmap</h1>

<p align="center">
  <em>From a public, dry-run DiffCarve to stacked PRs, a merge-blocking check, Python and a Marketplace listing.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/now-fast--follow-F59E0B?style=for-the-badge" alt="Now: fast-follow">
  <img src="https://img.shields.io/badge/stage-public_since_2026--11--03-2ea44f?style=for-the-badge" alt="Stage: public since 2026-11-03">
  <a href="README.md"><img src="https://img.shields.io/badge/↩-docs_home-6B7280?style=for-the-badge" alt="Back to docs"></a>
</p>

---

The DiffCarve roadmap routine (`diff-carve-roadmap`) works this file top to bottom, one item per
run, as `roadmap/auto-` PRs: it takes the first open item that isn't `🔒 Needs owner` (or up to
six `small` ones), builds it and ticks it. **Every item above `## After public release` is a
release gate;** all of them were ticked when DiffCarve went public on 2026-11-03. Ticking an
item adds its line to the [changelog](CHANGELOG.md) and updates any doc it made stale, in the
same commit.

Markers: `- [ ]` open, `- [-]` claimed by a run in progress, `- [x]` done, `- [!]` blocked
(the reason follows on the line). `small` marks docs or config a run can batch, up to six
per PR (untagged means a feature, one per run); `🔒 Needs owner` marks one only the owner can do.

The slices come from [product/build-plan.md](product/build-plan.md). Slices 4 to 6
(stacked PR chains, merge blocking, Python) sit below the release line because the build
plan's own cut list says a dry-run-only, TypeScript-only tool is complete without them.
Since 2026-10-19 DiffCarve goes public at its MVP: the CLI (Slices 0 and 1) and the
dry-run Action (Slice 3). Slice 2, config, moved below the line too: the documented
defaults work without it, and the routine builds it after release.

## 🔬 Slice 0: Walking skeleton, the spike (done 2026-10-12)

- [x] **Slice 0a: the spike analyzer.** `diffcarve analyze <branch>` builds a ts-morph import graph over the files a branch changes versus its merge base and prints dependency-ordered layers, where no layer imports from a later one. A diff of one file says there's nothing to partition; an empty diff says so too. Neither is an error. Unit tests cover a fixture repo with a known schema → data → API → UI layering and assert that order. — done 2026-09-23: `src/analyze.ts`; relative imports only, tsconfig `paths` aliases not resolved yet
- [x] **Slice 0b: run the spike.** Pick ten public, merged, open-source TS/JS PRs over 400 changed lines, preferring ones an AI agent wrote. Run the analyzer on each and write `docs/SPIKE_RESULTS.md` with the PR links, each layer breakdown, the analysis time, and a proposed sensible/arbitrary verdict with a one-line reason per PR. — done 2026-09-30: [SPIKE_RESULTS.md](SPIKE_RESULTS.md); proposed 6 of 10 sensible, 3 misses from unresolved path aliases, see [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md)
- [x] 🔒 Needs owner: **spike sign-off.** Read `docs/SPIKE_RESULTS.md` and record the real verdict per PR in it. 7 or more sensible out of 10 passes. At 5 or fewer, the decision memo's falsifier applies: park DiffCarve and publish the findings instead of building on. — done 2026-10-12: Mike signed off on the results as they stand, 6 of 10 sensible; applied 2026-10-14

## 📊 Slice 1: CLI core, scoring and `--dry-run` output (done 2026-10-14)

- [x] **Slice 1: reviewability score and `--dry-run` output.** Each layer gets a numeric score plus the inputs behind it (lines changed, files touched, cyclomatic complexity delta, reverse-dependency count). `--dry-run` prints the proposed stack as the markdown a PR comment would carry. Re-run on the ten spike PRs and record in `SPIKE_RESULTS.md` whether the score's pass/fail line agrees with the verdicts. — done 2026-10-14: `src/score.ts`; score agrees with the spike verdicts on 6 of 10, see [SPIKE_RESULTS.md](SPIKE_RESULTS.md#slice-1-does-the-score-agree-with-the-verdicts)
- [x] **Path aliases: resolve tsconfig `paths` and package.json `imports`, re-run the spike.** Imports through a tsconfig or jsconfig `paths` alias (`@/lib/x`) or a package.json `imports` entry (`#app/x`) resolve to the changed file they point at, using the config nearest each file on the branch. Re-run the ten spike PRs and record in `SPIKE_RESULTS.md` which verdicts the new layers change. Added 2026-10-21 from Mike's answer in [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md). — done 2026-10-21: `aliases()` in `src/analyze.ts`; the re-run flips #5 and #9 to sensible, 8 of 10 proposed, see [SPIKE_RESULTS.md](SPIKE_RESULTS.md#path-aliases-the-re-run)

## 🤖 Slice 3: GitHub Action wrapper, dry-run only (done 2026-10-23)

- [x] **Slice 3: the GitHub Action, dry-run only.** An `action.yml` at the repo root runs on `pull_request` opened/synchronize. Under the threshold it does nothing: no comment, no check. Over it, it posts or updates one dry-run comment. Needs only `GITHUB_TOKEN`, makes no calls outside GitHub, and finishes in under 60 seconds. Proven on this repo's own PRs through a workflow that uses `./`, not a published tag. — done 2026-10-23: `action.yml` and `src/action.ts`, threshold 400 changed lines (an input until Slice 2); proven by `.github/workflows/diffcarve.yml` on PR #11: silent at 369 lines under 400, then one comment posted and updated in place under this repo's 200-line threshold, each job under 20 seconds

## 🚦 Public release

- [x] `small` **CI.** `.github/workflows/ci.yml` runs `npm ci`, `npm run build`, `npm test` and `npm run lint` on push to `main` and on every PR, and the latest run on `main` is green. — done 2026-10-26: `.github/workflows/ci.yml`, green on this item's PR; its first run on `main` is the merge itself, so check that one goes green
- [x] `small` **README usage matches the code.** Every command, flag, config key, and Action input in the README was run against the real build and behaves as written. — done 2026-10-26: every Quick start command, `--dry-run`, `--version`, `--help` and a bad branch run against `dist/` on a scratch clone; the Action's `threshold` input was proven on PR #11; nothing needed changing
- [x] `small` **Security.** `SECURITY.md` says how to report a vulnerability. A full-history secret scan (`gitleaks detect --log-opts="--all"` or equivalent) comes back clean, and the command and result are recorded in the PR that ticks this box. — done 2026-10-26: `SECURITY.md`; `gitleaks detect --log-opts="--all"` (8.30.1) scanned 22 commits, no leaks found
- [x] **Live demo at `https://ai-automation-tools.dev/diff-carve/`.** Served by GitHub Pages from this repo through a `actions/deploy-pages` workflow. A visitor picks a bundled sample diff and sees it carved into scored layers with nothing to install. The org source bar sits across the very top, linking `https://github.com/ai-automation-tools/diff-carve`. Safe to publish: the sample diffs come from public open-source PRs or are synthetic. No real personal data, no local paths, and no network call that needs a secret. The README hero's Live Demo badge and nav links resolve to the Pages URL above the fold. — done 2026-10-28: `demo/` and `.github/workflows/pages.yml`; four synthetic sample PRs carved by the real CLI at build time and baked into one static page, `tests/demo.test.ts` checks it; Pages enabled (workflow builds, HTTPS enforced) and the README badge and nav link point at the URL. Only `main` may deploy, so the first live deploy is this item's merge: check the Demo run on `main` goes green and the URL loads

## After public release

Nothing below blocks go-live.

### 🛡️ Baseline audit fixes (2026-12-09)

- [ ] **Release workflow.** `.github/workflows/release.yml` runs on a `v*` tag: lint, test and build, then packs the CLI (`npm pack`) and moves a floating `v1` tag to the release commit so Action users can pin it, and attaches the tarball plus a `SHA256SUMS` file to a GitHub release. Only that job gets `permissions: contents: write`; nothing publishes to npm yet. Done when `actionlint` passes and a `workflow_dispatch` dry run (no release created) builds the assets and the checksum file. *(ECC baseline audit, 2026-12-09)*
- [ ] **Cut the first release.** Bump `package.json` from `0.0.0` to `0.1.0` and push `v0.1.0`; the workflow above moves `v1`. *(ECC baseline audit, 2026-12-09)* 🔒 Needs owner
- [!] `small` **Pin the Action to a release in the docs.** `README.md` and `skills/diff-carve/SKILL.md` tell users `uses: ai-automation-tools/diff-carve@main`, a mutable ref running with `pull-requests: write`; switch both to `@v1` (or a full SHA). Done when no doc says `@main`. *(ECC baseline audit, 2026-12-09)* — blocked: waits for the first `v1` tag (item above)

### 🛡️ Security and upkeep

- [x] **Escape the PR comment.** File paths and any repo-supplied text in the dry-run comment are escaped for markdown (backticks, pipes, angle brackets); tests carve a fixture whose path holds a backtick and a pipe and check the comment renders as text. Why: the security sweep (2026-11-10) found markdown injection into the comment through backticks, and the comment is a published Action contract. — done 2026-11-16: `code()` in `src/run.ts` wraps every path and the branch name in the comment and in the layer PRs' bodies; `tests/analyze.test.ts` carves a fixture whose path holds a backtick, a pipe and an `<img>` tag, and GitHub's markdown API rendered each inside `<code>` as text. Pipes and angle brackets are literal inside a code span, so they need no backslash; the score table holds numbers only
- [x] `small` **Move the workflows and `action.yml` off Node 20 action runtimes.** Bump `actions/checkout@v4` and `actions/setup-node@v4` (and `actions/deploy-pages@v4`, `actions/upload-pages-artifact@v3`) to the current majors, which run on `node24`. Why: GitHub removed Node 20 for JavaScript actions on 2026-09-23 and runners already default to Node 24 (https://github.blog/changelog/2026-09-19-deprecation-of-node-20-on-github-actions-runners/); checkout v4.4.0 and setup-node v4 still declare `node20`, while checkout v7.0.1 and setup-node v7.1.0 declare `node24`. Read each major's release notes first: checkout v7 blocks fork-PR checkouts under `pull_request_target` and `workflow_run`, and setup-node v5 turns on automatic package-manager caching when `package.json` has a `packageManager` field. Where: `.github/workflows/ci.yml`, `.github/workflows/diffcarve.yml`, `.github/workflows/pages.yml`, `action.yml` (published Action contract, so the PR is held for review). Done when: CI, the Demo build and the Action's own run on a PR are green on the new versions, and `docs/UPSTREAMS.md` lists the new pins. — done 2026-11-23: checkout v7, setup-node v7, upload-pages-artifact v5 and deploy-pages v5 in the three workflows, `action.yml` and the README example; none of the majors' breaking changes applies (no `pull_request_target`/`workflow_run`, no `packageManager` field, no dotfiles in `_site/`); CI, Demo and DiffCarve runs green on this item's PR. The deploy job's first run on v5 is the merge: check the Demo run on `main` goes green
- [x] `small` **Move ESLint 9 to 10.** Why: eslint.org lists v9 as past its last release (2026-07-10) and v10 as current (https://eslint.org/version-support/); typescript-eslint 8.72.1 declares ESLint `^8.57.0 || ^9.0.0 || ^10.0.0` as a peer. Where: `package.json` (`eslint`, `@eslint/js`), `eslint.config.js`. Do not bump TypeScript: typescript-eslint 8.72.1 still caps it at `<6.1.0` and `typescript` stays at `~6.0`. Done when: `npm run lint`, `npm test` and `npm run build` pass on ESLint 10 with the flat config unchanged or its change explained in the PR. — done 2026-11-23: `eslint` 10.15.0 and `@eslint/js` 10.0.1 in `package.json`; `eslint.config.js` unchanged, still lints 18 files with the typescript-eslint rules; lint, 43 tests and build pass

### 🧩 Fast-follow slices

- [x] **Slice 2: `diffcarve.yml`.** Line budget, trigger threshold, complexity threshold, and per-language file-boundary rules read from `diffcarve.yml`, with the defaults documented. A test proves changing the config changes the output. — done 2026-10-30: `src/config.ts`, defaults in the README's Configuration section; file-boundary rules are `languages.typescript.exclude` globs; `tests/config.test.ts` shows a tuned config changing the layers, scores, pass line and the Action's threshold
- [x] **Stamp the demo build** *(Homepage refresh, 2026-11-09)* — **What:** add a `<meta name="build" content="<sha>">` tag to the demo's page, set to the commit SHA at deploy time, as Incubate's boilerplate does. `Get-SurfaceDrift.py` finds no build stamp on https://diff-carve-demo.ai-automation-tools.dev/, so a stale deploy can't be told from a current one. **Done when:** `Get-SurfaceDrift.py` shows the diff-carve demo `current` after a deploy. — done 2026-11-30: `buildDemo()` in `demo/build.ts` fills a `__BUILD__` placeholder in `demo/index.html` with `git rev-parse HEAD`, which in the Demo workflow is the pushed `main` commit; `tests/demo.test.ts` checks the stamp equals HEAD, and the built page's tag matches `Get-SurfaceDrift.py`'s pattern. Only `main` deploys, so check the first Demo run on `main` after merge and that the drift check then reports the demo `current`
- [x] **Slice 4: stacked PR chain creation.** With `--dry-run` off, the Action opens the layers as a real GitHub Stacked PR chain. Check first whether the Stacked PR API can be called from an Action at all; if it can't, record what's missing in `docs/` and stop there. — done 2026-11-09: the Stacks API can be called from an Action with `GITHUB_TOKEN`; `src/stack.ts`, the `dry-run` input in `action.yml`, `tests/stack.test.ts`; proven on PR #24 (stack of #25 → #26 → #27, top layer's tree equal to the PR head, then closed)
- [x] **Slice 5: merge-blocking check with override.** A failing layer gets a failing check. A named second reviewer can override it, and the override leaves an audit entry. — done 2026-12-07: opt-in `block` input in `action.yml`, `src/gate.ts`, `override.reviewers` in `diffcarve.yml`, `tests/gate.test.ts`. The check is a `DiffCarve` commit status (latest per context wins, so a review-triggered re-run can flip it); an override is an approving review with `/diffcarve override` from a named login other than the author, for that head commit only, and the comment lists every override as the audit trail. Proven on throwaway PR #44: `failure` on the head, and a `pull_request_review` re-run ignored the author's own override. Not yet seen live: a merge actually blocked (needs `DiffCarve` required in branch protection) and a passing override (needs a second account); check both on a test repo
- [x] **Docs site.** Move the user docs onto `https://diff-carve.ai-automation-tools.dev/docs/` (`diff-carve-site` repo `docs/`), per the org docs-site playbook (`org-docs/Docs/Playbooks/docs-site.md`) and the `docs-site` skill's "Move a repo's docs onto its site": convert the user guides, give the homepage a Docs link and card, delete the repo's copies and point every link at the pages, and add the *Docs site* section with its page map to `AGENTS.md`. Done when `https://diff-carve.ai-automation-tools.dev/docs/` answers 200 and lists every guide, `grep` finds no link to a deleted guide in either repo, and the PR body has its `Docs site:` line. — done 2026-12-08: the repo had no separate guides, so the README and `skills/diff-carve/SKILL.md` became seven pages in `diff-carve-site` `docs/` (`setup`, `output`, `score`, `configuration`, `action`, `stacks`, `merge-gate`, plus the intro); the homepage has a Docs nav link, phone-menu link and card, and its README deep links point at the pages; the README sheds its Action and `diffcarve.yml` reference for a page table; `AGENTS.md` has the *Docs site* section. Every page answered 200 in a local preview. The site only publishes from `main`, so check the live `/docs/` answers 200 once the paired site PR merges
- [ ] **Slice 6: Python support.** A Python analyzer (the `ast` module) passes a smaller spike at a rate comparable to Slice 0's TypeScript results.
- [ ] **Carve into local branches for `gh stack`.** `diffcarve analyze <branch> --branches` builds one local branch per layer, `diffcarve/<branch>/layer-<n>`, holding the same files the Action's layer branches hold (the layers below plus its own files as they are at the branch head; deleted and non-TS/JS files in the top layer), with git plumbing so HEAD and the working tree are untouched, then prints `gh stack init --base <current branch> <layer-1> … <layer-n>` for the user to adopt them as a GitHub stack. It runs nothing but `git`; if any `diffcarve/<branch>/` branch already exists it stops and says so, and a one-layer carve says there is nothing to stack. A test on a fixture repo checks each branch's tree, that the top layer's tree equals the branch head's, the printed command's order, and that HEAD and the working tree didn't move; README and `skills/diff-carve/SKILL.md` show the flag. Done when `npm run lint`, `npm test` and `npm run build` pass. Why: GitHub's own `gh stack` CLI (v0.3.0) and its agent skill can adopt existing branches into a stack (`gh stack init <branches...>`), so an engineer or coding agent can split a branch before any PR exists; today only the Action can build the layers. (source: https://github.com/github/gh-stack/releases/tag/v0.3.0, 2026-10-26; https://github.com/github/gh-stack#readme, read 2026-11-27)

### 📚 Docs and agents

- [ ] **Carve pipeline diagram.** An Archify flow in `docs/diagrams/` (merge-base diff → ts-morph import graph with aliases → layers → score → dry-run comment), code-pinned to `src/analyze.ts` and `src/score.ts`, with a builder `--check`; embedded on the homepage in Live mode.
- [x] **Agent skill.** `skills/diff-carve/SKILL.md`: before opening a PR over the threshold, run `diffcarve analyze --dry-run` and split along its layers; installable with `npx skills add ai-automation-tools/diff-carve`. — done 2026-11-27: folder named after the repo (`diff-carve`); covers install from source, the CLI, its output and exit codes, the score, `diffcarve.yml` and the Action; `npx skills add . --list` finds it locally, and the remote install works once it is on `main`

### 📣 Publish and promote

- [ ] Publish the Action to the GitHub Marketplace. 🔒 Needs owner
- [ ] Publish the CLI to npm as `diffcarve` (check the name is still free first). 🔒 Needs owner
- [ ] Launch post with one real before/after carve, sent to the two or three places tech leads running AI agents read. 🔒 Needs owner
- [x] Custom subdomain `diff-carve.ai-automation-tools.dev`. 🔒 Needs owner — done 2026-11-03 at graduation (diff-carve-site; demo on diff-carve-demo).

### 💰 Revenue

- [ ] Decide whether a paid tier (org dashboards, Slack/Teams alerts, cross-repo policy) is worth scoping, using star, fork, and Marketplace-install counts. Its own ADR if yes. 🔒 Needs owner

---

<p align="center">
  <a href="README.md">← Docs home</a> ·
  <a href="CHANGELOG.md">Changelog →</a>
</p>
