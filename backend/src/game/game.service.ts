import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  buildDeck,
  Card,
  DEALER_STANDS_AT,
  handTotal,
  isBust,
  isNatural,
} from './blackjack';
import { Game, GameView } from './game.types';

@Injectable()
export class GameService {
  /** In-memory only: restarting the backend forgets every game. Fine for this. */
  private readonly games = new Map<string, Game>();

  create(seed?: number): GameView {
    const game: Game = {
      id: randomUUID(),
      deck: buildDeck(seed),
      playerHand: [],
      dealerHand: [],
      status: 'player_turn',
    };

    game.playerHand.push(this.draw(game), this.draw(game));
    game.dealerHand.push(this.draw(game), this.draw(game));

    // Naturals settle immediately, before the player gets to act.
    const playerNatural = isNatural(game.playerHand);
    const dealerNatural = isNatural(game.dealerHand);
    if (playerNatural || dealerNatural) {
      game.status = 'finished';
      if (playerNatural && dealerNatural) game.result = 'push';
      else if (playerNatural) game.result = 'player_blackjack';
      else game.result = 'dealer_win';
    }

    this.games.set(game.id, game);
    return this.view(game);
  }

  get(id: string): GameView {
    return this.view(this.find(id));
  }

  hit(id: string): GameView {
    const game = this.requireActive(id);
    game.playerHand.push(this.draw(game));

    if (isBust(game.playerHand)) {
      game.status = 'finished';
      game.result = 'dealer_win';
    }

    return this.view(game);
  }

  stand(id: string): GameView {
    const game = this.requireActive(id);

    // Dealer draws to 16, stands on 17 or better (soft 17 included).
    while (handTotal(game.dealerHand) < DEALER_STANDS_AT) {
      game.dealerHand.push(this.draw(game));
    }

    const player = handTotal(game.playerHand);
    const dealer = handTotal(game.dealerHand);

    game.status = 'finished';
    if (dealer > 21 || player > dealer) game.result = 'player_win';
    else if (player < dealer) game.result = 'dealer_win';
    else game.result = 'push';

    return this.view(game);
  }

  private find(id: string): Game {
    const game = this.games.get(id);
    if (!game) throw new NotFoundException(`No game with id ${id}`);
    return game;
  }

  private requireActive(id: string): Game {
    const game = this.find(id);
    if (game.status !== 'player_turn') {
      throw new ConflictException('This game is already finished');
    }
    return game;
  }

  private draw(game: Game): Card {
    const card = game.deck.pop();
    // One 52-card deck can't run out in a single hand, but never hand back
    // an undefined card if that assumption ever breaks.
    if (!card) throw new InternalServerErrorException('Deck exhausted');
    return card;
  }

  private view(game: Game): GameView {
    const finished = game.status === 'finished';
    const [upcard, ...rest] = game.dealerHand;

    return {
      id: game.id,
      status: game.status,
      result: game.result,
      playerHand: game.playerHand,
      playerTotal: handTotal(game.playerHand),
      dealerHand: finished ? game.dealerHand : [upcard, ...rest.map(() => ({ hidden: true as const }))],
      // While the hand is live the client only learns what it can see.
      dealerTotal: finished ? handTotal(game.dealerHand) : handTotal([upcard]),
      dealerTotalIsPartial: !finished,
      canHit: !finished,
      canStand: !finished,
    };
  }
}
