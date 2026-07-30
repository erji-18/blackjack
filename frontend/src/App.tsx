import { useState } from 'react';
import { GameResult, GameView, VisibleCard, hit, newGame, stand } from './api';

const SUIT_SYMBOL: Record<string, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

const RESULT_TEXT: Record<GameResult, string> = {
  player_blackjack: 'Blackjack! You win',
  player_win: 'You win',
  dealer_win: 'Dealer wins',
  push: 'Push — nobody wins',
};

/** An optional ?seed=N gives a reproducible shuffle; the e2e test relies on it. */
function seedFromUrl(): number | undefined {
  const raw = new URLSearchParams(window.location.search).get('seed');
  if (raw === null) return undefined;
  const seed = Number(raw);
  return Number.isFinite(seed) ? seed : undefined;
}

function CardView({ card }: { card: VisibleCard }) {
  if ('hidden' in card && card.hidden) {
    return (
      <span className="card card--hidden" data-testid="card-hidden">
        ?
      </span>
    );
  }

  const red = card.suit === 'H' || card.suit === 'D';
  return (
    <span
      className={`card ${red ? 'card--red' : ''}`}
      data-testid="card"
      data-card={`${card.rank}${card.suit}`}
    >
      {card.rank}
      {SUIT_SYMBOL[card.suit] ?? card.suit}
    </span>
  );
}

function Hand({
  label,
  cards,
  total,
  partial,
  testid,
}: {
  label: string;
  cards: VisibleCard[];
  total: number;
  partial: boolean;
  testid: string;
}) {
  return (
    <section className="hand">
      <h2>
        {label}{' '}
        <span data-testid={`${testid}-total`}>
          {total}
          {partial ? '+' : ''}
        </span>
      </h2>
      <div className="cards" data-testid={`${testid}-cards`}>
        {cards.map((card, i) => (
          <CardView key={i} card={card} />
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [game, setGame] = useState<GameView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Every action goes through here so a failed request can never leave the
  // buttons stuck disabled with no explanation on screen.
  async function run(action: () => Promise<GameView>) {
    setBusy(true);
    setError(null);
    try {
      setGame(await action());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  const playing = game?.status === 'player_turn';
  const finished = game?.status === 'finished';

  return (
    <main className="table">
      <h1>Blackjack</h1>
      <p className="rules">Dealer draws to 16 and stands on 17.</p>

      {game && (
        <>
          <Hand
            label="Dealer"
            cards={game.dealerHand}
            total={game.dealerTotal}
            partial={game.dealerTotalIsPartial}
            testid="dealer"
          />
          <Hand
            label="You"
            cards={game.playerHand}
            total={game.playerTotal}
            partial={false}
            testid="player"
          />
        </>
      )}

      {finished && game?.result && (
        <p className="result" data-testid="result">
          {RESULT_TEXT[game.result]}
        </p>
      )}

      {error && (
        <p className="error" data-testid="error">
          {error}
        </p>
      )}

      <div className="controls">
        <button
          data-testid="deal"
          disabled={busy}
          onClick={() => run(() => newGame(seedFromUrl()))}
        >
          {game ? 'New game' : 'Deal'}
        </button>
        <button
          data-testid="hit"
          disabled={busy || !playing}
          onClick={() => run(() => hit(game!.id))}
        >
          Hit
        </button>
        <button
          data-testid="stand"
          disabled={busy || !playing}
          onClick={() => run(() => stand(game!.id))}
        >
          Stand
        </button>
      </div>
    </main>
  );
}
