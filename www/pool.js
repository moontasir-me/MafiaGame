import { W, H, R, POWER, STEP, POCKETS, HEAD, newGame, cue, kindOf, left, onBlack, mayHit, place, clearSpot, step, newLog, resting, settle, plan, strike, trace, tip } from './pool-physics.mjs';
import { duel, wait } from './duel.mjs';
import { $, bn, toast } from './lamp.mjs';
import { sound } from './sound.mjs';
import { t } from './locale.mjs';

/* এইট বল পুল. Point at the table to aim, pull the cue down on the right and let go to shoot.
   Phones see the table upright, wide screens see it lying down; the game itself never knows. */
const COLOUR = { 1: '#f2b91d', 2: '#2456b8', 3: '#d5352c', 4: '#6b3fa0', 5: '#ee7b22', 6: '#1c8a55', 7: '#8b2331', 8: '#1b1b1d' };
const paint = id => COLOUR[id > 8 ? id - 8 : id], RAIL = 38;
let angle = 0, pull = 0, log = null, raf = 0, ctx = null, k = 1, upright = true, moving = null, stick = 0, sinking = [], spin = { side: 0, top: 0 }, aimed = false;
/* How far the aiming line runs on: after a cushion, for the ball that is hit, and for the white ball afterwards. */
const AFTER_RAIL = 130, BALL_LINE = 95, WHITE_LINE = 50;
const cut = (points, most) => { const out = points.slice(0, 1); for (let i = 1, gone = 0; i < points.length; i++) { const [x, y] = out[out.length - 1], [nx, ny] = points[i], far = Math.hypot(nx - x, ny - y); if (gone + far >= most) { const f = (most - gone) / far; out.push([x + (nx - x) * f, y + (ny - y) * f]); return out; } gone += far; out.push(points[i]); } return out; };

const dot = (id, out) => `<i class="po-ball ${kindOf(id)}${out ? ' is-out' : ''}" style="--c:${paint(id)}"></i>`;
const mark = side => `<i class="po-ball ${side ? 'stripe' : 'solid'}" style="--c:${side ? '#2456b8' : '#d5352c'}"></i>`;
function seat(side, g) {
  if (!g.group[side]) return `<span class="po-rack"><small>${t('যেকোনো বল', 'Any ball')}</small></span>`;
  const ids = g.group[side] === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
  return `<span class="po-rack">${ids.map(id => dot(id, g.balls.find(b => b.id === id).in)).join('')}${onBlack(g, side) ? dot(8) : ''}</span>`;
}
const table = g => `<div class="po-zone"><div class="po-frame"><canvas id="pool" tabindex="0" aria-label="${t('পুল টেবিল। তীর চেপে নিশানা, স্পেস চেপে শট।', 'Pool table. Arrow keys aim, space shoots.')}"></canvas>${g.hand && d.canAct() ? `<p class="po-hint">${t('সাদা বল টেনে বসান', 'Drag the white ball anywhere')}</p>` : ''}</div>${g.winner === null ? `<div class="po-side"><div class="po-power ${d.canAct() ? '' : 'is-off'}" id="power" role="slider" tabindex="0" aria-label="${t('জোর: টেনে ছাড়ুন', 'Power: pull and release')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="po-fill"></i><i class="po-cue"></i></div><button type="button" class="po-tip ${d.canAct() ? '' : 'is-off'}" id="tip" aria-expanded="false" aria-label="${t('সাদা বলের কোথায় মারবেন', 'Where to hit the white ball')}"><i class="po-white"><i class="po-dot"></i></i></button></div>` : ''}</div>`;

/* ---------- Drawing ---------- */
const toScreen = (x, y) => upright ? [(y + RAIL) * k, (W - x + RAIL) * k] : [(x + RAIL) * k, (y + RAIL) * k];
function size() {
  const c = $('#pool'); if (!c) return; const zone = c.closest('.po-zone'), box = zone.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1);
  const wide = box.width - ($('#power') ? 60 : 0), tall = Math.max(260, box.height); upright = wide < tall * 1.15;
  const [tw, th] = upright ? [H + 2 * RAIL, W + 2 * RAIL] : [W + 2 * RAIL, H + 2 * RAIL], unit = Math.min(wide / tw, tall / th);
  c.style.width = Math.floor(tw * unit) + 'px'; c.style.height = Math.floor(th * unit) + 'px'; c.width = Math.round(tw * unit * dpr); c.height = Math.round(th * unit * dpr); k = c.width / tw; ctx = c.getContext('2d');
  const p = $('#power'); if (p) p.parentElement.style.height = c.style.height; draw();
}
function drawBall(b, scale = 1, alpha = 1) {
  const g = ctx, [x, y] = toScreen(b.x, b.y), r = R * k * scale, stripe = b.id > 8; g.save(); g.globalAlpha = alpha;
  g.fillStyle = '#0005'; g.beginPath(); g.ellipse(x + r * .22, y + r * .32, r * 1.02, r * .96, 0, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.save(); g.clip(); g.fillStyle = b.id === 0 || stripe ? '#fffdf4' : paint(b.id); g.fillRect(x - r, y - r, 2 * r, 2 * r); if (stripe) { g.fillStyle = paint(b.id); g.fillRect(x - r, y - r * .58, 2 * r, r * 1.16); }
  const shine = g.createRadialGradient(x - r * .4, y - r * .45, 0, x, y, r * 1.1); shine.addColorStop(0, '#fff9'); shine.addColorStop(.35, '#fff0'); shine.addColorStop(1, '#0005'); g.fillStyle = shine; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
  if (b.id) { g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.fill(); if (r > 8) { g.fillStyle = '#17171a'; g.font = `700 ${r * .68}px 'Mama Text',Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.id, x, y + r * .04); } }
  g.restore();
}
function draw() {
  const g = ctx; if (!g || !d.g) return; const c = g.canvas, rail = RAIL * k, inner = [rail, rail, c.width - 2 * rail, c.height - 2 * rail];
  g.clearRect(0, 0, c.width, c.height); const wood = g.createLinearGradient(0, 0, c.width, c.height); wood.addColorStop(0, '#7a4521'); wood.addColorStop(.5, '#5a2f14'); wood.addColorStop(1, '#74411f');
  g.fillStyle = wood; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 24 * k); g.fill(); g.fillStyle = '#0f5a45'; g.fillRect(rail * .62, rail * .62, c.width - rail * 1.24, c.height - rail * 1.24);
  const cloth = g.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, Math.max(c.width, c.height) * .62); cloth.addColorStop(0, '#2a9873'); cloth.addColorStop(1, '#19735a'); g.fillStyle = cloth; g.fillRect(...inner);
  g.strokeStyle = '#ffffff2e'; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(...toScreen(HEAD, 0)); g.lineTo(...toScreen(HEAD, H)); g.stroke(); g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(...toScreen(730, H / 2), 3 * k, 0, 7); g.fill();
  g.fillStyle = '#e8c98a'; for (const f of [1, 2, 3, 5, 6, 7]) for (const y of [-RAIL * .7, H + RAIL * .7]) { g.beginPath(); g.arc(...toScreen(W * f / 8, y), 2.6 * k, 0, 7); g.fill(); } for (const f of [1, 2, 3]) for (const x of [-RAIL * .7, W + RAIL * .7]) { g.beginPath(); g.arc(...toScreen(x, H * f / 4), 2.6 * k, 0, 7); g.fill(); }
  for (const [x, y, r] of POCKETS) { g.beginPath(); g.arc(...toScreen(x, y), (r - 3) * k, 0, 7); g.fillStyle = '#0c0a09'; g.fill(); g.lineWidth = 3 * k; g.strokeStyle = '#3b2010'; g.stroke(); }
  for (const f of sinking) drawBall(f, f.life, f.life);
  const game = d.g, white = cue(game), aiming = !log && game.winner === null && (d.canAct() || stick);
  if (aiming && !white.in) {
    const ux = Math.cos(angle), uy = Math.sin(angle), force = .62 * POWER, path = trace(game, ux * force, uy * force, d.canAct() ? spin : null), good = path.target === null || mayHit(game, path.target);
    if (d.canAct() && game.group[game.turn]) for (const b of game.balls) if (b.id && !b.in && mayHit(game, b.id)) { g.strokeStyle = '#ffe9a8b0'; g.lineWidth = 1.8 * k; g.beginPath(); g.arc(...toScreen(b.x, b.y), (R + 3.4) * k, 0, 7); g.stroke(); }
    const line = (points, colour, width, dash) => { if (points.length < 2) return; g.strokeStyle = colour; g.lineWidth = width * k; g.setLineDash(dash.map(n => n * k)); g.lineJoin = g.lineCap = 'round'; g.beginPath(); points.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...toScreen(...q))); g.stroke(); g.setLineDash([]); };
    // The same line however hard the pull, so it never shifts while the cue is drawn back.
    let rail = 0, bend = -1; path.cue.forEach(([x, y], i) => { if (i) { if (bend < 0) rail += Math.hypot(x - path.cue[i - 1][0], y - path.cue[i - 1][1]); if (bend < 0 && (x < R + 4 || x > W - R - 4 || y < R + 4 || y > H - R - 4)) bend = i; } });
    const reach = bend < 0 ? Infinity : rail + AFTER_RAIL, shown = cut(path.cue, reach), end = shown[shown.length - 1];
    line(shown, '#fffe', 2, [7, 6]);
    if (path.spot && Math.hypot(end[0] - path.spot[0], end[1] - path.spot[1]) < 1) {
      const [hx, hy] = toScreen(...path.spot), tint = good ? '#fff' : '#ff8b7d';
      if (good) { line(cut(path.on, WHITE_LINE), '#9fe0ff', 2, [2, 6]); line(cut(path.ball, BALL_LINE), path.pot ? '#ffd34d' : '#fff', 2.8, []); }
      g.strokeStyle = tint; g.lineWidth = 2 * k; g.beginPath(); g.arc(hx, hy, R * k, 0, 7); g.stroke();
      if (!good) { g.beginPath(); g.moveTo(hx - 5 * k, hy - 5 * k); g.lineTo(hx + 5 * k, hy + 5 * k); g.moveTo(hx + 5 * k, hy - 5 * k); g.lineTo(hx - 5 * k, hy + 5 * k); g.stroke(); }
    }
    const gap = R + 5 + (stick || pull) * 95, p = (s, w) => toScreen(white.x - ux * s - uy * w, white.y - uy * s + ux * w), shape = (a, b, wa, wb, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(...p(a, wa)); g.lineTo(...p(b, wb)); g.lineTo(...p(b, -wb)); g.lineTo(...p(a, -wa)); g.fill(); };
    shape(gap, gap + 6, 2.6, 2.8, '#6fb7d6'); shape(gap + 6, gap + 14, 2.8, 3, '#fff5df'); shape(gap + 14, gap + 210, 3, 5, '#e0ad62'); shape(gap + 210, gap + 330, 5, 6.4, '#5a2f14');
  }
  for (const b of game.balls) if (!b.in) drawBall(b);
  if (game.hand && d.canAct()) { const [x, y] = toScreen(white.x, white.y); g.strokeStyle = moving && !clearSpot(game, white.x, white.y) ? '#ff8b7d' : '#fff'; g.lineWidth = 2.4 * k; g.setLineDash([5 * k, 4 * k]); g.beginPath(); g.arc(x, y, R * 1.9 * k, 0, 7); g.stroke(); g.setLineDash([]); }
}

/* ---------- Shooting ---------- */
const strength = p => p * p * .75 + p * .25;
function run(vx, vy, done, twist = null) {
  closeTip();
  const g = d.g, c = cue(g); d.busy = true; log = newLog(); strike(c, vx, vy, twist); sound('vote'); $('#tip')?.classList.add('is-off'); $('#power')?.classList.add('is-off'); $('.po-hint')?.remove();
  let last = performance.now(), spare = 0, loud = 0;
  const frame = now => {
    spare += Math.min(.6, (now - last) / 1000); last = now; const fell = log.fell.length; log.hits = 0;
    while (spare >= STEP && !resting(g.balls)) { step(g.balls, log); spare -= STEP; }
    for (const id of log.fell.slice(fell)) { const b = g.balls.find(q => q.id === id); sinking.push({ id, x: b.x, y: b.y, life: 1 }); sound(id ? 'coin' : 'wrong'); }
    if (log.hits > 160 && now - loud > 70) { loud = now; sound('vote'); }
    sinking.forEach(f => { f.life -= .07; }); sinking = sinking.filter(f => f.life > .05); draw();
    if (!resting(g.balls)) { raf = requestAnimationFrame(frame); return; }
    const result = log; log = null; sinking = []; d.busy = false; done(result);
  };
  raf = requestAnimationFrame(frame);
}
function news(g) {
  const l = g.last; if (!l || g.winner !== null) return;
  if (l.foul) toast(l.scratch ? t('সাদা বল পকেটে — ফাউল', 'White ball potted — foul') : t('ফাউল — ভুল বল', 'Foul — wrong ball'));
  else if (l.claimed) toast(`${d.name(l.side)}: ${l.claimed === 'solid' ? t('পুরো রঙ', 'solids') : t('ডোরাকাটা', 'stripes')}`);
}
const aimAtPack = () => { aimed = false; const g = d.g, c = cue(g), near = g.balls.filter(b => !b.in && mayHit(g, b.id)).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0]; if (near) angle = Math.atan2(near.y - c.y, near.x - c.x); };
function ended(shot) {
  const g = d.g; settle(g, log2); news(g); d.finish(); d.save(); aimAtPack();
  if (d.online && shot) share(shot); d.render(); d.cpu();
}
let log2 = null;
function shoot(power) {
  if (!d.canAct() || power < .04) return; const g = d.g, c = cue(g); if (!clearSpot(g, c.x, c.y)) return toast(t('সাদা বল ফাঁকা জায়গায় বসান', 'Put the white ball in a clear spot'));
  const shot = { x: c.x, y: c.y, vx: Math.cos(angle) * power * POWER, vy: Math.sin(angle) * power * POWER, spin: { ...spin } };
  spin = { side: 0, top: 0 }; run(shot.vx, shot.vy, result => { log2 = result; ended(shot); }, shot.spin);
}
let seq, dealing = false;
async function share(shot) { d.busy = true; try { const v = await d.post({ op: 'sync', seq, data: { g: d.g }, shot }); seq = v.match.seq; } catch (e) { d.failed(e); seq = undefined; } finally { d.busy = false; d.render(); } }

/* ---------- Where the tip meets the white ball ---------- */
const showTip = () => document.querySelectorAll('.po-dot').forEach(i => { i.style.left = 50 + spin.side * 36 + '%'; i.style.top = 50 - spin.top * 36 + '%'; });
function closeTip() { const box = $('.po-face'); if (!box) return; box.remove(); $('#tip')?.setAttribute('aria-expanded', 'false'); }
function openTip() {
  if ($('.po-face')) return closeTip(); if (!d.canAct()) return;
  const box = document.createElement('div'); box.className = 'po-face';
  box.innerHTML = `<div class="po-white po-pad" role="application" tabindex="0" aria-label="${t('বিন্দু টেনে সরান; মাঝখানে নিতে দুবার চাপুন', 'Drag the dot; double tap to centre it')}"><i class="po-cross"></i><i class="po-dot"></i></div><div class="po-face-row"><button type="button" data-tip="reset">${t('মাঝখানে', 'Centre')}</button><button type="button" data-tip="done">${t('হয়েছে', 'Done')}</button></div>`;
  $('.po-frame').append(box); $('#tip').setAttribute('aria-expanded', 'true'); showTip();
  const pad = box.firstElementChild, set = (side, top) => { spin = tip(side, top); if (Math.hypot(spin.side, spin.top) < .07) spin = { side: 0, top: 0 }; showTip(); draw(); };
  const at = e => { const b = pad.getBoundingClientRect(), r = b.width * .36; set((e.clientX - b.left - b.width / 2) / r, -(e.clientY - b.top - b.height / 2) / r); };
  let on = false; pad.onpointerdown = e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { } on = true; pad.focus({ preventScroll: true }); at(e); }; pad.onpointermove = e => { if (on) at(e); }; pad.onpointerup = pad.onpointercancel = () => { on = false; }; pad.ondblclick = () => set(0, 0);
  pad.onkeydown = e => { const [x, y] = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key] || []; if (x !== undefined) { e.preventDefault(); set(spin.side + x, spin.top + y); } else if (e.key === 'Escape' || e.key === 'Enter') { closeTip(); $('#tip')?.focus(); } };
  box.querySelector('[data-tip=reset]').onclick = () => set(0, 0); box.querySelector('[data-tip=done]').onclick = closeTip;
}

/* ---------- Fingers, mouse and keys ---------- */
function bind() {
  const c = $('#pool'), p = $('#power'); size(); showTip(); if ($('#tip')) $('#tip').onclick = openTip;
  const world = e => { const b = c.getBoundingClientRect(), f = c.width / b.width, sx = (e.clientX - b.left) * f / k - RAIL, sy = (e.clientY - b.top) * f / k - RAIL; return upright ? [W - sy, sx] : [sx, sy]; };
  const aim = e => { const [x, y] = world(e), w = cue(d.g); if (Math.hypot(x - w.x, y - w.y) > R) { angle = Math.atan2(y - w.y, x - w.x); aimed = true; draw(); } };
  /* A tap points the cue there; on a ball, at its middle. A drag turns it steadily from where it was, more finely than the finger moves,
     and equally near and far from the white ball. Nothing else moves the cue: not a mouse passing over, nor the finger lifting off. */
  const LEVER = 260, GAIN = .6; let held = false, grab = null;
  const tapAt = e => { const [x, y] = world(e), w = cue(d.g), ball = d.g.balls.filter(b => b.id && !b.in).map(b => [Math.hypot(b.x - x, b.y - y), b]).sort((p, q) => p[0] - q[0])[0]; if (ball && ball[0] < R * 2.2) { angle = Math.atan2(ball[1].y - w.y, ball[1].x - w.x); aimed = true; draw(); } else aim(e); };
  const turnBy = e => {
    const [x, y] = world(e), w = cue(d.g), rx = x - w.x, ry = y - w.y, far = Math.hypot(rx, ry) || 1;
    angle += (rx * (y - grab.y) - ry * (x - grab.x)) / far / Math.max(far, LEVER) * GAIN; aimed = true;
    grab.x = x; grab.y = y; grab.trail.push([e.timeStamp, angle, e.clientX, e.clientY]); if (grab.trail.length > 24) grab.trail.shift(); draw();
  };
  // A lifting finger rolls a little: go back to where the aim rested just before.
  const steady = e => { const rest = grab.trail.filter(q => e.timeStamp - q[0] > 70).pop(); if (rest && Math.hypot(e.clientX - rest[2], e.clientY - rest[3]) < 7) { angle = rest[1]; draw(); } };
  c.onpointerdown = e => {
    if (!d.canAct() || held !== false) return; closeTip(); e.preventDefault(); c.focus({ preventScroll: true }); try { c.setPointerCapture(e.pointerId); } catch { } held = e.pointerId; const [x, y] = world(e), w = cue(d.g);
    if (d.g.hand && Math.hypot(x - w.x, y - w.y) < R * 3.4) moving = { x: w.x, y: w.y, dx: w.x - x, dy: w.y - y, x0: e.clientX, y0: e.clientY, far: false }; else if (e.pointerType === 'mouse') aim(e); else grab = { x, y, x0: e.clientX, y0: e.clientY, far: false, trail: [] };
  };
  c.onpointermove = e => {
    if (!d.canAct() || held !== e.pointerId) return;
    const first = moving || grab;
    if (first && !first.far) { if (Math.hypot(e.clientX - first.x0, e.clientY - first.y0) < 10) return; first.far = true; if (grab) { [grab.x, grab.y] = world(e); return; } }
    if (moving) { const [x, y] = world(e), w = cue(d.g); w.x = Math.max(R, Math.min(W - R, x + moving.dx)); w.y = Math.max(R, Math.min(H - R, y + moving.dy)); return draw(); }
    if (grab) return turnBy(e);
    aim(e);
  };
  c.onpointerup = c.onpointercancel = e => {
    if (held !== e.pointerId) return; held = false;
    if (grab) { if (d.canAct()) { if (grab.far) steady(e); else if (e.type === 'pointerup') tapAt(e); } grab = null; return; }
    if (!moving) return; const w = cue(d.g), { x, y } = w, was = moving; moving = null; if (!was.far) return draw();
    if (!place(d.g, x, y)) Object.assign(w, { x: was.x, y: was.y }); if (!aimed) aimAtPack(); d.save(); draw();
  };
  c.onkeydown = e => { const turn = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -.2, ArrowDown: .2 }[e.key]; if (turn) { e.preventDefault(); angle += turn * .03; aimed = true; draw(); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); shoot(.6); } };
  if (!p) return; let from = null;
  const set = v => { pull = Math.max(0, Math.min(1, v)); p.style.setProperty('--pull', pull); p.setAttribute('aria-valuenow', Math.round(pull * 100)); draw(); };
  p.onpointerdown = e => { if (!d.canAct()) return; e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch { } from = e.clientY; };
  p.onpointermove = e => { if (from !== null) set((e.clientY - from) / (p.clientHeight * .62)); };
  p.onpointerup = () => { if (from === null) return; from = null; const power = pull; set(0); shoot(strength(power)); };
  p.onpointercancel = () => { from = null; set(0); };
  p.onkeydown = e => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); set(pull + (e.key === 'ArrowDown' ? .05 : -.05)); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const power = pull; set(0); shoot(power); } };
}
addEventListener('resize', () => requestAnimationFrame(size));

const d = duel({
  slug: 'pool', title: ['এইট বল পুল', '8 Ball Pool'], icon: 'pool', mark, seat, table, bind,
  rules: [['চেপে নিশানা করুন, টেনে একটু একটু ঘোরান।', 'Tap to aim, then drag to turn the cue little by little.'], ['সাদা বলের বোতাম চেপে ঠিক করুন কোথায় মারবেন: উপরে মারলে বল এগোয়, নিচে মারলে ফেরে, পাশে মারলে কুশনে ঘুরে যায়।', 'Press the white-ball button to choose where to hit it: high rolls on, low comes back, the sides turn it off the cushion.'], ['কুশনে লেগে বল কোন দিকে ফিরবে, রেখা সেটাও দেখায়। হলুদ রেখা মানে বল পকেটে যাবে।', 'The aiming line also shows which way the ball comes off a cushion. A yellow line means the ball will drop.'], ['ডান দিকের লাঠি নিচে টেনে ছাড়ুন। যত টান, তত জোর।', 'Pull the cue on the right down and let go. Pull further for more power.'], ['প্রথম যে ধরনের বল ফেলবেন, পুরো রঙ বা ডোরাকাটা, সেটাই আপনার।', 'The first kind you pot, solids or stripes, is yours.'], ['নিজের বল পড়লে আবার শট।', 'Pot one of yours and you shoot again.'], ['সাদা বল পকেটে গেলে বা আগে ভুল বলে লাগলে ফাউল: প্রতিপক্ষ সাদা বল ইচ্ছেমতো বসাবে।', 'Potting the white, or hitting a wrong ball first, is a foul: your opponent places the white anywhere.'], ['নিজের সাতটা শেষ করে কালো ৮ ফেললেই জয়। আগে ফেললে হার।', 'Clear your seven, then pot the black 8 to win. Pot it early and you lose.']],
  newGame: () => { angle = 0; return newGame(0); },
  stop() { cancelAnimationFrame(raf); log = null; pull = 0; stick = 0; moving = null; sinking = []; spin = { side: 0, top: 0 }; seq = undefined; dealing = false; },
  async cpu() {
    const g = d.g; d.busy = true; d.render(); await wait(600); if (d.g !== g || !d.busy) return;
    const p = plan(g, d.s.level), c = cue(g), goal = Math.atan2(p.vy, p.vx), power = Math.hypot(p.vx, p.vy) / POWER; Object.assign(c, { x: p.x, y: p.y, in: false });
    // Let people see where it is aiming, then watch the cue go back.
    const start = angle, delta = Math.atan2(Math.sin(goal - start), Math.cos(goal - start)); for (let i = 1; i <= 34; i++) { stick = i < 20 ? .02 : .02 + power * (i - 19) / 15; angle = start + delta * Math.min(1, i / 18); draw(); await wait(26); if (d.g !== g || !d.busy) { stick = 0; return; } }
    stick = 0; angle = goal; run(p.vx, p.vy, result => { log2 = result; ended(null); });
  },
  adopt(match) {
    if (match.seq === 0 && !match.data) {
      // The host racks the balls whenever a game starts.
      if (d.online.host && !dealing) { dealing = true; d.s.saved = false; seq = 0; d.g = newGame(0); angle = 0; share(null).finally(() => { dealing = false; }); return true; }
      if (!d.online.host && seq !== undefined) { seq = undefined; d.g = null; d.s.saved = false; } return false;
    }
    if (d.g && seq !== undefined && match.seq <= seq) return false;
    const first = seq === undefined || !d.g, shot = match.shot; seq = match.seq; const take = () => { d.g = match.data.g; if (d.g.winner === null) d.s.saved = false; aimAtPack(); news(d.g); d.finish(); };
    if (first || !shot || shot.by === d.online.me) { take(); return true; }
    // Watch the other phone's shot here, then take that phone's result.
    const c = cue(d.g); Object.assign(c, { x: shot.x, y: shot.y, in: false }); angle = Math.atan2(shot.vy, shot.vx); run(shot.vx, shot.vy, () => { take(); d.render(); }, shot.spin); return false;
  }
});
if (d.g) { d.g.balls.forEach(b => { b.vx = b.vy = 0; }); aimAtPack(); }
d.launch();
