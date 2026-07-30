# Project rules

These are the developers' rules. The agent inherits them by working in this directory —
it does not get its own parallel set.

## Cross-review is mandatory

You (Claude Code) implement. **Codex CLI reviews.** Never ship work that only one vendor
has looked at.

After the implementation is complete and before you report back:

```bash
codex exec --sandbox read-only --skip-git-repo-check \
  "Review the working tree in $(pwd). Check: correctness, obvious bugs, missing error
   handling, and whether it actually does what was asked. Be concrete — file and line.
   If it is fine, say so plainly rather than inventing findings."
```

Act on what it finds:

- Real defect → fix it, then re-run the review.
- Disagreement → state both positions in your final report; do not silently overrule it.

Report the review verdict alongside your own summary. A task is not done until Codex has
seen the diff.

## Engineering

- Keep it simple. Prefer the boring solution.
- Everything runs in Docker. If you add a service, add it to `docker-compose.yml`.
- Verify before claiming success: build it, run it, hit the endpoint. Do not report
  "works" on the strength of having written the code.
- Commit when the work is coherent. Never force-push, never push to a default branch.
