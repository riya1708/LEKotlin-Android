import { useState, useEffect } from 'react';
import socket from './socket.js';
import Lobby from './components/Lobby.jsx';
import WaitingRoom from './components/WaitingRoom.jsx';
import Game from './components/Game.jsx';
import Results from './components/Results.jsx';

export default function App() {
  const [screen, setScreen] = useState('lobby');
  const [gameState, setGameState] = useState({
    roomCode: '',
    isHost: false,
    playerId: '',
    hostId: '',
    players: [],
    board: null,
    timeLeft: 180,
    myWords: [],
    results: null,
  });

  useEffect(() => {
    socket.connect();

    socket.on('room-created', data => {
      setGameState(s => ({ ...s, ...data }));
      setScreen('waiting');
    });

    socket.on('room-joined', data => {
      setGameState(s => ({ ...s, ...data }));
      setScreen('waiting');
    });

    socket.on('room-error', msg => alert(msg));

    socket.on('players-update', players => {
      setGameState(s => ({ ...s, players }));
    });

    socket.on('host-changed', newHostId => {
      setGameState(s => ({
        ...s,
        hostId: newHostId,
        isHost: socket.id === newHostId,
      }));
    });

    socket.on('game-started', ({ board, timeLeft }) => {
      setGameState(s => ({ ...s, board, timeLeft, myWords: [] }));
      setScreen('playing');
    });

    socket.on('timer-tick', timeLeft => {
      setGameState(s => ({ ...s, timeLeft }));
    });

    socket.on('game-ended', results => {
      setGameState(s => ({ ...s, results }));
      setScreen('ended');
    });

    socket.on('reset-to-lobby', ({ players }) => {
      setGameState(s => ({ ...s, players, board: null, myWords: [], results: null }));
      setScreen('waiting');
    });

    return () => socket.removeAllListeners();
  }, []);

  const addMyWord = wordEntry => {
    setGameState(s => ({ ...s, myWords: [wordEntry, ...s.myWords] }));
  };

  if (screen === 'lobby') return <Lobby />;
  if (screen === 'waiting') return <WaitingRoom gameState={gameState} />;
  if (screen === 'playing') return <Game gameState={gameState} addMyWord={addMyWord} />;
  if (screen === 'ended') return <Results gameState={gameState} />;
  return null;
}
