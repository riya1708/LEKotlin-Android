import { useState, useEffect, useCallback } from 'react';
import socket from '../socket.js';
import Board from './Board.jsx';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function scoreLabel(score) {
  return `+${score}`;
}

export default function Game({ gameState, addMyWord }) {
  const { board, timeLeft, players, playerId, myWords } = gameState;
  const [feedback, setFeedback] = useState(null); // { text, type: 'valid' | 'invalid' }

  useEffect(() => {
    const handler = (result) => {
      if (result.valid) {
        setFeedback({ text: `${result.word.toUpperCase()} +${result.score}`, type: 'valid' });
        addMyWord({ word: result.word, score: result.score });
      } else {
        setFeedback({ text: result.reason || 'Invalid', type: 'invalid' });
      }
      setTimeout(() => setFeedback(null), 1500);
    };
    socket.on('word-result', handler);
    return () => socket.off('word-result', handler);
  }, [addMyWord]);

  const handleSubmit = useCallback((word, path) => {
    if (word.length < 3) return;
    socket.emit('submit-word', { word, path });
  }, []);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const myScore = players.find(p => p.id === playerId)?.score ?? 0;

  return (
    <div className="game-screen">
      <div className="game-header">
        <span className="logo">BOGGLE</span>
        <div className="timer-wrap">
          <span className={`timer-display${timeLeft <= 30 ? ' urgent' : ''}`}>
            {formatTime(timeLeft)}
          </span>
          <span className="timer-label">Time Left</span>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'right' }}>
          <div style={{ fontWeight: 700, color: '#a78bfa', fontSize: '1.1rem' }}>{myScore} pts</div>
          <div>{myWords.length} words</div>
        </div>
      </div>

      <div className="game-body">
        {/* Left: scoreboard */}
        <div className="side-panel">
          <div className="panel-box">
            <div className="panel-title">Leaderboard</div>
            {sortedPlayers.map((p, i) => (
              <div key={p.id} className={`score-row${p.id === playerId ? ' me' : ''}`}>
                <span className="rank">#{i + 1}</span>
                <span className="s-name">{p.name}</span>
                <span className="s-words">{p.wordCount}w</span>
                <span className="s-score">{p.score}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center: board */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          {board && (
            <Board
              board={board}
              onSubmit={handleSubmit}
              disabled={timeLeft <= 0}
            />
          )}
          {feedback && (
            <div className={`word-feedback ${feedback.type}`}>{feedback.text}</div>
          )}
          {!feedback && <div className="word-feedback" />}
        </div>

        {/* Right: found words */}
        <div className="side-panel">
          <div className="panel-box">
            <div className="panel-title">Your Words</div>
            <div className="found-words">
              {myWords.length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '12px 0' }}>
                  Start finding words!
                </p>
              )}
              {myWords.map((w, i) => (
                <div key={i} className="found-word-item">
                  <span className="fw-word">{w.word}</span>
                  <span className="fw-score">{scoreLabel(w.score)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
