import socket from '../socket.js';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Results({ gameState }) {
  const { results, isHost, playerId } = gameState;

  if (!results) return null;

  const playAgain = () => socket.emit('play-again');

  return (
    <div className="results-screen">
      <div className="logo" style={{ fontSize: '2rem' }}>BOGGLE</div>
      <h2 style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Game Over!</h2>

      <div className="results-card">
        <div className="panel-title">Final Scores</div>
        {results.players.map((p, i) => (
          <div key={p.id} className="podium-row">
            <span className="podium-rank">{MEDALS[i] ?? `#${i + 1}`}</span>
            <div className="podium-info">
              <div className="podium-name">
                {p.name}{p.id === playerId ? ' (you)' : ''}
              </div>
              <div className="podium-words-count">{p.words.length} words found</div>

              <details className="words-accordion">
                <summary>▸ Show words</summary>
                <div className="accordion-words">
                  {p.words.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No words found</span>}
                  {p.words.map((w, j) => (
                    <span key={j} className="word-chip">
                      {w.word}
                      <span className="chip-score">+{w.score}</span>
                    </span>
                  ))}
                </div>
              </details>
            </div>
            <span className="podium-score">{p.score}</span>
          </div>
        ))}
      </div>

      {isHost ? (
        <button className="btn btn-primary" style={{ maxWidth: 320 }} onClick={playAgain}>
          Play Again
        </button>
      ) : (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Waiting for host to start a new game...</p>
      )}
    </div>
  );
}
