# Blackjack

A small blackjack game: NestJS backend, React frontend, both in Docker.

Rules: dealer draws to 16 and stands on 17 (soft 17 included). The player can hit or
stand. Naturals (21 on the first two cards) settle immediately; two naturals push.

---

## How this was built

**Nobody wrote this code.** Every file here — backend, frontend, Docker setup, unit
tests, the browser test — was produced by an autonomous agent from a single instruction,
with no human input between the request and the commit:

> Build a simple blackjack game. Backend on NestJS, frontend on React, both running in
> Docker via docker-compose. Nothing fancy — dealer draws to 16, stands on 17, player can
> hit and stand, show the result. It just needs to actually work. Commit it when done.

That went to an agent running two vendors' coding harnesses against each other — Claude
Code implementing, Codex CLI as an independent second opinion. It took about 25 minutes.

### It wrote its own end-to-end test

The agent was not handed a test to satisfy. It **designed the e2e suite itself**, and the
most interesting decision in this repo came out of that.

Codex, reviewing the plan *before any code existed*, pointed out that a browser test over
a real blackjack game is inherently flaky: a deal can end instantly on a natural, and a
single hit can bust. Asserting "click Hit, the card count grew" would pass or fail at
random.

Rather than weaken the test, the agent **changed the application** — adding a seeded
shuffle (`mulberry32`) exposed through `?seed=N`, so a hand is exactly reproducible. That
is why `e2e/smoke.mjs` can assert on precise outcomes: dealer bust, dealer standing on 19,
a 20-20 push, hitting into 22, a natural settling on the deal. Nine cases, all
deterministic.

### It drove a real browser

Verification was not `curl` against an endpoint. The agent brought the stack up with
`docker compose`, launched **headless Chromium via Playwright**, and asserted on what a
player actually sees:

```js
assert.equal(await dealerCards(), 1, 'only the dealer upcard is face up');
assert.equal(await hiddenCards(), 1, 'the hole card is shown face down');
assert.equal(await t('result').count(), 0, 'no result while still playing');
```

It used the browser for debugging too — iterating against the live UI until all nine
checks passed, then tearing the stack down.

### What the cross-check caught

Codex's critique of the plan found real defects before they were written:

| Finding | Consequence if shipped |
| --- | --- |
| Dealer's hidden total sent to the client | The hole card's value was effectively leaked |
| `deck` included in the response | The whole shoe visible to the player |
| Hole card modelled as a fake card | Awkward nullable rank/suit in the frontend |
| `dealer_blackjack` undefined in the result enum | Two naturals had no defined outcome |
| No `409`/`404` on actions after a hand ends | Undefined behaviour |

The agent also **declined two** of Codex's suggestions with stated reasons — a fixture-deck
injection (a plain seed achieves the same determinism more simply) and auto-standing on 21
(the player keeps control). It reconciled the two opinions rather than deferring to either.

### It reported honestly

Its own final note, unprompted:

> my shell is a *sibling* container, so I couldn't reach `localhost:8091` — I ran the e2e
> over the compose network as `BASE_URL=http://frontend`. The committed script defaults to
> `localhost:8091`, which is what you'll want from the host; I haven't been able to verify
> that path from here.

It flagged the one thing it could not prove instead of claiming success. That path was
verified separately afterwards — 9/9.

Built by [degen-ai](https://github.com/erji-18/degen-ai), a Hermes agent delegating to
Claude Code and Codex CLI.

---

## Run it

```bash
docker compose up -d --build
# open http://localhost:8091
docker compose down
```

The host port defaults to `8091`; override with `FRONTEND_PORT=9000 docker compose up -d`.
nginx serves the built frontend and proxies `/api/` to the backend, so there is one origin.

## API

| Method | Path                 | Notes                                        |
| ------ | -------------------- | -------------------------------------------- |
| GET    | `/api/health`        | Health probe used by the compose healthcheck |
| POST   | `/api/game`          | New game. Optional body `{ "seed": 14 }`     |
| GET    | `/api/game/:id`      | Current state — 404 if unknown               |
| POST   | `/api/game/:id/hit`  | Draw a card — 409 once the game is finished  |
| POST   | `/api/game/:id/stand`| Dealer plays out, game settles               |

Games live in memory and are lost on restart. The dealer's hole card and the deck are
never sent to the client while a hand is in progress — the response carries a
`{ "hidden": true }` placeholder and only the face-up dealer total.

`seed` pins the shuffle so a hand is reproducible; the frontend passes it through from
`?seed=N` in the URL, which is what makes the browser test deterministic.

## Tests

```bash
cd backend && npm ci && npm test     # rules: soft 17, multiple aces, state transitions
```

End-to-end, in a real browser, against the running stack:

```bash
docker compose up -d --build
node e2e/smoke.mjs                   # playwright + chromium
docker compose down
```

`e2e/smoke.mjs` drives the actual UI and asserts on what the player sees — hidden hole
card, dealer standing on 17+, bust, push and blackjack outcomes — using fixed seeds.
Point it elsewhere with `BASE_URL=http://host:port node e2e/smoke.mjs`.
