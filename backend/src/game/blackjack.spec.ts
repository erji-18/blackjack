import { buildDeck, Card, handTotal, isNatural, Rank } from './blackjack';
import { GameService } from './game.service';

const hand = (...ranks: Rank[]): Card[] =>
  ranks.map((rank) => ({ rank, suit: 'S' as const }));

describe('handTotal', () => {
  it('counts face cards as ten', () => {
    expect(handTotal(hand('K', '7'))).toBe(17);
  });

  it('scores a soft 17 as 17', () => {
    expect(handTotal(hand('A', '6'))).toBe(17);
  });

  it('demotes one ace at a time', () => {
    expect(handTotal(hand('A', 'A', '9'))).toBe(21);
  });

  it('demotes every ace rather than busting', () => {
    expect(handTotal(hand('A', 'A', 'A', 'A', '9'))).toBe(13);
  });

  it('busts when no ace can save the hand', () => {
    expect(handTotal(hand('K', 'Q', '5'))).toBe(25);
  });
});

describe('isNatural', () => {
  it('is true for 21 on two cards', () => {
    expect(isNatural(hand('A', 'K'))).toBe(true);
  });

  it('is false for 21 on three cards', () => {
    expect(isNatural(hand('7', '7', '7'))).toBe(false);
  });
});

describe('buildDeck', () => {
  it('makes 52 distinct cards', () => {
    const deck = buildDeck(1);
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((c) => `${c.rank}${c.suit}`)).size).toBe(52);
  });

  it('is deterministic for a given seed', () => {
    expect(buildDeck(42)).toEqual(buildDeck(42));
    expect(buildDeck(42)).not.toEqual(buildDeck(43));
  });
});

describe('GameService', () => {
  let service: GameService;

  beforeEach(() => {
    service = new GameService();
  });

  it('deals two cards to each side and hides the hole card', () => {
    const game = service.create(7);
    expect(game.playerHand).toHaveLength(2);
    expect(game.dealerHand).toHaveLength(2);
    expect(game.dealerHand[1]).toEqual({ hidden: true });
    expect(game.dealerTotalIsPartial).toBe(true);
  });

  it('never exposes the deck', () => {
    expect(Object.keys(service.create(7))).not.toContain('deck');
  });

  it('reveals the dealer hand and stands on 17 or better after a stand', () => {
    const game = service.stand(service.create(7).id);
    expect(game.status).toBe('finished');
    expect(game.dealerTotalIsPartial).toBe(false);
    expect(game.dealerHand.every((c) => !('hidden' in c))).toBe(true);
    expect(game.dealerTotal >= 17).toBe(true);
    expect(game.result).toBeDefined();
  });

  it('rejects actions on a finished game', () => {
    const { id } = service.create(7);
    service.stand(id);
    expect(() => service.hit(id)).toThrow(/finished/i);
    expect(() => service.stand(id)).toThrow(/finished/i);
  });

  it('rejects an unknown game id', () => {
    expect(() => service.get('nope')).toThrow(/No game/i);
  });

  it('ends the game when the player busts', () => {
    // Hit until the hand busts; the service must close the game itself.
    let game = service.create(3);
    while (game.status === 'player_turn' && game.playerTotal <= 21) {
      game = service.hit(game.id);
    }
    expect(game.status).toBe('finished');
    expect(game.playerTotal).toBeGreaterThan(21);
    expect(game.result).toBe('dealer_win');
  });

  it('settles naturals on the deal without the player acting', () => {
    // Find a seed that deals somebody a natural, then check it is already over.
    let dealt = null;
    for (let seed = 0; seed < 500 && !dealt; seed++) {
      const game = service.create(seed);
      if (game.status === 'finished') dealt = game;
    }
    expect(dealt).not.toBeNull();
    expect(['player_blackjack', 'dealer_win', 'push']).toContain(dealt!.result);
    expect(dealt!.dealerTotalIsPartial).toBe(false);
  });
});
