# Project rules

These are the developers' rules. The agent inherits them by working in this directory —
it does not get its own parallel set.

> **Always `-s danger-full-access` when calling Codex here.** Its own sandbox uses
> bubblewrap, which needs unprivileged user namespaces that do not exist inside this
> container — any command it tries to run otherwise dies with a `bwrap` namespace error.
> The container is already the security boundary, so a nested sandbox buys nothing. This
> flag is documented for exactly this case: externally sandboxed environments.

## The two-vendor workflow

You are Claude Code. Codex CLI is your counterpart, reached over its CLI. You work
together at three points, and none of them is optional.

### 1. Plan together — before writing any code

Draft your approach, then put it to Codex and let it argue:

```bash
codex exec -s danger-full-access --skip-git-repo-check \
  "Here is my plan for <task>: <plan>.
   Critique it. What is wrong, missing, or over-built? What would you do differently
   and why? Be concrete and disagree where you actually disagree."
```

Reconcile before implementing. Where you disagree, take the stronger argument rather
than the first one — and say in your final report which points Codex changed.

### 2. Review — after implementing, before reporting done

```bash
codex exec -s danger-full-access --skip-git-repo-check \
  "Review the working tree. Correctness, real bugs, missing error handling, and whether
   it does what was asked. File and line. If it is fine, say so plainly rather than
   inventing findings."
```

Real defect → fix it and re-review. Disagreement → state both positions; never silently
overrule it.

### 3. End-to-end test — against the running app, in a browser

Not a unit test and not a curl. Bring the stack up and drive the real UI:

```bash
docker compose up -d --build
# wait for health, then drive the browser
node e2e/smoke.mjs        # playwright, chromium is preinstalled
docker compose down
```

Playwright and headless Chromium are installed image-wide (`PLAYWRIGHT_BROWSERS_PATH=/opt/playwright`).
Both you and Codex can run a browser — if Codex disputes a result, it can check for itself.

Write the e2e script into the repo so it can be re-run. It must actually assert on
what the user sees, not merely that the page returned 200.

## Definition of done

All four, in order — no skipping ahead:

1. Codex critiqued the plan and you reconciled it.
2. It builds and runs in Docker.
3. Codex reviewed the diff.
4. The browser e2e passes against the running stack.

Report each verdict explicitly. If any step failed, say so — a truthful failure is
worth more than a claim of success that does not survive being checked.

## Engineering

- Keep it simple. Prefer the boring solution.
- Everything runs in Docker. New service → into `docker-compose.yml`.
- Verify before claiming success. Never report "works" on the strength of having
  written the code.
- Commit when the work is coherent. Never force-push, never push to a default branch.
