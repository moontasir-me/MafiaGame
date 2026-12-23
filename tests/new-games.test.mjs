import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../www/katakuti-engine.mjs';
import * as P from '../www/pool-physics.mjs';
import {LudoRooms,MemoryLudoStore} from '../lib/ludo-online.mjs';

const seeded=seed=>()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
const run=cells=>cells.reduce((g,c)=>{const n=K.play(g,c);assert.notEqual(n,g,'move '+c);return n;},K.newGame());

test('কাটাকুটি: the fourth mark rubs out the first, and only that one',()=>{
 let g=run([0,1,2,3,4,5]);assert.deepEqual(g.marks,[[0,2,4],[1,3,5]]);assert.equal(K.fading(g),0);
 g=K.play(g,7);assert.deepEqual(g.marks[0],[2,4,7]);assert.equal(g.gone,0);assert.equal(K.sideAt(g,0),null);assert.equal(g.winner,null);
 g=K.play(g,0);assert.deepEqual(g.marks[1],[3,5,0],'the freed square is open to the other side');
});
test('কাটাকুটি: three live marks in a line win, a rubbed-out mark does not count',()=>{
 const won=run([0,3,1,4,2]);assert.equal(won.winner,0);assert.deepEqual(won.line,[0,1,2]);assert.equal(K.play(won,8),won);
 // X holds 0,1,5; adding 2 rubs out 0, so the top row is not complete.
 const g=run([0,3,1,4,5,8,2]);assert.equal(g.winner,null);assert.deepEqual(g.marks[0],[1,5,2]);
});
test('কাটাকুটি: a game always has a move, so it can never end in a draw',()=>{
 const rnd=seeded(7);for(let n=0;n<300;n++){let g=K.newGame();for(let i=0;i<80&&g.winner===null;i++){const f=K.free(g);assert.ok(f.length>=3);g=K.play(g,f[Math.floor(rnd()*f.length)]);assert.ok(g.marks.every(m=>m.length<=3));}}
});
test('কাটাকুটি: every level takes a win, and hard beats easy',()=>{
 const g=run([0,3,1,4]);for(const l of ['medium','hard'])assert.equal(K.choose(g,l,seeded(3)),2);
 const rnd=seeded(11);let hard=0;for(let n=0;n<20;n++){let m=K.newGame(),side=n%2;for(let i=0;i<60&&m.winner===null;i++)m=K.play(m,K.choose(m,m.turn===side?'hard':'easy',rnd));if(m.winner===side)hard++;}assert.ok(hard>=17,'hard won '+hard);
});
test('কাটাকুটি online: turns are checked on the server',async()=>{
 const rooms=new LudoRooms(new MemoryLudoStore()),a=await rooms.handle({op:'create',name:'A',game:'katakuti'}),b=await rooms.handle({op:'join',name:'B',code:a.code,game:'katakuti'}),go=(who,op,x={})=>rooms.handle({game:'katakuti',code:a.code,token:who.token,op,...x});
 await go(a,'start');await assert.rejects(go(b,'move',{cell:0}),/TURN/);await go(a,'move',{cell:0});await assert.rejects(go(b,'move',{cell:0}),/ACTION/);
 for(const [who,cell]of [[b,3],[a,1],[b,4]])await go(who,'move',{cell});const end=await go(a,'move',{cell:2});assert.equal(end.match.winner,0);await assert.rejects(go(b,'move',{cell:8}),/PHASE/);
 assert.equal((await go(a,'again')).match.moves,0);
});

test('8 ball: the rack is legal and the balls never overlap or leave the table',()=>{
 const g=P.newGame(0,seeded(5));assert.equal(g.balls.length,16);
 const c=P.cue(g);c.vx=P.POWER;c.vy=9;const log=P.simulate(g.balls);assert.ok(P.resting(g.balls));assert.notEqual(log.first,null);
 for(const b of g.balls)if(!b.in)assert.ok(b.x>=0&&b.x<=P.W&&b.y>=0&&b.y<=P.H,'ball '+b.id);
 const live=g.balls.filter(b=>!b.in);for(const a of live)for(const b of live)if(a.id<b.id)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>2*P.R-1.5);
 assert.ok(live.filter(b=>b.id&&Math.hypot(b.x-770,b.y-250)>80).length>4,'the break spreads the pack');
});
const setup=(list,extra={})=>({...P.newGame(0,seeded(1)),shots:3,balls:P.newGame().balls.map(b=>list[b.id]?{...b,x:list[b.id][0],y:list[b.id][1]}:{...b,in:true}),...extra});
const shoot=(g,x,y,power=.5)=>{const c=P.cue(g),d=Math.hypot(x-c.x,y-c.y);c.vx=(x-c.x)/d*P.POWER*power;c.vy=(y-c.y)/d*P.POWER*power;return P.settle(g,P.simulate(g.balls));};
test('8 ball: potting on an open table claims the group and keeps the turn',()=>{
 const g=shoot(setup({0:[300,300],3:[150,400],8:[700,100],12:[800,300]}),150,400,.35);assert.deepEqual(g.group,['solid','stripe']);assert.equal(g.turn,0);assert.equal(g.last.foul,false);
});
test('8 ball: a wrong first ball or nothing hit gives ball in hand',()=>{
 let g=shoot(setup({0:[300,250],3:[300,60],12:[500,250],8:[900,60]},{group:['solid','stripe']}),500,250,.2);assert.equal(g.last.foul,true);assert.equal(g.turn,1);assert.equal(g.hand,true);
 assert.equal(P.place(g,g.balls[12]?.x??0,-5),false);assert.equal(P.place(g,120,120),true);
 g=shoot(setup({0:[300,250],3:[300,60],8:[900,60]}),300,400,.05);assert.equal(g.last.foul,true);
});
test('8 ball: the black wins only after your own group is gone',()=>{
 const at={0:[300,300],8:[150,400]};let g=shoot(setup({...at,3:[700,100],12:[800,300]},{group:['solid','stripe']}),150,400,.35);assert.equal(g.winner,1);
 g=shoot(setup({...at,12:[800,300]},{group:['solid','stripe']}),150,400,.35);assert.equal(g.winner,0);
});
test('8 ball: the computer finishes games at every level',()=>{
 const rnd=seeded(42);for(const level of ['easy','medium','hard']){const g=P.newGame(0,rnd);let n=0;while(g.winner===null&&n++<160){const s=P.plan(g,level,rnd),c=P.cue(g);Object.assign(c,{x:s.x,y:s.y,vx:s.vx,vy:s.vy,in:false});P.settle(g,P.simulate(g.balls));}assert.notEqual(g.winner,null,level+' took '+n);}
});
test('8 ball online: only the shooter reports, and the guest joins the same table',async()=>{
 const rooms=new LudoRooms(new MemoryLudoStore()),a=await rooms.handle({op:'create',name:'A',game:'pool'}),b=await rooms.handle({op:'join',name:'B',code:a.code,game:'pool'}),go=(who,op,x={})=>rooms.handle({game:'pool',code:a.code,token:who.token,op,...x});
 await go(a,'start');await assert.rejects(go(b,'sync',{seq:0,data:{g:P.newGame()}}),/TURN/);await go(a,'sync',{seq:0,data:{g:P.newGame(0)}});await assert.rejects(go(b,'sync',{seq:1,data:{g:P.newGame()}}),/TURN/);
 const v=await go(a,'sync',{seq:1,data:{g:{...P.newGame(1)}},shot:{x:1,y:2,vx:3,vy:4}});assert.equal(v.match.shot.by,0);assert.equal((await go(b,'state')).match.data.g.turn,1);
});

test('room codes are never put through the page translator, whose single letters would swap A for ক', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = f => readFile(new URL('../www/' + f, import.meta.url), 'utf8');
  for (const f of ['online-ui.mjs', 'rush.js']) assert.match(await read(f), /class="otp otp-show" data-no-translate/);
  assert.match(await read('localization.mjs'), /PROTECTED='[^']*\.otp,/);
});

/* Where the cue tip lands on the white ball */
const hitWith=(spin,list,vx,vy=0)=>{const g=setup(list),c=P.cue(g);P.strike(c,vx,vy,spin);const log=P.simulate(g.balls);return {c,g,log};};
test('8 ball spin: hitting low brings the white back, hitting high rolls it on, the middle stops near the ball',()=>{
 const at={0:[300,250],3:[420,250]},x=top=>hitWith({side:0,top},at,700).c.x;
 const low=x(-1),mid=x(0),high=x(1);assert.ok(low<mid-25,`${low} ${mid}`);assert.ok(high>mid+25,`${high} ${mid}`);assert.ok(low<395);
});
test('8 ball spin: side turns the white off a cushion, to the side that was hit',()=>{
 const y=side=>hitWith({side,top:0},{0:[700,250]},900).c.y;
 assert.ok(Math.abs(y(0)-250)<1);assert.ok(y(1)>280);assert.ok(Math.abs(y(1)-250+(y(-1)-250))<1,'left mirrors right');
});
test('8 ball spin: the tip stays on the ball, bad input is ignored and nothing spins for ever',()=>{
 const far=P.tip(9,9);assert.ok(Math.hypot(far.side,far.top)<=1.0001);assert.deepEqual(P.tip('x',null),{side:0,top:0});
 for(const top of [-1,0,1])for(const side of [-1,1]){const {g}=hitWith({side,top},{0:[250,250],1:[730,250],2:[752,262],9:[752,238]},P.POWER,40);assert.ok(P.resting(g.balls));for(const b of g.balls)assert.ok(!('w' in b)&&!('sx' in b)&&Number.isFinite(b.x));}
});
test('8 ball aim: the drawn path shows the cushions and matches the shot that follows',()=>{
 const g=setup({0:[540,250],3:[860,250]}),a=Math.atan2(-237.5,180),v=900,t=P.trace(g,Math.cos(a)*v,Math.sin(a)*v,null);
 assert.equal(g.balls.find(b=>b.id===0).vx,0,'the real table is untouched');
 const top=t.cue.find(p=>p[1]<14);assert.ok(top,'the line reaches the cushion and turns');assert.ok(t.cue.at(-1)[1]>40);
 const live=structuredClone(g),c=P.cue(live);P.strike(c,Math.cos(a)*v,Math.sin(a)*v,null);assert.equal(P.simulate(live.balls).first,t.target);
});
