/* Online table rooms for লুডু, চতুরঙ্গ and পেন ফাইট: a 5-letter join code, the server keeps the game.
   লুডু and চতুরঙ্গ are checked move by move on the server. পেন ফাইট is physics on the shooter's phone:
   the server only checks that the sender is the one whose turn it is, then shares the result with the table.
   Rooms live in the same store as the Mafia rooms, under "LUDO-<code>". */
import {randomBytes, randomInt} from 'node:crypto';
import {newMatch, roll, move, movable} from '../www/ludo-engine.mjs';
import {newGame, legal, play as chessPlay, result as chessResult} from '../www/shotoronji-engine.mjs';
import {newGame as newDots, play as dotsPlay} from '../www/dots-engine.mjs';
import {newGame as newKata, play as kataPlay} from '../www/katakuti-engine.mjs';
import {newGame as newTin, play as tinPlay} from '../www/tinguti-engine.mjs';
import {call as rushCall, newGame as newRush, act as rushAct, viewFor as rushView, autoMove as rushAuto} from '../www/rush-engine.mjs';

import {newDhoniGame,dhoniAct,dhoniAuto} from '../www/dhoni-engine.mjs';

const fail = code => { throw Error(code); };
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const IDLE = 60000; // a ludo player who does nothing for a minute loses the turn
const key = code => 'LUDO-' + code;
const cleanName = n => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 20);
export const ROOM_GAMES = {dhoni:{min:2,max:6},ludo: {min: 2, max: 4}, chess: {min: 2, max: 2}, pen: {min: 2, max: 4}, carrom: {min: 2, max: 2}, dots: {min: 2, max: 4}, tinguti: {min: 2, max: 2}, katakuti: {min: 2, max: 2}, pool: {min: 2, max: 2}, rush: {min: 2, max: 20}};

function begin(room,now=Date.now()) {
  const names = room.members.map(m => m.name);
  if (room.game === 'dhoni') return newDhoniGame(names,{now,minutes:room.minutes});
  if (room.game === 'chess') return {g: newGame(), moves: [], end: null, winner: null};
  if (room.game === 'pen') return {seq: 0, data: null, pens: room.members.map(m => m.pen || 'pinpoint')};
  if (room.game === 'carrom' || room.game === 'pool') return {seq: 0, data: null};
  if (room.game === 'katakuti') return newKata();
  if (room.game === 'rush') return newRush(names.map(name => ({name})), room.rule);
  if (room.game === 'tinguti') return newTin(names.map(name => ({name})));
  if (room.game === 'dots') return newDots(room.size?.[0] || 4, room.size?.[1] || 4, names.map(name => ({name})));
  return newMatch(room.kind, names.map(name => ({name})));
}
export function finished(room) {
  const m = room.match; if (!m) return false;
  if (room.game === 'chess') return !!m.end;
  if (room.game === 'pen') return m.data?.phase === 'over';
  if (room.game === 'carrom' || room.game === 'pool') return m.data?.g?.winner != null;
  if (room.game === 'dots') return !!m.over;
  if (room.game === 'tinguti') return m.winner !== null || m.draw;
  if (room.game === 'rush') return m.winner !== null;
  return m.winner !== null;
}

export class LudoRooms {
  constructor(store, {now = Date.now, dice = () => randomInt(1, 7), random=n=>randomInt(n)} = {}) { this.store = store; this.now = now; this.dice = dice; this.random=random; }

  view(room, token) {
    const me = room.members.findIndex(m => m.token === token);
    return {code: room.code, game: room.game || 'ludo', kind: room.kind, me, host: me === (room.hostSeat||0), owner:room.hostSeat||0, started: !!room.match, members: room.members.map(m => m.name), rule: room.rule, minutes:room.minutes, match: room.game === 'rush' && room.match ? rushView(room.match, me) : room.match, turnAt: room.turnAt, now: this.now()};
  }
  idle(room) {
    const m = room.match;
    if(room.game==='dhoni'){if(!m)return false;const next=dhoniAuto(m,{now:this.now(),dice:this.dice,random:this.random});if(next===m)return false;room.match=next;return true;}
    // Colour Rush: someone silent for 45 seconds draws (and plays the card if it fits), so big tables keep moving.
    if (room.game === 'rush') { if (!m || m.winner !== null || this.now() - room.turnAt < 45000) return false; room.match = rushAuto(m); room.turnAt = this.now(); return true; }
    if ((room.game || 'ludo') !== 'ludo' || !m || m.winner !== null || this.now() - room.turnAt < IDLE) return false;
    // Roll and play the first legal piece for the absent player, so the game never stalls.
    let next = m.rolled ? m : roll(m, this.dice());
    if (next.rolled && next.turn === m.turn) next = move(next, movable(next)[0]);
    room.match = next; room.turnAt = this.now(); return true;
  }
  act(room, me, op, body) {
    const m = room.match, game = room.game || 'ludo'; if (!m) fail('PHASE');
    if(game==='dhoni'){if(body.seq!==m.seq)fail('STALE');room.match=dhoniAct(m,me,{...body,type:op},{now:this.now(),dice:this.dice,random:this.random});return;}
    if (game === 'ludo') {
      if (m.winner !== null) fail('PHASE'); if (m.turn !== me) fail('TURN');
      if (op === 'roll') { if (m.rolled) fail('PHASE'); room.match = roll(m, this.dice()); return; }
      if (op === 'move') { const next = move(m, Number(body.piece)); if (next === m) fail('ACTION'); room.match = next; return; }
    }
    if (game === 'chess') {
      if (m.end) fail('PHASE'); const side = me === 0 ? 'w' : 'b';
      if (op === 'resign') { m.end = 'resign'; m.winner = side === 'w' ? 'b' : 'w'; return; }
      if (op === 'move') {
        if (m.g.turn !== side) fail('TURN');
        const want = body.move || {}, choice = legal(m.g).find(x => x.from === want.from && x.to === want.to && (x.promo || null) === (want.promo || null));
        if (!choice) fail('ACTION');
        m.g = chessPlay(m.g, choice); m.moves.push(String(body.note || '').slice(0, 40)); delete m.g.seen; m.g.seen = {};
        const end = chessResult(m.g); if (end && end !== 'repeat') { m.end = end; m.winner = end === 'mate' ? side : null; }
        return;
      }
    }
    if (game === 'rush' && op === 'call') { if (m.winner !== null) fail('PHASE'); room.match = rushCall(m, me); return; }
    if (game === 'rush' && ['play', 'draw', 'pass'].includes(op)) {
      room.match = rushAct(m, me, {type: op, card: String(body.card || ''), colour: body.colour, target: body.target}); return;
    }
    if (game === 'tinguti' && op === 'move') {
      if (m.winner !== null || m.draw) fail('PHASE'); if (m.turn !== me) fail('TURN');
      const mv = body.move || {}, next = tinPlay(m, {from: mv.from ?? null, to: Number(mv.to)}); if (next === m) fail('ACTION'); room.match = next; return;
    }
    if (game === 'katakuti' && op === 'move') {
      if (m.winner !== null) fail('PHASE'); if (m.turn !== me) fail('TURN');
      const next = kataPlay(m, body.cell); if (next === m) fail('ACTION'); room.match = next; return;
    }
    if (game === 'dots' && op === 'line') {
      if (m.over) fail('PHASE'); if (m.turn !== me) fail('TURN');
      const next = dotsPlay(m, String(body.line || '')); if (next === m) fail('ACTION'); room.match = next; return;
    }
    if (['pen', 'carrom', 'pool'].includes(game) && op === 'sync') {
      // Physics runs on the shooter's phone. The host sets the board up; after that only the shooter may report.
      if (Number(body.seq) !== m.seq) fail('STALE');
      const mayReport = game === 'pen' ? (me === 0 || m.data?.round?.turn === 'p' + me) : (m.data ? m.data.g?.turn === me && m.data.g?.winner == null : me === 0);
      if (!mayReport) fail('TURN');
      const data = body.data; if (!data || typeof data !== 'object' || JSON.stringify(data).length > 60000) fail('ACTION');
      m.data = data; m.seq++; m.shot = body.shot && typeof body.shot === 'object' ? {...body.shot, by: me, seq: m.seq} : null; return;
    }
    fail('ACTION');
  }

  async handle(body = {}) {
    const op = String(body.op || '');
    if (op === 'create') {
      const name = cleanName(body.name); if (!name) fail('NAME');
      const game = Object.hasOwn(ROOM_GAMES,body.game) ? body.game : 'ludo';
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = Array.from({length: 5}, () => LETTERS[randomInt(LETTERS.length)]).join(''), token = randomBytes(16).toString('hex');
        const room = {code, game, minutes:[0,30,45,60].includes(body.minutes)?body.minutes:45, kind: body.kind === 'snake' ? 'snake' : 'ludo', members: [{name, token, pen: String(body.pen || '').slice(0, 20)}], match: null, turnAt: this.now(), rule: body.rule === 'ruthless' ? 'ruthless' : 'classic', size: [Math.max(2, Math.min(9, Number(body.size?.[0]) || 4)), Math.max(2, Math.min(9, Number(body.size?.[1]) || 4))]};
        if (await this.store.create(key(code), room)) return {token, ...this.view(room, token)};
      }
      fail('BUSY');
    }
    const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{5}$/.test(code)) fail('ROOM_GONE');
    for (let attempt = 0; attempt < 16; attempt++) {
      const record = await this.store.load(key(code)); if (!record) fail('ROOM_GONE');
      const room = record.payload; if(room.closed)fail('ROOM_GONE');room.game ||= 'ludo'; let token = String(body.token || ''), changed = false;
      if (body.game && body.game !== room.game) fail('WRONG_GAME');
      if (op === 'join') {
        const name = cleanName(body.name); if (!name) fail('NAME');
        const again = room.members.find(m => m.name.toLocaleLowerCase() === name.toLocaleLowerCase());
        if (again) { if (token && token===again.token && !again.departed) return {token, ...this.view(room, token)}; fail('NAME_TAKEN'); }
        if (room.match) fail('STARTED'); if (room.members.length >= ROOM_GAMES[room.game].max) fail('FULL');
        token = randomBytes(16).toString('hex'); room.members.push({name, token, pen: String(body.pen || '').slice(0, 20)}); changed = true;
      } else {
        const me = room.members.findIndex(m => m.token === token && !m.departed); if (me < 0) fail('AUTH');
        if (op === 'state') changed = this.idle(room);
        else if(op==='settings'&&room.game==='dhoni'){if(me!==(room.hostSeat||0))fail('HOST_ONLY');if(room.match)fail('STARTED');if(![0,30,45,60].includes(body.minutes))fail('TIMER');room.minutes=body.minutes;changed=true;}
        else if(op==='leave'&&room.game==='dhoni'){if(room.match){if(!finished(room)&&!room.match.players[me].out)this.act(room,me,'resign',body);room.members[me].departed=true;if(me===(room.hostSeat||0))room.hostSeat=room.members.findIndex(x=>!x.departed);if(room.hostSeat<0)room.closed=true;}else{room.members.splice(me,1);room.hostSeat=0;if(!room.members.length)room.closed=true;}changed=true;}
        else if (op === 'start') {
          if (me !== (room.hostSeat||0)) fail('HOST_ONLY'); if (room.match) fail('STARTED'); if (room.members.length < ROOM_GAMES[room.game].min) fail('COUNTS');
          room.match = begin(room,this.now()); room.turnAt = this.now(); changed = true;
        } else if (op === 'again') {
          if (me !== (room.hostSeat||0)) fail('HOST_ONLY'); if (!finished(room)) fail('PHASE');
          if(room.game==='dhoni'){room.members=room.members.filter(x=>!x.departed);room.hostSeat=room.members.findIndex(x=>x.token===token);room.match=null;}else room.match = begin(room,this.now()); room.turnAt = this.now(); changed = true;
        } else { this.act(room, me, op, body); room.turnAt = this.now(); changed = true; }
      }
      if (!changed) { await this.store.touch?.(key(code)); return {token, ...this.view(room, token)}; }
      // A finished game keeps its room 10 minutes for the result, then the database drops it.
      if (await this.store.save(key(code), record.revision, room, room.closed?60:finished(room) ? 600 : 7200)) return op==='leave'&&room.game==='dhoni'?{left:true}:{token, ...this.view(room, token)};
      await new Promise(r => setTimeout(r, Math.random() * 30 * (attempt + 1)));
    }
    fail('BUSY');
  }
}
export {LudoRooms as TableRooms};

/* A store in memory, for the local server and tests. */
export class MemoryLudoStore {
  constructor() { this.rows = new Map(); }
  async create(id, payload) { if (this.rows.has(id)) return false; this.rows.set(id, {revision: 1, payload: structuredClone(payload)}); return true; }
  async load(id) { const r = this.rows.get(id); return r ? structuredClone(r) : null; }
  async save(id, revision, payload) { const r = this.rows.get(id); if (!r || r.revision !== revision) return false; this.rows.set(id, {revision: revision + 1, payload: structuredClone(payload)}); return true; }
  async touch() {}
}
