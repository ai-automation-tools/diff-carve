import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { action } from "../src/action.ts";
import { fixtureRepo } from "./fixture.ts";

const files = {
  "src/schema.ts": "export type T = number;\n",
  "src/data.ts": 'import type { T } from "./schema.ts";\nexport const get = (): T => 1;\n',
  "src/ui.ts": 'import { get } from "./data.ts";\nexport const show = () => get();\n',
};
// pass: 100 fails every layer that changes anything. The reviewer list sits on the base branch.
const strict = fixtureRepo({ big: files }, { "diffcarve.yml": "pass: 100\noverride:\n  reviewers: [Alice, bob]\n" });
const lenient = fixtureRepo({ big: files });
test.after(() => [strict, lenient].forEach((d) => rmSync(d, { recursive: true, force: true })));

const sha = (repo: string, ref: string) => execFileSync("git", ["rev-parse", ref], { cwd: repo, encoding: "utf8" }).trim();

type Review = { user: { login: string }; state: string; body: string; commit_id: string; html_url: string; submitted_at: string };
type Call = { path: string; method: string; body?: Record<string, unknown> };

// Runs the Action with block on, on PR #7 by `author`, against a fake GitHub API holding `reviews`.
async function carve(opts: { repo?: string; threshold?: string; block?: string; reviews?: (head: string) => Review[]; author?: string; status?: number } = {}) {
  const repo = opts.repo ?? strict;
  const head = sha(repo, "big");
  const event = join(repo, ".git", "event.json");
  const pr = { number: 7, user: { login: opts.author ?? "carol" }, head: { sha: head, ref: "big" }, base: { sha: sha(repo, "main") } };
  writeFileSync(event, JSON.stringify({ pull_request: pr }));
  const calls: Call[] = [];
  const http = (async (url: string, init: RequestInit) => {
    const path = url.replace("https://api.test/repos/o/r", "");
    const method = init.method ?? "GET";
    calls.push({ path, method, body: init.body ? JSON.parse(init.body as string) : undefined });
    if (path.startsWith("/statuses/") && opts.status) return new Response("no", { status: opts.status });
    const reply = path.startsWith("/pulls/7/reviews") ? (opts.reviews?.(head) ?? []) : method === "GET" ? [] : {};
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as typeof fetch;
  let log = "";
  const env = {
    GITHUB_EVENT_PATH: event,
    GITHUB_WORKSPACE: repo,
    GITHUB_REPOSITORY: "o/r",
    GITHUB_API_URL: "https://api.test",
    GITHUB_TOKEN: "t",
    DIFFCARVE_THRESHOLD: opts.threshold ?? "0",
    DIFFCARVE_BLOCK: opts.block ?? "true",
  };
  const code = await action(env, (s) => (log += s), http);
  const status = calls.find((c) => c.path.startsWith("/statuses/"));
  const comment = calls.find((c) => c.path === "/issues/7/comments" && c.method === "POST")?.body?.body as string | undefined;
  return { code, log, calls, head, status, comment };
}

const review = (login: string, commit: string, state = "APPROVED", body = "Size is fine here. /diffcarve override"): Review => ({
  user: { login },
  state,
  body,
  commit_id: commit,
  html_url: `https://github.test/o/r/pull/7#review-${login}`,
  submitted_at: "2026-12-07T10:00:00Z",
});

test("a failing layer sets a failing DiffCarve status on the PR head and says how to override", async () => {
  const r = await carve();
  assert.equal(r.code, 0, r.log);
  assert.equal(r.status!.path, `/statuses/${r.head}`);
  assert.deepEqual(r.status!.body, { context: "DiffCarve", state: "failure", description: "3 of 3 layers score under 100. A named reviewer can override." });
  assert.match(r.comment!, /The DiffCarve status fails, which blocks merging where branch protection requires it\. To override, one of `Alice`, `bob` approves with `\/diffcarve override`/);
  assert.doesNotMatch(r.comment!, /Dry run/);
});

test("a named reviewer's approving override on the head commit passes the status and leaves an audit entry", async () => {
  const r = await carve({ reviews: (head) => [review("ALICE", head)] });
  assert.equal(r.code, 0, r.log);
  assert.deepEqual(r.status!.body, {
    context: "DiffCarve",
    state: "success",
    description: "3 of 3 layers score under 100, overridden by ALICE.",
    target_url: "https://github.test/o/r/pull/7#review-ALICE",
  });
  assert.match(r.comment!, /ALICE overrode the failing DiffCarve status for `[0-9a-f]{7}` in \[an approving review\]/);
  assert.match(r.comment!, /Overrides on this PR:\n- ALICE on `[0-9a-f]{7}`, 2026-12-07T10:00:00Z \(\[review\]\(https:\/\/github\.test\/o\/r\/pull\/7#review-ALICE\)\)/);
  assert.match(r.log, /set the DiffCarve status to success/);
});

test("the author, an unnamed reviewer, a non-approval, a review without the phrase and an older commit don't override", async () => {
  const r = await carve({
    author: "bob",
    reviews: (head) => [
      review("bob", head),
      review("mallory", head),
      review("alice", head, "COMMENTED"),
      review("alice", head, "APPROVED", "LGTM"),
      review("alice", "0".repeat(40)),
    ],
  });
  assert.equal((r.status!.body as { state: string }).state, "failure");
  // Only the stale override is listed: it is a real override, for a commit that is no longer the head.
  assert.match(r.comment!, /Overrides on this PR:\n- alice on `0000000`/);
  assert.equal(r.comment!.match(/^- \w+ on /gm)!.length, 1);
});

test("passing layers, a config naming no reviewers and a diff under the threshold each set a passing status", async () => {
  const pass = await carve({ repo: lenient });
  assert.deepEqual(pass.status!.body, { context: "DiffCarve", state: "success", description: "Every layer scores 50 or more." });
  assert.ok(!pass.calls.some((c) => c.path.includes("/reviews")), "no named reviewers, so no reviews to read");
  assert.match(pass.comment!, /Every layer passes, so the DiffCarve status passes\./);
  // Under the threshold a required status must still pass, or the PR could never merge.
  const quiet = await carve({ threshold: "1000" });
  assert.deepEqual(quiet.calls.map((c) => `${c.method} ${c.path}`), [`POST /statuses/${quiet.head}`]);
  assert.deepEqual(quiet.status!.body, { context: "DiffCarve", state: "success", description: "5 lines changed, under the threshold of 1000." });
});

test("block off sets no status, a bad block value fails, and a token without statuses: write warns", async () => {
  const off = await carve({ block: "" });
  assert.equal(off.status, undefined);
  assert.match(off.comment!, /Dry run: nothing is blocked\./);
  const bad = await carve({ block: "yes" });
  assert.equal(bad.code, 1);
  assert.match(bad.log, /block must be true or false, got "yes"/);
  const denied = await carve({ status: 403 });
  assert.equal(denied.code, 0);
  assert.match(denied.log, /::warning::diffcarve: no permission to set the DiffCarve status \(403\)\. Grant pull-requests: write and statuses: write/);
});
