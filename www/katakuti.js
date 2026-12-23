import { newGame, play, choose, fading, sideAt, KEEP } from './katakuti-engine.mjs';
import { duel, wait } from './duel.mjs';
import { $$, bn } from './lamp.mjs';
import { sound } from './sound.mjs';
import { t } from './locale.mjs';

/* কাটাকুটি on a school exercise book: blue ✕, red ◯. The mark about to be rubbed out is drawn faint. */
const SHAPE = ['<path pathLength="1" d="M22 23C40 41 58 60 79 78"/><path pathLength="1" d="M78 21C61 38 41 58 21 80"/>', '<path pathLength="1" d="M54 19C31 17 17 33 19 53s18 31 36 28 28-19 26-36-15-27-34-25"/>'];
const mark = (side, cls = '') => `<svg class="kk-mark side-${side} ${cls}" viewBox="0 0 100 100" aria-hidden="true">${SHAPE[side]}</svg>`;
let fresh = null; // the cell just written, so only that mark is drawn with a pen stroke

function table(g) {
  const old = fading(g), can = d.canAct(), [a, , c] = g.line || [], at = i => [i % 3 * 100 + 50, Math.floor(i / 3) * 100 + 50];
  const strike = g.line ? (() => { const [x1, y1] = at(a), [x2, y2] = at(c), k = .16; return `<svg class="kk-strike side-${g.winner}" viewBox="0 0 300 300" aria-hidden="true"><path pathLength="1" d="M${x1 - (x2 - x1) * k} ${y1 - (y2 - y1) * k}L${x2 + (x2 - x1) * k} ${y2 + (y2 - y1) * k}"/></svg>`; })() : '';
  return `<div class="kk-page"><div class="kk-grid">${Array.from({ length: 9 }, (_, i) => {
    const side = sideAt(g, i), label = `${t('ঘর', 'Square')} ${bn(i + 1)}${side === null ? '' : side ? ' ◯' : ' ✕'}${i === old ? ' · ' + t('এবার মুছবে', 'goes next') : ''}`;
    return `<button type="button" class="kk-cell" data-cell="${i}" aria-label="${label}" ${can && side === null ? '' : 'disabled'}>${side === null ? (can ? mark(g.turn, 'is-ghost') : '') : mark(side, i === old ? 'is-old' : i === fresh ? 'is-new' : '')}${i === g.gone && fresh !== null ? mark(1 - g.turn, 'is-gone') : ''}</button>`;
  }).join('')}<svg class="kk-lines" viewBox="0 0 300 300" aria-hidden="true"><path d="M101 7C99 90 102 200 100 294M200 5C202 100 198 210 201 295M6 100C100 98 210 102 294 99M5 201C90 199 200 202 295 200"/></svg>${strike}</div></div>`;
}
function moved(cell) { fresh = cell; sound('vote'); if (d.g.winner !== null) d.finish(); d.save(); d.render(); fresh = null; }
function tap(cell) {
  if (!d.canAct()) return;
  if (d.online) return d.send({ op: 'move', cell });
  const next = play(d.g, cell); if (next === d.g) return;
  d.g = next; moved(cell); d.cpu();
}
const d = duel({
  slug: 'katakuti', title: ['কাটাকুটি খেলা', 'Tic-Tac-Toe'], icon: 'katakuti', pick: true, mark,
  rules: [['পালা করে খালি ঘরে ✕ আর ◯ লিখুন।', 'Take turns writing ✕ and ◯ in an empty square.'], ['একজনের তিনটা দাগই থাকে। চার নম্বরটা লিখলে প্রথমটা মুছে যায়।', 'You keep only three marks. Writing the fourth rubs out your first.'], ['ফিকে দাগটাই এবার মুছবে।', 'The faint mark is the one that goes next.'], ['এক লাইনে তিনটা মেলালেই জয়। ড্র নেই।', 'Three in a line wins. There are no draws.']],
  newGame, table,
  seat: (side, g) => `<span class="kk-hand">${Array.from({ length: KEEP }, (_, i) => mark(side, i < g.marks[side].length ? '' : 'is-empty')).join('')}</span>`,
  bind: () => $$('[data-cell]').forEach(el => el.onclick = () => tap(Number(el.dataset.cell))),
  async cpu() {
    const g = d.g; d.busy = true; d.render(); await wait(750);
    if (d.g !== g || !d.busy) return; const cell = choose(g, d.s.level); d.busy = false; d.g = play(g, cell); moved(cell);
  },
  adopt(match) {
    const old = d.g; if (old && old.moves === match.moves && old.winner === match.winner) return false;
    if (!match.moves) d.s.saved = false; d.g = match;
    if (old && match.moves === old.moves + 1) { fresh = match.last; sound('vote'); setTimeout(() => { fresh = null; }, 60); }
    d.finish(); return true;
  }
});
d.launch();
