/* এইট বল পুল: the table, the balls, the motion and the rules. No drawing here, so it can be tested and simulated.
   The cloth is W × H units with the breaking end on the left. Ball 0 is the cue ball, 1–7 solids, 8 black, 9–15 stripes. */
export const W = 1000, H = 500, R = 12.5, POWER = 2100, STEP = 1 / 240, HEAD = 250;
export const POCKETS = [[-2, -2, 29], [W / 2, -9, 25], [W + 2, -2, 29], [-2, H + 2, 29], [W / 2, H + 9, 25], [W + 2, H + 2, 29]];
const CORNER = 30, MIDDLE = 22, ROLL = 190, DRAG = .42, CUSHION = .78, HIT = .955;
/* Spin on the cue ball. (sx, sy): how much faster than the cloth its surface turns, which the cloth slowly turns into speed: follow or draw.
   w: side spin, positive when hit right of centre, which kicks the ball sideways off a cushion. */
const GRIP = 420, FADE = 2.2, SIDE_GRIP = .36, SIDE_KEEP = .55, SIDE_FADE = .5, MAX_TIP = .7;

export const kindOf = id => id === 0 ? 'cue' : id === 8 ? 'black' : id < 8 ? 'solid' : 'stripe';
const ball = (id, x, y) => ({ id, x, y, vx: 0, vy: 0, in: false });
export function rack(rnd = Math.random) {
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Black in the middle, one solid and one stripe in the back corners.
  const solids = shuffle([1, 2, 3, 4, 5, 6, 7]), stripes = shuffle([9, 10, 11, 12, 13, 14, 15]), corners = shuffle([solids.pop(), stripes.pop()]), rest = shuffle([...solids, ...stripes]);
  const order = Array.from({ length: 15 }, (_, i) => i === 4 ? 8 : i === 10 ? corners[0] : i === 14 ? corners[1] : rest.pop());
  const balls = [ball(0, HEAD, H / 2)]; let k = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) balls.push(ball(order[k++], 730 + row * R * 1.755, H / 2 + (i - row / 2) * R * 2.03));
  return balls;
}

/* Hit the cue ball: (side, top) is where the tip lands, each -1…1 of the usable face, right and up positive. */
export const tip = (side = 0, top = 0) => { const a = Number(side) || 0, b = Number(top) || 0, d = Math.max(1, Math.hypot(a, b)); return { side: a / d, top: b / d }; };
export function strike(b, vx, vy, spin) { const { side, top } = tip(spin?.side, spin?.top), v = Math.hypot(vx, vy); Object.assign(b, { vx, vy, sx: vx * top * MAX_TIP * 1.3, sy: vy * top * MAX_TIP * 1.3, w: v * side * MAX_TIP }); }
const spinning = b => !!(b.sx || b.sy);
function calm(b) { b.vx = b.vy = 0; if ('w' in b) { delete b.w; delete b.sx; delete b.sy; } }
/* A cushion with its outward direction (nx, ny): give back speed, let side spin push along the rail. */
function bounce(b, nx, ny, log) {
  if (nx) b.vx = -nx * Math.abs(b.vx) * CUSHION; else b.vy = -ny * Math.abs(b.vy) * CUSHION;
  if (b.w) { b.vx += -ny * b.w * SIDE_GRIP; b.vy += nx * b.w * SIDE_GRIP; b.w *= SIDE_KEEP; }
  if (spinning(b)) { b.sx *= .5; b.sy *= .5; }
  log.rails++; if (b.id === 0) log.white = (log.white || 0) + 1;
}

/* One fixed step. log = {first: id the cue ball touched first, fell: [ids], hits: loudest contact, rails} */
export function step(balls, log, dt = STEP) {
  const live = balls.filter(b => !b.in);
  for (const b of live) {
    if (spinning(b)) { const slip = Math.hypot(b.sx, b.sy), grip = Math.min(GRIP * dt, slip / FADE), left = Math.max(0, 1 - FADE * grip / slip); b.vx += b.sx / slip * grip; b.vy += b.sy / slip * grip; b.sx *= left; b.sy *= left; if (slip < 4) b.sx = b.sy = 0; }
    if (b.w) b.w *= 1 - SIDE_FADE * dt;
    const speed = Math.hypot(b.vx, b.vy); if (!speed) { if (!spinning(b)) calm(b); continue; }
    const next = spinning(b) ? speed : (speed - ROLL * dt) * (1 - DRAG * dt); if (next < 5 && !spinning(b)) { calm(b); continue; }
    b.vx *= next / speed; b.vy *= next / speed; b.x += b.vx * dt; b.y += b.vy * dt;
    for (const [px, py, pr] of POCKETS) if (Math.hypot(b.x - px, b.y - py) < pr) { b.in = true; calm(b); b.x = px; b.y = py; log.fell.push(b.id); break; }
    if (b.in) continue;
    // The cushions stop at the pocket mouths; past the mouth a ball can only drop.
    const mouthX = b.x < CORNER || b.x > W - CORNER || Math.abs(b.x - W / 2) < MIDDLE, mouthY = b.y < CORNER || b.y > H - CORNER;
    if (b.y < R && !mouthX) { b.y = R; bounce(b, 0, -1, log); } else if (b.y > H - R && !mouthX) { b.y = H - R; bounce(b, 0, 1, log); }
    if (b.x < R && !mouthY) { b.x = R; bounce(b, -1, 0, log); } else if (b.x > W - R && !mouthY) { b.x = W - R; bounce(b, 1, 0, log); }
    if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { b.in = true; calm(b); log.fell.push(b.id); }
  }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j]; if (a.in || b.in || (!a.vx && !a.vy && !b.vx && !b.vy)) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || !d2) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * R - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    if (log.first === null && (a.id === 0 || b.id === 0)) log.first = a.id === 0 ? b.id : a.id;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel >= 0) continue;
    const k = -(1 + HIT) * rel / 2; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; log.hits = Math.max(log.hits, -rel);
  }
}
export const newLog = () => ({ first: null, fell: [], hits: 0, rails: 0 });
export const resting = balls => balls.every(b => b.in || (!b.vx && !b.vy && !spinning(b)));
export function simulate(balls, log = newLog()) { let n = 0; while (!resting(balls) && n++ < 6000) step(balls, log); return log; }

/* ---------- Rules ---------- */
export const newGame = (turn = 0, rnd = Math.random) => ({ balls: rack(rnd), turn, group: [null, null], hand: false, shots: 0, winner: null, last: null });
export const cue = g => g.balls.find(b => b.id === 0);
export const left = (g, side) => g.group[side] ? g.balls.filter(b => !b.in && kindOf(b.id) === g.group[side]).length : 7;
export const onBlack = (g, side) => !!g.group[side] && left(g, side) === 0;
/* May this side hit ball id first? */
export const mayHit = (g, id, side = g.turn) => id > 0 && (g.group[side] ? (onBlack(g, side) ? id === 8 : kindOf(id) === g.group[side]) : id !== 8);
export const clearSpot = (g, x, y, skip = 0) => x >= R && x <= W - R && y >= R && y <= H - R && g.balls.every(b => b.in || b.id === skip || Math.hypot(b.x - x, b.y - y) >= 2 * R + .5) && POCKETS.every(([px, py, pr]) => Math.hypot(px - x, py - y) > pr + 4);
function respot(g, id, x, y) {
  const b = g.balls.find(q => q.id === id); b.in = true;
  for (let ring = 0; ring < 40; ring++) for (let k = 0; k < (ring ? 12 : 1); k++) { const a = k * Math.PI / 6, nx = x + Math.cos(a) * ring * R, ny = y + Math.sin(a) * ring * R; if (clearSpot(g, nx, ny, id)) { Object.assign(b, { x: nx, y: ny, vx: 0, vy: 0, in: false }); return; } }
}
export function place(g, x, y) { if (!g.hand || g.winner !== null || !clearSpot(g, x, y)) return false; Object.assign(cue(g), { x, y, vx: 0, vy: 0, in: false }); return true; }

/* Called when the balls stop. log is what step() collected during the shot. */
export function settle(g, log) {
  const side = g.turn, other = 1 - side, breaking = g.shots === 0, down = log.fell.filter(id => id && id !== 8), black = log.fell.includes(8), scratch = log.fell.includes(0);
  const own = down.filter(id => kindOf(id) === g.group[side]).length, cleared = !!g.group[side] && left(g, side) + own === 0;
  const legalFirst = log.first !== null && (breaking || (g.group[side] ? (cleared ? log.first === 8 : kindOf(log.first) === g.group[side]) : log.first !== 8));
  const foul = scratch || !legalFirst; let again = !foul && (g.group[side] ? own > 0 : down.length > 0), claimed = null;
  g.shots++; g.hand = false;
  if (black && breaking) { respot(g, 8, 730, H / 2); again = !foul; }
  else if (black) g.winner = cleared && !foul ? side : other;
  if (g.winner === null && !g.group[side] && !breaking && !foul && down.length) { claimed = kindOf(down[0]); g.group[side] = claimed; g.group[other] = claimed === 'solid' ? 'stripe' : 'solid'; }
  if (scratch) respot(g, 0, HEAD, H / 2);
  g.last = { side, foul, scratch, down: down.length, claimed, black };
  if (g.winner === null) { if (foul) { g.hand = true; g.turn = other; } else if (!again) g.turn = other; }
  return g;
}

/* ---------- Aiming ---------- */
/* Where the cue ball first touches something along the unit direction (ux, uy). */
export function sight(g, ux, uy) {
  const c = cue(g); let best = Infinity, target = null;
  for (const b of g.balls) { if (b.in || b.id === 0) continue; const dx = b.x - c.x, dy = b.y - c.y, along = dx * ux + dy * uy; if (along <= 0) continue; const off = dx * dx + dy * dy - along * along; if (off >= 4 * R * R) continue; const t = along - Math.sqrt(4 * R * R - off); if (t < best) { best = t; target = b; } }
  const wall = Math.min(ux > 0 ? (W - R - c.x) / ux : ux < 0 ? (R - c.x) / ux : Infinity, uy > 0 ? (H - R - c.y) / uy : uy < 0 ? (R - c.y) / uy : Infinity);
  if (wall < best) { best = wall; target = null; }
  const x = c.x + ux * Math.max(0, best), y = c.y + uy * Math.max(0, best);
  return { x, y, target, tx: target ? (target.x - x) / (2 * R) : 0, ty: target ? (target.y - y) / (2 * R) : 0 };
}
/* The shot drawn before it is played: the cue ball's path with its cushions, then a short way on for both balls. */
export function trace(g, vx, vy, spin, reach = 330, after = 150) {
  const balls = g.balls.map(b => ({ ...b, vx: 0, vy: 0 })), c = balls.find(b => b.id === 0), log = newLog(), out = { cue: [[c.x, c.y]], ball: [], on: [], target: null, spot: null };
  strike(c, vx, vy, spin); let hit = null, rails = 0, run = 0, roll = 0;
  for (let n = 0; n < 1500 && !resting(balls); n++) {
    const cx = c.x, cy = c.y, tx = hit?.x, ty = hit?.y; step(balls, log);
    if (!hit) {
      if (c.in) { out.cue.push([c.x, c.y]); return out; }
      if ((log.white || 0) > rails) { rails = log.white; out.cue.push([c.x, c.y]); if (rails > 3) return out; }
      else if (n % 6 === 0) out.cue.push([c.x, c.y]);
      if (log.first !== null) { hit = balls.find(b => b.id === log.first); out.target = hit.id; out.spot = [cx, cy]; out.cue.push([cx, cy]); out.ball.push([hit.x, hit.y]); out.on.push([cx, cy]); }
      continue;
    }
    if (run < reach) { run += Math.hypot(hit.x - tx, hit.y - ty); out.ball.push([hit.x, hit.y]); if (hit.in) { out.pot = true; run = reach; } }
    if (roll < after && !c.in) { roll += Math.hypot(c.x - cx, c.y - cy); if (n % 4 === 0 || roll >= after) out.on.push([c.x, c.y]); }
    if (run >= reach && roll >= after) break;
  }
  return out;
}
/* How big each pocket's opening looks from inside the table: aim a little in front of the mouth. */
const AIM = [[8, 8], [W / 2, 2], [W - 8, 8], [8, H - 8], [W / 2, H - 2], [W - 8, H - 8]];
const blocked = (g, x1, y1, x2, y2, skip) => { const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1; return g.balls.some(b => { if (b.in || skip.includes(b.id)) return false; const t = ((b.x - x1) * dx + (b.y - y1) * dy) / len; if (t < 0 || t > len) return false; return Math.abs((b.x - x1) * dy - (b.y - y1) * dx) / len < 2 * R * .97; }); };

export const LEVELS = { easy: { tries: 5, err: .035 }, medium: { tries: 10, err: .011 }, hard: { tries: 22, err: .0022 } };
/* The computer: line up every ball with every pocket, play the most promising shots on a copy, keep the best. */
export function plan(g0, level = 'medium', rnd = Math.random) {
  const L = LEVELS[level] || LEVELS.medium, side = g0.turn, copy = () => structuredClone(g0), shots = [];
  if (g0.shots === 0) { const c = cue(g0), a = Math.atan2(H / 2 - c.y, 730 - c.x) + (rnd() - .5) * .012; return { x: c.x, y: c.y, vx: Math.cos(a) * POWER, vy: Math.sin(a) * POWER }; }
  const targets = g0.balls.filter(b => !b.in && mayHit(g0, b.id)), look = (g, extra) => {
    const c = cue(g);
    for (const t of targets) for (const [px, py] of AIM) {
      const dx = px - t.x, dy = py - t.y, d = Math.hypot(dx, dy) || 1, gx = t.x - dx / d * 2 * R, gy = t.y - dy / d * 2 * R, ax = gx - c.x, ay = gy - c.y, len = Math.hypot(ax, ay) || 1, cut = (ax * dx + ay * dy) / (len * d);
      if (cut < .2 || gx < R || gx > W - R || gy < R || gy > H - R || blocked(g, t.x, t.y, px, py, [t.id, 0]) || blocked(g, c.x, c.y, gx, gy, [0, t.id])) continue;
      shots.push({ x: c.x, y: c.y, a: Math.atan2(ay, ax), power: Math.min(1, .2 + (len + d / cut) / 1900), rate: cut * 2 - (len + d) / 1100 + extra });
    }
  };
  look(g0, 0);
  if (g0.hand) for (const t of targets) for (const [px, py] of AIM) { const g = copy(), d = Math.hypot(px - t.x, py - t.y) || 1, x = t.x - (px - t.x) / d * (R * 2 + 90), y = t.y - (py - t.y) / d * (R * 2 + 90); if (place(g, x, y)) look(g, .3); }
  shots.sort((a, b) => b.rate - a.rate); const tries = shots.slice(0, L.tries), c = cue(g0);
  // Nothing on? Look for any clean contact.
  if (!tries.length) { for (const t of targets) for (const off of [0, .6, -.6]) { const d = Math.hypot(t.x - c.x, t.y - c.y) || 1; tries.push({ x: c.x, y: c.y, a: Math.atan2(t.y - c.y, t.x - c.x) + off * 2 * R / d, power: .45, rate: 0 }); } for (let i = 0; i < 24; i++) tries.push({ x: c.x, y: c.y, a: i * Math.PI / 12 + rnd() * .1, power: .55, rate: 0 }); }
  let best = null;
  for (const s of tries) {
    const g = copy(), b = cue(g); Object.assign(b, { x: s.x, y: s.y, in: false, vx: Math.cos(s.a) * s.power * POWER, vy: Math.sin(s.a) * s.power * POWER });
    settle(g, simulate(g.balls)); const value = (g.winner === side ? 1000 : g.winner !== null ? -1000 : g.last.foul ? -60 : g.turn === side ? 40 : 0) + s.rate;
    if (!best || value > best.value) best = { ...s, value };
  }
  const a = best.a + (rnd() + rnd() - 1) * L.err, power = best.power * POWER;
  return { x: best.x, y: best.y, vx: Math.cos(a) * power, vy: Math.sin(a) * power };
}
