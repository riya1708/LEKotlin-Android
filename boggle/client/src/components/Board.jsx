import { useState, useRef, useCallback } from 'react';

function isAdjacent(a, b) {
  const ar = Math.floor(a / 4), ac = a % 4;
  const br = Math.floor(b / 4), bc = b % 4;
  return Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1 && a !== b;
}

export default function Board({ board, onSubmit, disabled }) {
  const [path, setPath] = useState([]);
  const dragging = useRef(false);
  const boardRef = useRef(null);

  const getTileAt = useCallback((x, y) => {
    const tiles = boardRef.current?.querySelectorAll('[data-idx]');
    if (!tiles) return null;
    for (const tile of tiles) {
      const r = tile.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return parseInt(tile.dataset.idx);
      }
    }
    return null;
  }, []);

  const startAt = useCallback((idx) => {
    if (disabled) return;
    dragging.current = true;
    setPath([idx]);
  }, [disabled]);

  const extendTo = useCallback((idx) => {
    if (!dragging.current) return;
    setPath(prev => {
      if (prev.includes(idx)) return prev;
      const last = prev[prev.length - 1];
      if (last === undefined || isAdjacent(last, idx)) return [...prev, idx];
      return prev;
    });
  }, []);

  const finish = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = false;
    setPath(prev => {
      if (prev.length > 0) {
        const word = prev.map(i => board[i]).join('');
        onSubmit(word, prev);
      }
      return [];
    });
  }, [board, onSubmit]);

  const handlePointerDown = (e, idx) => {
    e.preventDefault();
    startAt(idx);
  };

  const handlePointerMove = (e) => {
    if (!dragging.current) return;
    const idx = getTileAt(e.clientX, e.clientY);
    if (idx !== null) extendTo(idx);
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const idx = getTileAt(t.clientX, t.clientY);
    if (idx !== null) extendTo(idx);
  };

  const currentWord = path.map(i => board[i]).join('').toUpperCase();

  return (
    <div className="game-center">
      <div className="word-preview">{currentWord || ' '}</div>
      <div
        ref={boardRef}
        className="board"
        onPointerMove={handlePointerMove}
        onPointerUp={finish}
        onPointerLeave={finish}
        onTouchMove={handleTouchMove}
        onTouchEnd={finish}
      >
        {board.map((letter, idx) => {
          const selected = path.includes(idx);
          const orderPos = path.indexOf(idx);
          return (
            <div
              key={idx}
              data-idx={idx}
              className={`tile${selected ? ' selected' : ''}${path[0] === idx ? ' first-selected' : ''}`}
              onPointerDown={e => handlePointerDown(e, idx)}
            >
              <span className="tile-letter">{letter}</span>
              {selected && <span className="tile-order">{orderPos + 1}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
