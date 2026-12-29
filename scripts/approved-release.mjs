#!/usr/bin/env node
// Which commit did the owner approve for production?
//
// The answer comes from GitHub's own review history of the "release" workflow:
// a run on main, for environment "production", approved by the owner. A merge, a
// branch, a tag or a commit message cannot create that record. No record means
// nothing is published.
//
//   node scripts/approved-release.mjs latest            newest approved and finished release
//   node scripts/approved-release.mjs run <id> <sha>    was this run approved for this commit?
//
// Needs GITHUB_TOKEN (actions: read) and GITHUB_REPOSITORY.

import { appendFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const TITLE = /^Release ([0-9a-f]{40})$/;

export function approvedSha(run, reviews, owner) {
  const sha = run.display_title?.match(TITLE)?.[1];
  const ok =
    run.path?.split("@")[0] === ".github/workflows/release.yml" &&
    run.event === "workflow_dispatch" &&
    run.head_branch === "main" &&
    reviews.length > 0 &&
    // One refusal anywhere in the history of the run wins.
    reviews.every((r) => r.state === "approved") &&
    reviews.some((r) => r.user?.login === owner && r.environments?.some((e) => e.name === "production"));
  return ok && sha ? sha : null;
}

export async function latestApproved(api, owner) {
  const running = await api("/actions/workflows/release.yml/runs?status=in_progress&per_page=1");
  if (running.total_count > 0) return { sha: null, why: "a release is running now, leaving it alone" };
  const { workflow_runs: runs } = await api(
    "/actions/workflows/release.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=50"
  );
  // The one that finished last is what is live, also after going back to an older commit.
  for (const run of runs.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))) {
    const sha = approvedSha(run, await api(`/actions/runs/${run.id}/approvals`), owner);
    if (sha) return { sha, why: `approved in run ${run.id}` };
  }
  return { sha: null, why: "no approved release yet" };
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const owner = repo.split("/")[0];
  const api = async (path) => {
    const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${path.split("?")[0]}`);
    return res.json();
  };

  const [mode, id, wanted] = process.argv.slice(2);
  if (mode === "latest") {
    const { sha, why } = await latestApproved(api, owner);
    console.log(sha ? `${sha} (${why})` : `Nothing to publish: ${why}.`);
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `sha=${sha ?? ""}\n`);
  } else if (mode === "run") {
    const sha = approvedSha(await api(`/actions/runs/${id}`), await api(`/actions/runs/${id}/approvals`), owner);
    if (!sha || sha !== wanted) {
      console.error(`Stopped: ${owner} has not approved ${wanted} for production in this run. Check the "production" environment settings (docs/RELEASING.md).`);
      process.exit(1);
    }
    console.log(`${owner} approved ${sha}.`);
  } else {
    console.error("usage: approved-release.mjs latest | run <id> <sha>");
    process.exit(2);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
