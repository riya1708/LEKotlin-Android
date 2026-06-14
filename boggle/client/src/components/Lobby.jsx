import { useState, useEffect } from 'react';
import socket from '../socket.js';

export default function Lobby() {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState(null); // null | 'create' | 'join'
  const [error, setError] = useState('');

  useEffect(() => {
    const handler = msg => setError(msg);
    socket.on('room-error', handler);
    return () => socket.off('room-error', handler);
  }, []);

  const tryCreate = () => {
    if (!playerName.trim()) { setError('Enter your name first'); return; }
    setMode('create');
    setError('');
  };

  const tryJoin = () => {
    if (!playerName.trim()) { setError('Enter your name first'); return; }
    setMode('join');
    setError('');
  };

  const createRoom = () => {
    if (!playerName.trim()) { setError('Enter your name first'); return; }
    setError('');
    socket.emit('create-room', { playerName: playerName.trim() });
  };

  const joinRoom = () => {
    if (!playerName.trim()) { setError('Enter your name first'); return; }
    if (!joinCode.trim()) { setError('Enter a room code'); return; }
    setError('');
    socket.emit('join-room', { roomCode: joinCode.trim(), playerName: playerName.trim() });
  };

  return (
    <div className="screen">
      <div className="card">
        <div className="logo">BOGGLE</div>
        <p className="subtitle">Find words, beat your friends</p>

        {error && <div className="error-msg">{error}</div>}

        <div className="field">
          <label>Your name</label>
          <input
            type="text"
            placeholder="Enter your name"
            value={playerName}
            maxLength={20}
            onChange={e => { setPlayerName(e.target.value); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && !mode && tryCreate()}
            autoFocus
          />
        </div>

        {!mode && (
          <div className="btn-group">
            <button className="btn btn-primary" onClick={tryCreate}>
              Create Room
            </button>
            <button className="btn btn-secondary" onClick={tryJoin}>
              Join Room
            </button>
          </div>
        )}

        {mode === 'create' && (
          <div className="btn-group">
            <button className="btn btn-primary" onClick={createRoom}>
              Create &amp; Start Lobby
            </button>
            <button className="btn btn-secondary" onClick={() => { setMode(null); setError(''); }}>
              Back
            </button>
          </div>
        )}

        {mode === 'join' && (
          <>
            <div className="field" style={{ marginTop: 12 }}>
              <label>Room code</label>
              <input
                type="text"
                placeholder="e.g. ABC123"
                value={joinCode}
                maxLength={8}
                onChange={e => { setJoinCode(e.target.value.toUpperCase()); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && joinRoom()}
                autoFocus
              />
            </div>
            <div className="btn-group">
              <button className="btn btn-primary" onClick={joinRoom}>
                Join Game
              </button>
              <button className="btn btn-secondary" onClick={() => { setMode(null); setError(''); }}>
                Back
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
