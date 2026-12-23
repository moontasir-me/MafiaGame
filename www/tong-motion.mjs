import { t } from './locale.mjs';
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
  if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1 && !node.closest?.('.tong-confetti,.tong-roll')))) scheduleScan();
}).observe(document.body, { childList:true, subtree:true });
scheduleScan();

document.addEventListener('pointerdown', event => {
  if (reduced.matches || document.hidden || !(event.target instanceof Element)) return;
  const button = event.target.closest('.btn,.tong-tea-button,.tong-filter,.play-switch button,.tong-roll-play');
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

// The 3D game wheel: a ring of covers you turn, and one glass preview of the game in front.
// The full list below stays the plain, accessible way in; the ring itself is decoration plus touch.
function createGameWheel() {
  const originals = [...document.querySelectorAll('.game-tiles .game-tile')];
  const place = document.querySelector('.tong-browse');
  if (!place || !originals.length || !CSS.supports('transform-style', 'preserve-3d')) return;
  const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  const root = document.createElement('section');
  root.className = 'tong-roll'; root.dataset.noTranslate = '';
  root.innerHTML = `<div class="tong-roll-viewport" aria-hidden="true"><div class="tong-roll-tilt"><div class="tong-roll-track"></div></div></div>
<div class="tong-roll-preview"><a class="tong-roll-open" draggable="false"><span class="tong-roll-art"><img alt="" width="600" height="400" draggable="false"></span><span class="tong-roll-row"><span class="tong-roll-text" aria-live="polite"><strong></strong><small></small></span><span class="tong-roll-play"></span></span></a>
<button type="button" class="tong-roll-step" data-roll="-1">${icon('m14.5 5-7 7 7 7')}</button><button type="button" class="tong-roll-step" data-roll="1">${icon('m9.5 5 7 7-7 7')}</button></div>`;
  const track = root.querySelector('.tong-roll-track'), open = root.querySelector('.tong-roll-open');
  const art = open.querySelector('img'), name = open.querySelector('strong'), players = open.querySelector('small'), play = open.querySelector('.tong-roll-play');
  const count = originals.length, step = 360 / count;
  const cards = originals.map((source, index) => {
    const card = document.createElement('span'), image = document.createElement('img');
    card.className = 'tong-roll-card'; card.style.setProperty('--roll-angle', `${index * step}deg`); card.dataset.index = index;
    image.src = source.querySelector('img').getAttribute('src'); image.alt = ''; image.decoding = 'async'; image.draggable = false;
    card.append(image); track.append(card);
    return card;
  });
  place.before(root);

  let angle = 0, target = 0, front = -1, frame = 0, last = 0, drag = null, moved = false, sharpen = 0;
  const wrap = index => ((index % count) + count) % count;
  const draw = () => { track.style.transform = `rotateY(${angle.toFixed(2)}deg)`; };

  function paint(changed) {
    const source = originals[front], off = source.classList.contains('is-off');
    if (changed) {
      const image = source.querySelector('img');
      art.removeAttribute('srcset'); art.src = image.getAttribute('src');
      clearTimeout(sharpen); sharpen = setTimeout(() => { art.sizes = '(min-width:760px) 420px, 92vw'; art.srcset = image.getAttribute('srcset') || ''; }, 350);
      root.style.setProperty('--card-color', getComputedStyle(source).getPropertyValue('--card-color') || '#176e5c');
      cards.forEach((card, index) => card.classList.toggle('is-front', index === front));
    }
    open.href = source.href; open.setAttribute('aria-disabled', String(off));
    name.textContent = source.querySelector('h2')?.textContent || '';
    players.textContent = source.querySelector('.tile-players')?.textContent.trim() || '';
    play.textContent = t('খেলুন', 'Play');
    root.setAttribute('aria-label', t('ঘুরিয়ে খেলা বেছে নিন', 'Turn the wheel to choose a game'));
    root.querySelector('[data-roll="-1"]').setAttribute('aria-label', t('আগের খেলা', 'Previous game'));
    root.querySelector('[data-roll="1"]').setAttribute('aria-label', t('পরের খেলা', 'Next game'));
  }
  function choose(index) {
    index = wrap(index); if (index === front) return;
    const first = front < 0; front = index; paint(true);
    if (!first) { animate(art, [{ opacity:.35, scale:'1.05' }, { opacity:1, scale:'1' }], { duration:260, easing:'ease-out' }); if (drag) navigator.vibrate?.(4); }
  }
  function tick(time) {
    frame = 0; if (document.hidden) return;
    const dt = last ? Math.min((time - last) / 1000, .05) : 1 / 60; last = time;
    angle += (target - angle) * (1 - Math.exp(-dt * 8));
    if (Math.abs(target - angle) < .05) angle = target;
    draw(); if (angle !== target) frame = requestAnimationFrame(tick);
  }
  function settle(index) {
    const base = -index * step; target = base + Math.round((angle - base) / 360) * 360; choose(index);
    if (reduced.matches) { angle = target; draw(); } else if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
  }
  root.querySelectorAll('[data-roll]').forEach(button => button.addEventListener('click', () => settle(wrap(front + Number(button.dataset.roll)))));

  // One gesture for the ring and the preview. Vertical moves stay with the page.
  root.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('.tong-roll-step')) return;
    moved = false; drag = { x:event.clientX, y:event.clientY, angle, id:event.pointerId, lastX:event.clientX, time:event.timeStamp, speed:0 };
  });
  root.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      moved = true; root.setPointerCapture(event.pointerId); root.classList.add('is-dragging'); cancelAnimationFrame(frame); frame = 0; drag.angle = angle; drag.x = event.clientX;
    }
    const gap = Math.max(event.timeStamp - drag.time, 1); drag.speed = drag.speed * .6 + (event.clientX - drag.lastX) / gap * .4; drag.lastX = event.clientX; drag.time = event.timeStamp;
    angle = target = drag.angle + (event.clientX - drag.x) * .32; draw(); choose(Math.round(-angle / step));
  });
  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const speed = event.timeStamp - drag.time > 90 ? 0 : drag.speed; drag = null; root.classList.remove('is-dragging');
    if (moved) settle(wrap(Math.round(-(angle + Math.max(-110, Math.min(110, speed * 45))) / step)));
  }
  root.addEventListener('pointerup', release); root.addEventListener('pointercancel', release);
  root.addEventListener('click', event => {
    if (moved) { event.preventDefault(); moved = false; return; }
    const card = event.target.closest('.tong-roll-card'); if (card) settle(Number(card.dataset.index));
    if (event.target.closest('.tong-roll-open[aria-disabled=true]')) event.preventDefault();
  });
  root.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); settle(wrap(front + (event.key === 'ArrowRight' ? 1 : -1)));
  });
  let painting = 0;
  const repaint = () => { if (!painting) painting = requestAnimationFrame(() => { painting = 0; paint(false); }); };
  new MutationObserver(repaint).observe(document.querySelector('.game-tiles'), { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['href'] });
  addEventListener('app-language-change', repaint);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && angle !== target && !frame) { last = 0; frame = requestAnimationFrame(tick); } });
  choose(0); angle = reduced.matches ? 0 : 150; settle(0); draw();
}
createGameWheel();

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
