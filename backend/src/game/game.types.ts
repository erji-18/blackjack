import { Card } from './blackjack';

export type GameStatus = 'player_turn' | 'finished';

export type GameResult =
  | 'player_blackjack'
  | 'player_win'
  | 'dealer_win'
  | 'push';

/** Internal state. Never sent to the client as-is — the deck would leak. */
export interface Game {
  id: string;
  deck: Card[];
  playerHand: Card[];
  dealerHand: Card[];
  status: GameStatus;
  result?: GameResult;
}

/** The dealer's hole card while the player is still deciding. */
export interface HiddenCard {
  hidden: true;
}

export type VisibleCard = (Card & { hidden?: false }) | HiddenCard;

export interface GameView {
  id: string;
  status: GameStatus;
  result?: GameResult;
  playerHand: Card[];
  playerTotal: number;
  /** Contains a { hidden: true } placeholder until the game is finished. */
  dealerHand: VisibleCard[];
  /** Total of the dealer's *face-up* cards only while the game is in progress. */
  dealerTotal: number;
  dealerTotalIsPartial: boolean;
  canHit: boolean;
  canStand: boolean;
}
