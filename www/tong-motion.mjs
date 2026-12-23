import './glass.mjs';

// An independent visual layer. Never reads or writes a game's saved state.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const animations = new Set();
document.body.classList.add('tong-motion-ready');

function animate(element, frames, options) {
  if (reduced.matches || document.hidden || !element?.isConnected || !element.animate) return;
  const animation = element.animate(frames, options);
  animations.add(animation);
  const clean = () => animations.delete(animation);
  animation.addEventListener('finish', clean, { once:true });
  animation.addEventListener('cancel', clean, { once:true });
  return animation;
}

// Effects are limited to surrounding UI; private faces and board surfaces are excluded.
const entranceSelector = '.page-head,.ludo-head,.cr-head,.dt-head,.tg-head,.rs-head,.fib-head,.pen-head,.cg-hero,.lamp-head,.kd-hero,.hero,.du-cover,.dh-hero,.table-hero,.ludo-panel,.cr-panel,.dt-panel,.tg-panel,.lamp-panel,.panel,.ol-card,.dh-card,.du-panel,.pk-panel,.dialog,.room-dialog,.rank-sheet,.score-sheet';
const unsafe = '.tap-card,.tap-face,.private-role,.private-clue,.reveal-screen,.board,.board-wrap,.cr-board-wrap,.tg-ground,.dt-paper,.bench-wrap,.po-zone,.bag-board-wrap,.rs-hand,.poker-felt';
const seen = new WeakSet(), celebrated = new WeakSet();
let scanFrame = 0, lastConfetti = 0, lastScreen = '';
function scan() {
  scanFrame = 0;
  const screen = document.querySelector('#screen,.content');
  const signature = `${screen?.className || ''}|${screen?.querySelector('h1')?.textContent || ''}`;
  const entering = signature !== lastScreen;
  lastScreen = signature;
  let order = 0;
  document.querySelectorAll(entranceSelector).forEach(element => {
    if (seen.has(element)) return;
    seen.add(element);
    if (element.closest(unsafe) || !element.getClientRects().length) return;
    if (!entering && !element.matches('.dialog,.room-dialog,.rank-sheet,.score-sheet')) return;
    animate(element, [ { opacity:0, translate:'0 12px' }, { opacity:1, translate:'0 0' } ], {
      duration:340, delay:Math.min(order++ * 35, 140), easing:'cubic-bezier(.18,.85,.28,1)', fill:'backwards'
    });
  });
  const victory = document.querySelector('.result-portrait.win,.du-over,.ludo-over,.cr-over,.tg-over,.dt-over,.rs-over,.dh-result,.fib-verdict.right');
  if (victory && !celebrated.has(victory) && victory.getClientRects().length) {
    celebrated.add(victory);
    if (performance.now() - lastConfetti > 4500) { celebrate(); lastConfetti = performance.now(); }
  }
}
function scheduleScan() {
  if (!scanFrame) scanFrame = requestAnimationFrame(scan);
}
// Only new screen/overlay elements trigger a scan. Style updates never do.
new MutationObserver(records => {
  if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 && !node.closest?.('.tong-confetti')))) scheduleScan();
}).observe(document.body, { childList:true, subtree:true });
scheduleScan();

document.addEventListener('pointerdown', event => {
  if (reduced.matches || document.hidden || !(event.target instanceof Element)) return;
  const button = event.target.closest('.btn,.tong-tea-button,.tong-filter,.play-switch button');
  if (!button || button.matches(':disabled,[aria-disabled=true]') || button.closest(unsafe)) return;
  const rect = button.getBoundingClientRect();
  button.style.setProperty('--ink-x', `${event.clientX - rect.left}px`);
  button.style.setProperty('--ink-y', `${event.clientY - rect.top}px`);
  button.classList.remove('tong-motion-hit');
  void button.offsetWidth;
  button.classList.add('tong-motion-hit');
  button.addEventListener('animationend', () => button.classList.remove('tong-motion-hit'), { once:true });
}, { passive:true });

function celebrate() {
  if (reduced.matches || document.hidden) return;
  const confetti = document.createElement('div');
  confetti.className = 'tong-confetti';
  confetti.setAttribute('aria-hidden', 'true');
  const colors = ['#e9b647','#e87956','#4ba88a','#6d6ac5','#cf5574'];
  for (let i = 0; i < 22; i++) {
    const piece = document.createElement('i');
    piece.style.cssText = `--conf-x:${8 + (i * 37 % 84)}%;--conf-color:${colors[i % colors.length]};--conf-delay:${i % 6 * 35}ms;--conf-drift:${i % 2 ? 35 : -35}px;--conf-turn:${i % 2 ? 340 : -290}deg`;
    confetti.append(piece);
  }
  document.body.append(confetti);
  setTimeout(() => confetti.remove(), 2300);
}


function sleepMotion() {
  document.body.classList.toggle('tong-motion-sleep', document.hidden);
  if (document.hidden || reduced.matches) {
    animations.forEach(animation => animation.cancel());
    document.querySelectorAll('.tong-confetti').forEach(element => element.remove());
  }
}
document.addEventListener('visibilitychange', sleepMotion);
reduced.addEventListener('change', sleepMotion);
sleepMotion();
