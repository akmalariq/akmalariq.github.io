import test from "node:test";
import assert from "node:assert/strict";
import { approvedSha, latestApproved } from "../scripts/approved-release.mjs";

const A = "a".repeat(40), B = "b".repeat(40);
const run = (over = {}) => ({ id: 1, display_title: `Release ${A}`, path: ".github/workflows/release.yml", event: "workflow_dispatch", head_branch: "main", updated_at: "2027-01-01T00:00:00Z", ...over });
const review = (over = {}) => ({ state: "approved", user: { login: "owner" }, environments: [{ name: "production" }], ...over });

test("only the owner's approval for production counts", () => {
  assert.equal(approvedSha(run(), [review()], "owner"), A);
  assert.equal(approvedSha(run(), [], "owner"), null);
  assert.equal(approvedSha(run(), [review({ user: { login: "some-bot" } })], "owner"), null);
  assert.equal(approvedSha(run(), [review({ environments: [{ name: "preview" }] })], "owner"), null);
  assert.equal(approvedSha(run(), [review({ state: "rejected" })], "owner"), null);
  assert.equal(approvedSha(run(), [review({ state: "rejected" }), review()], "owner"), null);
});

test("a run from a branch, another workflow, a push or without an exact commit does not count", () => {
  for (const over of [{ head_branch: "codex/x" }, { path: ".github/workflows/ci.yml" }, { event: "push" }, { display_title: "Release main" }, { display_title: `Release ${A} ` }])
    assert.equal(approvedSha(run(over), [review()], "owner"), null, JSON.stringify(over));
});

const fake = (runs, approvals, running = 0) => async (path) =>
  path.includes("in_progress") ? { total_count: running } : path.endsWith("/approvals") ? approvals[path.match(/runs\/(\d+)/)[1]] : { workflow_runs: runs };

test("the scheduled job uses the approved release that finished last", async () => {
  const runs = [run({ id: 1, updated_at: "2027-01-03T00:00:00Z" }), run({ id: 2, display_title: `Release ${B}`, updated_at: "2027-01-02T00:00:00Z" })];
  assert.equal((await latestApproved(fake(runs, { 1: [review()], 2: [review()] }), "owner")).sha, A);
  assert.equal((await latestApproved(fake(runs, { 1: [], 2: [review()] }), "owner")).sha, B);
  assert.equal((await latestApproved(fake(runs, { 1: [], 2: [] }), "owner")).sha, null);
  assert.equal((await latestApproved(fake(runs, { 1: [review()], 2: [review()] }, 1), "owner")).sha, null);
});
