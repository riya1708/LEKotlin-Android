import { useState } from 'react';
import socket from '../socket.js';

export default function WaitingRoom({ gameState }) {
  const { roomCode, isHost, playerId, hostId, players } = gameState;
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const startGame = () => socket.emit('start-game');

  return (
    <div className="screen">
      <div className="card">
        <div className="waiting-header">
          <div className="logo">BOGGLE</div>
          <h2>Waiting Room</h2>
          <p className="subtitle">Share the code with friends to join</p>
        </div>

        <div className="room-code-box" onClick={copyCode} title="Click to copy">
          <span className="code">{roomCode}</span>
          <span className="copy-hint">{copied ? '✓ Copied!' : 'Tap to copy'}</span>
        </div>

        <div className="players-list">
          <h3>Players ({players.length}/8)</h3>
          {players.map(p => (
            <div key={p.id} className="player-item">
              <div className="player-avatar">{(p.name || '?')[0].toUpperCase()}</div>
              <span className="player-name">{p.name}</span>
              {p.id === playerId && <span className="you-badge">you</span>}
              {p.id === hostId && <span className="host-badge">host</span>}
            </div>
          ))}
        </div>

        {isHost ? (
          <button className="btn btn-primary" onClick={startGame}>
            Start Game {players.length < 2 && '(solo)'}
          </button>
        ) : (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Waiting for the host to start...
          </p>
        )}
      </div>
    </div>
  );
}
