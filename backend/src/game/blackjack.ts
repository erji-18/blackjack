/**
 * Pure blackjack rules. No state, no framework — everything here is a plain function
 * so the edge cases (soft hands, multiple aces) can be unit tested directly.
 */

export const SUITS = ['S', 'H', 'D', 'C'] as const;
export const RANKS = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];

export interface Card {
  rank: Rank;
  suit: Suit;
}

/** Dealer keeps drawing below this, stands on it and above. */
export const DEALER_STANDS_AT = 17;
const BLACKJACK = 21;

export function cardValue(rank: Rank): number {
  if (rank === 'A') return 11;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  return Number(rank);
}

/**
 * Best total for a hand: aces start at 11 and get demoted to 1 one at a time
 * while the hand is over 21. A+6 scores 17 (a soft 17 — the dealer stands on it).
 */
export function handTotal(hand: Card[]): number {
  let total = 0;
  let aces = 0;

  for (const card of hand) {
    total += cardValue(card.rank);
    if (card.rank === 'A') aces += 1;
  }

  while (total > BLACKJACK && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return total;
}

export function isBust(hand: Card[]): boolean {
  return handTotal(hand) > BLACKJACK;
}

/** A natural: 21 on the first two cards only. */
export function isNatural(hand: Card[]): boolean {
  return hand.length === 2 && handTotal(hand) === BLACKJACK;
}

export function freshDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

/**
 * Deterministic PRNG (mulberry32). Used only when the caller supplies a seed,
 * which is what lets the browser e2e assert on known hands instead of guessing.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates, in place. */
export function shuffle(deck: Card[], random: () => number = Math.random): Card[] {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function buildDeck(seed?: number): Card[] {
  const random = seed === undefined ? Math.random : mulberry32(seed);
  return shuffle(freshDeck(), random);
}
