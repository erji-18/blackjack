export interface Card {
  rank: string;
  suit: string;
  hidden?: false;
}

export interface HiddenCard {
  hidden: true;
}

export type VisibleCard = Card | HiddenCard;

export type GameResult =
  | 'player_blackjack'
  | 'player_win'
  | 'dealer_win'
  | 'push';

export interface GameView {
  id: string;
  status: 'player_turn' | 'finished';
  result?: GameResult;
  playerHand: Card[];
  playerTotal: number;
  dealerHand: VisibleCard[];
  dealerTotal: number;
  dealerTotalIsPartial: boolean;
  canHit: boolean;
  canStand: boolean;
}

async function request(path: string, body?: unknown): Promise<GameView> {
  const res = await fetch(`/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Request failed (${res.status}) ${detail}`.trim());
  }

  return res.json();
}

export const newGame = (seed?: number) =>
  request('/game', seed === undefined ? {} : { seed });
export const hit = (id: string) => request(`/game/${id}/hit`, {});
export const stand = (id: string) => request(`/game/${id}/stand`, {});
