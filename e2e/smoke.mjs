/**
 * Browser end-to-end test: drives the real UI in headless Chromium against the
 * running docker-compose stack and asserts on what the player actually sees.
 *
 *   node e2e/smoke.mjs            # against http://localhost:8091
 *   BASE_URL=... node e2e/smoke.mjs
 *
 * The app accepts ?seed=N, which pins the shuffle, so every expectation below is
 * an exact value rather than "something probably happened".
 */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE_URL =
  process.env.BASE_URL ?? `http://localhost:${process.env.FRONTEND_PORT ?? 8091}`;

const failures = [];
let browser;
let page;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ok   ${name}`);
  } catch (err) {
    failures.push({ name, err });
    console.log(`  FAIL ${name}\n       ${err.message}`);
  }
}

const t = (id) => page.getByTestId(id);

async function deal(seed) {
  await page.goto(`${BASE_URL}/?seed=${seed}`, { waitUntil: 'domcontentloaded' });
  await t('deal').click();
  await t('player-cards').waitFor({ state: 'visible' });
}

const playerCards = () => t('player-cards').getByTestId('card').count();
const dealerCards = () => t('dealer-cards').getByTestId('card').count();
const hiddenCards = () => t('dealer-cards').getByTestId('card-hidden').count();
const text = (id) => t(id).innerText();

async function main() {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 900, height: 900 } });

  page.on('pageerror', (err) => failures.push({ name: 'page error', err }));

  console.log(`blackjack e2e against ${BASE_URL}`);

  await test('page loads with the game title and a deal button', async () => {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    assert.match(await page.innerText('h1'), /blackjack/i);
    assert.equal(await t('deal').isEnabled(), true);
    // Nothing is dealt yet, so hit/stand must be unavailable.
    assert.equal(await t('hit').isDisabled(), true);
    assert.equal(await t('stand').isDisabled(), true);
  });

  await test('deal shows two player cards and hides the dealer hole card', async () => {
    await deal(14);
    assert.equal(await playerCards(), 2);
    assert.equal(await dealerCards(), 1, 'only the dealer upcard is face up');
    assert.equal(await hiddenCards(), 1, 'the hole card is shown face down');
    // The visible dealer total must be the upcard only, flagged as partial.
    assert.equal(await text('dealer-total'), '10+');
    assert.equal(await text('player-total'), '19');
    assert.equal(await t('result').count(), 0, 'no result while still playing');
  });

  await test('stand reveals the hole card and the player wins when the dealer busts', async () => {
    await deal(14); // player 19, dealer draws past 21
    await t('stand').click();
    await t('result').waitFor();
    assert.equal(await text('result'), 'You win');
    assert.equal(await hiddenCards(), 0, 'hole card is revealed');
    assert.equal(await dealerCards(), 3);
    assert.equal(await text('dealer-total'), '25', 'dealer busted in the open');
    assert.equal(await t('hit').isDisabled(), true);
    assert.equal(await t('stand').isDisabled(), true);
  });

  await test('dealer draws to 16 and stands on 17 or better', async () => {
    await deal(29); // dealer upcard 3, must keep drawing
    assert.equal(await text('dealer-total'), '3+');
    await t('stand').click();
    await t('result').waitFor();
    const dealerTotal = Number(await text('dealer-total'));
    assert.ok(dealerTotal >= 17 && dealerTotal <= 21, `dealer stood on ${dealerTotal}`);
    assert.equal(dealerTotal, 19);
    assert.equal(await text('player-total'), '18');
    assert.equal(await text('result'), 'Dealer wins');
  });

  await test('equal totals are a push', async () => {
    await deal(76); // both end on 20
    await t('stand').click();
    await t('result').waitFor();
    assert.equal(await text('player-total'), '20');
    assert.equal(await text('dealer-total'), '20');
    assert.equal(await text('result'), 'Push — nobody wins');
  });

  await test('hitting past 21 busts the player and ends the hand', async () => {
    await deal(0); // 12, then two hits reach 22
    assert.equal(await text('player-total'), '12');
    await t('hit').click();
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="player-cards"] [data-testid="card"]').length === 3,
    );
    await t('hit').click();
    await t('result').waitFor();
    assert.equal(await playerCards(), 4);
    assert.equal(await text('player-total'), '22');
    assert.equal(await text('result'), 'Dealer wins');
    assert.equal(await hiddenCards(), 0);
    assert.equal(await t('hit').isDisabled(), true, 'cannot hit a busted hand');
  });

  await test('a natural blackjack settles on the deal', async () => {
    await deal(5);
    await t('result').waitFor();
    assert.equal(await text('player-total'), '21');
    assert.equal(await playerCards(), 2);
    assert.equal(await text('result'), 'Blackjack! You win');
    assert.equal(await hiddenCards(), 0, 'the dealer hand is revealed at once');
  });

  await test('new game deals a fresh hand', async () => {
    await deal(0);
    await t('hit').click();
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="player-cards"] [data-testid="card"]').length === 3,
    );
    await t('deal').click(); // labelled "New game" once a hand is in progress
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="player-cards"] [data-testid="card"]').length === 2,
    );
    assert.equal(await playerCards(), 2);
    assert.equal(await hiddenCards(), 1);
  });

  await test('no unexpected errors were surfaced to the user', async () => {
    assert.equal(await t('error').count(), 0);
  });
}

try {
  await main();
} catch (err) {
  failures.push({ name: 'harness', err });
} finally {
  await browser?.close();
}

if (failures.length) {
  console.error(`\n${failures.length} check(s) failed`);
  for (const f of failures) console.error(`- ${f.name}: ${f.err.stack ?? f.err}`);
  process.exit(1);
}
console.log('\nall checks passed');
