/* The home page's card fan: every cover faces the player, the front one opens its game.
   It glides on by itself until someone touches it. Swipe, tap a side card, use the arrows or the arrow keys. The tiles below stay the full list. */
import { t } from './locale.mjs';

/* How far a card sits from the front, the short way round the loop. */
export const offset = (index, position, count) => {
  const d = (((index - position) % count) + count) % count;
  return d > count / 2 ? d - count : d;
};
/* Where a swipe comes to rest: a flick moves on, a slow drag settles on the nearest card. */
export const landing = (position, speed, start) => {
  const nearest = Math.round(position);
  if (Math.abs(speed) < .0015) return nearest;
  const flick = Math.max(-1.5, Math.min(1.5, speed * 60)), to = Math.round(position + flick), way = Math.sign(speed);
  return nearest === Math.round(start) && to === nearest ? nearest + way : to;
};

function build() {
  const place = document.querySelector('.tong-browse'), tiles = [...document.querySelectorAll('.game-tiles .game-tile')];
  if (!place || !tiles.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  /* Which tiles are in the fan just now: all of them, or the ones with an online room. */
  const online = () => document.body.dataset.play === 'online', members = () => tiles.map((_, i) => i).filter(i => !online() || tiles[i].dataset.online);
  let ring = members(), count = ring.length;
  const chevron = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const root = document.createElement('section');
  root.className = 'game-fan'; root.dataset.noTranslate = '';
  root.innerHTML = `<div class="game-fan-cards"></div><div class="game-fan-bar"><button type="button" class="game-fan-step" data-step="-1">${chevron('m14.5 5-7 7 7 7')}</button><a class="game-fan-play"></a><button type="button" class="game-fan-step" data-step="1">${chevron('m9.5 5 7 7-7 7')}</button></div><p class="tong-sr-only" aria-live="polite"></p>`;
  const deck = root.querySelector('.game-fan-cards'), play = root.querySelector('.game-fan-play'), live = root.querySelector('p');
  const cards = tiles.map((tile, index) => {
    const card = document.createElement('a'), source = tile.querySelector('img');
    card.className = 'game-fan-card'; card.draggable = false; card.dataset.index = index; card.tabIndex = -1; card.setAttribute('aria-hidden', 'true');
    card.innerHTML = '<img alt="" width="600" height="400" decoding="async" draggable="false"><span><b></b><small></small></span><i></i>';
    const image = card.querySelector('img'); image.sizes = '270px'; image.srcset = source.getAttribute('srcset') || ''; image.src = source.getAttribute('src');
    deck.append(card); return card;
  });
  const shades = cards.map(card => card.querySelector('i')), glow = document.createElement('div'); glow.className = 'game-fan-glow'; deck.append(glow);
  // Unpack every cover early, so none has to be decoded in the middle of a slide.
  setTimeout(() => cards.forEach(card => card.querySelector('img').decode?.().catch(() => {})), 600);
  place.before(root);

  let position = 0, target = 0, front = -1, speed = 0, frame = 0, last = 0, drag = null, moved = false, glide = null;
  const wrap = n => ((n % count) + count) % count;
  function draw() {
    cards.forEach((card, index) => {
      const spot = ring.indexOf(index); if (spot < 0) { card.style.visibility = 'hidden'; return; }
      const d = offset(spot, position, count), a = Math.abs(d), side = Math.sign(d);
      card.style.visibility = a > 3.7 ? 'hidden' : 'visible';
      if (a > 3.7) return;
      const near = Math.min(a, 1), far = Math.max(a - 1, 0);
      const at = `translate3d(${(side * (near * 58 + far * 24)).toFixed(4)}%,${(far - near).toFixed(4)}%,0) rotate(${(side * (near * 5 + far * 4)).toFixed(4)}deg) scale(${(1 - near * .16 - far * .1).toFixed(5)})`;
      card.style.transform = at;
      // The glow belongs to the front card: it fades as that card leaves and comes up under the next one.
      if (a <= .5) { glow.style.transform = at; glow.style.opacity = Math.max(0, 1 - a * 2.4).toFixed(3); }
      card.style.zIndex = String(100 - Math.round(a * 10));
      shades[index].style.opacity = (near * .1 + far * .12).toFixed(3);
      card.style.opacity = a > 2 ? String(Math.max(0, (2.7 - a) / .7)) : '1';
    });
    const now = wrap(Math.round(position));
    if (now !== front) { front = now; paint(); if (drag) navigator.vibrate?.(5); }
  }
  const colours = [];
  function paint() {
    const tile = tiles[ring[front]], off = tile.classList.contains('is-off');
    cards.forEach((card, index) => card.classList.toggle('is-front', index === ring[front]));
    play.href = tile.href; play.textContent = online() ? t('অনলাইনে খেলুন', 'Play online') : t('খেলুন', 'Play'); play.setAttribute('aria-disabled', String(off));
    play.setAttribute('aria-label', `${tile.querySelector('h2').textContent}: ${play.textContent}`);
    root.style.setProperty('--card-color', colours[ring[front]] ||= getComputedStyle(tile).getPropertyValue('--card-color') || '#b8532a');
  }
  function label() {
    cards.forEach((card, index) => {
      const tile = tiles[index]; card.href = tile.href;
      card.querySelector('b').textContent = tile.querySelector('h2').textContent;
      card.querySelector('small').textContent = tile.querySelector('.tile-players')?.textContent.trim() || '';
      card.classList.toggle('is-online', online());
    });
    root.setAttribute('aria-label', t('খেলা বেছে নিন', 'Choose a game'));
    root.querySelector('[data-step="-1"]').setAttribute('aria-label', t('আগের খেলা', 'Previous game'));
    root.querySelector('[data-step="1"]').setAttribute('aria-label', t('পরের খেলা', 'Next game'));
    paint();
  }
  /* From rest a card eases away and eases in. After a swipe, or when interrupted, a critically damped spring carries the speed on, the way iOS does.
     A late frame only pauses the slide; it never makes a card jump. */
  function tick(time) {
    frame = 0;
    let dt = last ? Math.min((time - last) / 1000, .034) : 1 / 60; last = time;
    if (glide) {
      const p = Math.min(1, (glide.t += dt) / glide.time), e = p * p * p * (p * (p * 6 - 15) + 10), before = position;
      position = glide.from + (target - glide.from) * e; speed = (position - before) / dt;
      if (p === 1) { glide = null; position = target = wrap(target); speed = 0; draw(); return; }
      draw(); frame = requestAnimationFrame(tick); return;
    }
    for (; dt > 0; dt -= .008) { const h = Math.min(dt, .008); speed += ((target - position) * 210 - speed * 29) * h; position += speed * h; }
    if (Math.abs(target - position) < .0005 && Math.abs(speed) < .005) { position = target = wrap(target); speed = 0; draw(); return; }
    draw(); frame = requestAnimationFrame(tick);
  }
  function go(to, alone = false) {
    const resting = !frame && Math.abs(speed) < .01; target = to; glide = resting && Math.abs(to - position) > .01 ? { from: position, t: 0, time: alone ? .85 : .6 } : null; if (!alone) live.textContent = tiles[ring[wrap(to)]].querySelector('h2').textContent;
    if (still.matches) { position = target = wrap(to); draw(); } else if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
  }

  /* By itself: on to the next card every few seconds, never under a finger, a pointer or the keyboard, nor out of sight. */
  let timer = 0, seen = false;
  const REST = 1900, AFTER_TOUCH = 4000;
  const busy = () => drag || document.hidden || !seen || still.matches || root.matches(':focus-within') && root.querySelector(':focus-visible') || matchMedia('(hover: hover)').matches && root.matches(':hover') || document.querySelector('.home-scrim:not([hidden]),.scrim:not([hidden])');
  const wait = (time = REST) => { clearTimeout(timer); timer = still.matches ? 0 : setTimeout(() => { if (!busy()) go(Math.round(target) + 1, true); wait(); }, time); };
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wait(); else clearTimeout(timer); }, { threshold: .5 }).observe(deck);
  still.addEventListener('change', () => wait());
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'click']) root.addEventListener(type, () => wait(AFTER_TOUCH));

  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; moved = false;
    if (!e.target.closest('.game-fan-cards')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: position, start: position, lastX: e.clientX, time: e.timeStamp, v: 0, unit: cards[0].offsetWidth * .6 };
  });
  root.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      moved = true; root.setPointerCapture(e.pointerId); cancelAnimationFrame(frame); frame = 0; speed = 0; glide = null; drag.x = e.clientX; drag.from = position;
    }
    const gap = Math.max(e.timeStamp - drag.time, 1); drag.v = drag.v * .5 - (e.clientX - drag.lastX) / gap / drag.unit * .5; drag.lastX = e.clientX; drag.time = e.timeStamp;
    position = target = drag.from - (e.clientX - drag.x) / drag.unit;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const v = e.timeStamp - drag.time > 90 ? 0 : drag.v, start = drag.start; drag = null;
    if (moved) { cancelAnimationFrame(frame); frame = 0; last = 0; speed = Math.max(-8, Math.min(8, v * 1000)); const to = landing(position, v, start), room = Math.abs(to - position) * 14; speed = Math.sign(speed) === Math.sign(to - position) ? Math.sign(speed) * Math.min(Math.abs(speed), room) : 0; go(to); } // never slides past the card and back
  };
  root.addEventListener('pointerup', release); root.addEventListener('pointercancel', release);
  root.addEventListener('click', e => {
    if (moved) { e.preventDefault(); moved = false; return; }
    const step = e.target.closest('[data-step]'), card = e.target.closest('.game-fan-card');
    if (step) return go(Math.round(target) + Number(step.dataset.step));
    const index = card ? Number(card.dataset.index) : ring[front];
    if (card && index !== ring[front]) { e.preventDefault(); go(Math.round(position + offset(ring.indexOf(index), position, count))); }
    else if (tiles[index].classList.contains('is-off')) e.preventDefault();
  });
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(target) + (e.key === 'ArrowRight' ? 1 : -1)); } });

  let queued = 0; const relabel = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; label(); }); };
  new MutationObserver(relabel).observe(document.querySelector('.game-tiles'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["href", "class"] });
  addEventListener('app-language-change', relabel);
  // Switching between offline and online changes who is in the fan; the front card stays if it can.
  addEventListener('app-play-change', () => {
    const kept = ring[front]; cancelAnimationFrame(frame); frame = 0; speed = 0; glide = null; drag = null;
    ring = members(); count = ring.length; position = target = Math.max(0, ring.indexOf(kept)); front = -1; draw(); label(); wait(AFTER_TOUCH);
  });
  addEventListener('app-light-change', () => { colours.length = 0; relabel(); });
  draw(); label();
}
if (typeof document !== 'undefined') build();
