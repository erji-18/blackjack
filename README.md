# Blackjack

A small blackjack game: NestJS backend, React frontend, both in Docker.

Rules: dealer draws to 16 and stands on 17 (soft 17 included). The player can hit or
stand. Naturals (21 on the first two cards) settle immediately; two naturals push.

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
