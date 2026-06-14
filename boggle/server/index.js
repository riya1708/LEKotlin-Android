import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import wordListPath from 'word-list';

const __dirname = dirname(fileURLToPath(import.meta.url));

// --------------- Word list ---------------
const WORDS = new Set(
  fs.readFileSync(wordListPath, 'utf8')
    .split('\n')
    .map(w => w.trim().toLowerCase())
    .filter(w => w.length >= 3 && w.length <= 15)
);
console.log(`Loaded ${WORDS.size} words`);

// --------------- Boggle game logic ---------------
const DICE = [
  'AAEEGN', 'ABBJOO', 'ACHOPS', 'AFFKPS',
  'AOOTTW', 'CIMOTU', 'DEILRX', 'DELRVY',
  'DISTTY', 'EEGHNW', 'EEINSU', 'EHRTVW',
  'EIOSST', 'ELRTTY', 'HIMNQU', 'HLNNRZ',
];

function generateBoard() {
  const shuffled = [...DICE].sort(() => Math.random() - 0.5);
  return shuffled.map(die => {
    const face = die[Math.floor(Math.random() * die.length)];
    return face === 'Q' ? 'Qu' : face;
  });
}

function getAdjacent(idx) {
  const row = Math.floor(idx / 4);
  const col = idx % 4;
  const adj = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr, nc = col + dc;
      if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) adj.push(nr * 4 + nc);
    }
  }
  return adj;
}

function isValidPath(path) {
  if (!Array.isArray(path) || path.length < 1) return false;
  if (path.some(i => typeof i !== 'number' || i < 0 || i > 15)) return false;
  if (new Set(path).size !== path.length) return false;
  for (let i = 1; i < path.length; i++) {
    if (!getAdjacent(path[i - 1]).includes(path[i])) return false;
  }
  return true;
}

function pathToWord(board, path) {
  return path.map(i => board[i]).join('').toLowerCase();
}

function scoreWord(word) {
  const len = word.length;
  if (len < 3) return 0;
  if (len <= 4) return 1;
  if (len === 5) return 2;
  if (len === 6) return 3;
  if (len === 7) return 5;
  return 11;
}

function validateWord(board, path, claimedWord) {
  if (!isValidPath(path)) return { valid: false, reason: 'Invalid path' };
  const formed = pathToWord(board, path);
  if (formed !== claimedWord.toLowerCase()) return { valid: false, reason: 'Path does not match word' };
  if (formed.length < 3) return { valid: false, reason: 'Too short (min 3 letters)' };
  if (!WORDS.has(formed)) return { valid: false, reason: 'Not a valid word' };
  return { valid: true };
}

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// --------------- Server setup ---------------
const app = express();
app.use(cors());
app.use(express.json());

// Serve the built React client (single-service deployment).
// `npm run build` in ../client produces ../client/dist.
const clientDist = `${__dirname}/../client/dist`;
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(`${clientDist}/index.html`));
  console.log('Serving client from', clientDist);
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

const rooms = new Map();
const GAME_DURATION = 180;

function getPlayerRoom(socketId) {
  for (const [code, room] of rooms) {
    if (room.players.has(socketId)) return { code, room };
  }
  return null;
}

function playerList(room) {
  return Array.from(room.players.values()).map(p => ({
    id: p.id,
    name: p.name,
    score: p.score,
    wordCount: p.words.length,
  }));
}

function endGame(room) {
  clearInterval(room.timerInterval);
  room.status = 'ended';
  const results = {
    players: Array.from(room.players.values())
      .map(p => ({ id: p.id, name: p.name, score: p.score, words: p.words }))
      .sort((a, b) => b.score - a.score),
    board: room.board,
  };
  io.to(room.code).emit('game-ended', results);
}

// --------------- Socket events ---------------
io.on('connection', socket => {
  socket.on('create-room', ({ playerName }) => {
    const code = generateRoomCode();
    const room = {
      code,
      host: socket.id,
      players: new Map(),
      status: 'waiting',
      board: null,
      timeLeft: GAME_DURATION,
      timerInterval: null,
    };
    room.players.set(socket.id, { id: socket.id, name: playerName, score: 0, words: [] });
    rooms.set(code, room);
    socket.join(code);
    socket.emit('room-created', {
      roomCode: code,
      isHost: true,
      playerId: socket.id,
      hostId: socket.id,
      players: playerList(room),
    });
  });

  socket.on('join-room', ({ roomCode, playerName }) => {
    const code = roomCode.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) { socket.emit('room-error', 'Room not found'); return; }
    if (room.status !== 'waiting') { socket.emit('room-error', 'Game already in progress'); return; }
    if (room.players.size >= 8) { socket.emit('room-error', 'Room is full (max 8 players)'); return; }

    room.players.set(socket.id, { id: socket.id, name: playerName, score: 0, words: [] });
    socket.join(code);
    const players = playerList(room);
    socket.emit('room-joined', { roomCode: code, isHost: false, playerId: socket.id, hostId: room.host, players });
    socket.to(code).emit('players-update', players);
  });

  socket.on('start-game', () => {
    const found = getPlayerRoom(socket.id);
    if (!found) return;
    const { code, room } = found;
    if (room.host !== socket.id || room.status !== 'waiting') return;

    room.status = 'playing';
    room.board = generateBoard();
    room.timeLeft = GAME_DURATION;
    io.to(code).emit('game-started', { board: room.board, timeLeft: GAME_DURATION });

    room.timerInterval = setInterval(() => {
      room.timeLeft--;
      io.to(code).emit('timer-tick', room.timeLeft);
      if (room.timeLeft <= 0) endGame(room);
    }, 1000);
  });

  socket.on('submit-word', ({ word, path }) => {
    const found = getPlayerRoom(socket.id);
    if (!found) return;
    const { code, room } = found;
    if (room.status !== 'playing') return;

    const player = room.players.get(socket.id);
    if (!player) return;

    const lowerWord = (word || '').toLowerCase();
    if (player.words.some(w => w.word === lowerWord)) {
      socket.emit('word-result', { word: lowerWord, valid: false, reason: 'Already found' });
      return;
    }

    const result = validateWord(room.board, path, word);
    if (result.valid) {
      const score = scoreWord(lowerWord);
      player.score += score;
      player.words.push({ word: lowerWord, score });
      socket.emit('word-result', { word: lowerWord, valid: true, score });
      io.to(code).emit('players-update', playerList(room));
    } else {
      socket.emit('word-result', { word: lowerWord, valid: false, reason: result.reason });
    }
  });

  socket.on('play-again', () => {
    const found = getPlayerRoom(socket.id);
    if (!found) return;
    const { code, room } = found;
    if (room.host !== socket.id || room.status !== 'ended') return;

    clearInterval(room.timerInterval);
    room.status = 'waiting';
    room.board = null;
    room.timeLeft = GAME_DURATION;
    for (const player of room.players.values()) {
      player.score = 0;
      player.words = [];
    }
    io.to(code).emit('reset-to-lobby', { players: playerList(room) });
  });

  socket.on('disconnect', () => {
    const found = getPlayerRoom(socket.id);
    if (!found) return;
    const { code, room } = found;

    room.players.delete(socket.id);
    if (room.players.size === 0) {
      clearInterval(room.timerInterval);
      rooms.delete(code);
      return;
    }
    if (room.host === socket.id) {
      room.host = room.players.keys().next().value;
      io.to(code).emit('host-changed', room.host);
    }
    io.to(code).emit('players-update', playerList(room));
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => console.log(`Boggle server on http://localhost:${PORT}`));
