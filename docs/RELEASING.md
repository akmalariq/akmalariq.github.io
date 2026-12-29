# Releasing akmalariq.dev

Merging is not releasing. A merged change waits on `main` until the owner approves
one exact commit for production.

| Workflow | Starts | Can deploy? |
|---|---|---|
| `ci` | every pull request, every commit on `main` | no, it has no secrets |
| `release` | by hand, from the Actions tab | yes, after the owner presses Approve |
| `publish` | four times a day | only scheduled posts, only from the last approved release |

## Release from a phone

1. On GitHub, open **Actions**, then **release**, then **Run workflow**. Leave the box
   empty for the newest commit on `main`. Codex or Claude may do this step.
2. Wait for the build and checks, a few minutes. If one fails, there is nothing to approve.
3. GitHub asks for a review. Open the run and compare the commit ID in its title with
   the one you mean. Then **Review deployments**, tick `production`, **Approve and deploy**.
4. The run turns green once the live site answers with every article.

## Scheduled posts

`publish` looks up the last release the owner approved and rebuilds that commit. A post
with a future date goes live on its day if it was part of an approved release. If it was
merged after that, it waits for the next release.

## Go back

Run `release` with the full commit ID of an older release and approve it. It then also
becomes the version `publish` uses. Commits from before this workflow existed cannot be
built on GitHub; for those, use **Rollback** on the deployment in the Cloudflare dashboard,
and run a proper release soon after.

A release that would remove a live article is stopped. To remove an article on purpose,
that check in `release.yml` has to change in the same pull request.

## Settings this relies on (once, by the owner)

In the repository settings on GitHub:

1. **Environments, new environment `production`**: Required reviewers: the owner.
   Do not tick "Prevent self-review". Deployment branches: `main` only.
   Turn off "Allow administrators to bypass configured protection rules".
2. **Environments, new environment `scheduled-publish`**: no reviewer, deployment
   branches `main` only.
3. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to **both** environments. The
   token needs only Account, Cloudflare Pages, Edit. Then delete the two secrets under
   **Secrets and variables, Actions, Repository secrets**, because any branch can use those.
4. **Rules, new ruleset for `main`**: require a pull request, require the check `test`,
   block force pushes.
5. **Pages**: set the source to none. GitHub's own Pages build fails on every push.

Without step 1 nothing is released: the workflow checks for the owner's approval itself.

## What this protects against, and what not

- An AI tool with normal write access can open and merge pull requests and start a
  release, but the approval has to come from the owner's GitHub account. Never give a tool
  a personal access token of that account with Actions or Deployments write access.
- A merged change to `.github/` or `scripts/approved-release.mjs` changes these rules. CI
  puts a warning on such pull requests. Read them before merging.

## Paid guide files

The PDFs are not in this public repo. While the shop is closed that is fine. When
`store.open` becomes true, `check:guides` stops every build that lacks them, so moving the
files to private storage has to happen before the shop opens.
