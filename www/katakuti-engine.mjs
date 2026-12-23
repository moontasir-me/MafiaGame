/* কাটাকুটি: tic-tac-toe that never draws. Each side keeps only three marks on the page:
   writing the fourth rubs out that side's oldest one. Three in a line wins.
   Cells 0–8 read row by row. Shared by the page and the online server. */
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const KEEP = 3;

// marks[side] lists that side's cells, oldest first.
export const newGame = () => ({ marks: [[], []], turn: 0, moves: 0, winner: null, line: null, last: null, gone: null });
export const sideAt = (g, cell) => g.marks[0].includes(cell) ? 0 : g.marks[1].includes(cell) ? 1 : null;
export const free = g => g.winner !== null ? [] : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(c => sideAt(g, c) === null);
/* The mark that the side to move will lose with its next move. */
export const fading = (g, side = g.turn) => g.winner === null && g.marks[side].length >= KEEP ? g.marks[side][0] : null;

/* Returns the new game, or the same object when the move is not allowed. */
export function play(g, cell) {
  if (!Number.isInteger(cell) || !free(g).includes(cell)) return g;
  const side = g.turn, own = [...g.marks[side], cell], gone = own.length > KEEP ? own.shift() : null;
  const line = LINES.find(l => l.every(c => own.includes(c))) || null;
  return { marks: side ? [g.marks[0], own] : [own, g.marks[1]], turn: 1 - side, moves: g.moves + 1, winner: line ? side : null, line, last: cell, gone };
}

const DEPTH = { easy: 1, medium: 3, hard: 7 };
function search(g, depth, alpha, beta) {
  if (g.winner !== null) return -100 - depth; // the side that just moved has won; sooner is worse for us
  if (!depth) return (g.marks[g.turn].includes(4) ? 1 : 0) - (g.marks[1 - g.turn].includes(4) ? 1 : 0);
  let best = -Infinity;
  for (const cell of free(g)) { best = Math.max(best, -search(play(g, cell), depth - 1, -beta, -alpha)); alpha = Math.max(alpha, best); if (alpha >= beta) break; }
  return best;
}
export function choose(g, level = 'medium', rnd = Math.random) {
  const cells = free(g);
  if (level === 'easy' && rnd() < .45) return cells[Math.floor(rnd() * cells.length)];
  const depth = DEPTH[level] || DEPTH.medium, scored = cells.map(cell => ({ cell, value: -search(play(g, cell), depth - 1, -Infinity, Infinity) }));
  const top = Math.max(...scored.map(x => x.value)), best = scored.filter(x => x.value === top);
  return best[Math.floor(rnd() * best.length)].cell;
}
