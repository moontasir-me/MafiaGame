import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assignManualRoles,defaultRoleCounts,eliminatePlayer,migrateGame,saintVotedOut,suggestedWinner,teamOf,validateRoleCounts,victoryPoints} from '../www/engine.mjs';
import {RoomService} from '../www/room-service.mjs';
import {UNIVERSES} from '../www/universe.mjs';
import {characterFor,characterImage,characterName} from '../www/characters.mjs';
import {cleanHistory} from '../www/profile.mjs';
const counts={MAFIA:1,DOCTOR:1,POLICE:1,BETRAYER:0,ASTROLOGER:0,BODYGUARD:0,SAINT:1};
const roles=['MAFIA','DOCTOR','POLICE','SAINT','VILLAGER','VILLAGER'];
const names=roles.map((_,i)=>'Friend '+i),deal=Object.fromEntries(names.map((n,i)=>[n,roles[i]]));
const game=()=>({status:'host',currentRound:1,players:assignManualRoles(names,counts,deal)});
async function table(locale='en'){
 const service=new RoomService({now:()=>100000}),host=await service.handle('/api/create',{name:'Host',locale}),seats=[];
 for(const name of names)seats.push(await service.handle('/api/join',{room:host.room,invite:host.view.invite,name}));
 const act=action=>service.handle('/api/action',{room:host.room,token:host.token,action}),view=s=>service.handle('/api/state',{room:s.room,token:s.token});
 await act({type:'start',counts,assignments:deal});return {service,host,seats,act,view,id:i=>seats[i].view.me.id};
}
test('Saint is optional, on the village side, and off by default',()=>{
 assert.equal(defaultRoleCounts(8).SAINT,0);assert.equal(validateRoleCounts(6,counts),null);assert.equal(teamOf('SAINT'),'VILLAGER');
 assert.equal(victoryPoints({role:'SAINT'},'VILLAGER'),1);assert.equal(victoryPoints({role:'SAINT'},'MAFIA'),0);
});
test('Mafia cannot kill the Saint at night; only a vote-out triggers the Mafia win',()=>{
 const g=game(),saint=g.players[3];assert.throws(()=>eliminatePlayer(g,saint.id,'NIGHT'),/SAINT_IMMUNE/);assert.equal(saint.isAlive,true);
 eliminatePlayer(g,g.players[4].id,'VOTE');assert.equal(saintVotedOut(g),false);
 eliminatePlayer(g,saint.id,'VOTE');assert.equal(saintVotedOut(g),true);
 const q=game();Object.assign(q.players[3],{quit:true,isAlive:false,deathCause:'QUIT'});assert.equal(saintVotedOut(q),false);assert.equal(suggestedWinner(q.players),null);
});
for(const [name,action] of [['host elimination',id=>({type:'eliminate',id,cause:'VOTE'})],['round ending',id=>({type:'end-round',eliminated:[id]})]])
 test(`online: voting out the Saint by ${name} ends the game at once for the Mafia`,async()=>{
  const t=await table();await assert.rejects(t.act({type:'eliminate',id:t.id(3),cause:'NIGHT'}),/SAINT_IMMUNE/);
  const v=await t.act(action(t.id(3)));assert.equal(v.phase,'over');assert.equal(v.winner,'MAFIA');assert.equal(v.saintOut,true);assert.equal(v.round,1);
  assert.equal((await t.view(t.seats[0])).me.score,3);assert.equal((await t.view(t.seats[3])).me.score,0);assert.equal((await t.view(t.host)).me.score,1);
  assert.equal((await t.view(t.seats[3])).me.history[0].role,'SAINT');await assert.rejects(t.act({type:'finish',winner:'VILLAGER'}),/PHASE/);
  await t.act({type:'rematch'});assert.equal((await t.view(t.host)).saintOut,false);
 });
test('Saint and the last Mafia voted out together is still a Mafia win, without a final guess',async()=>{
 const t=await table(),v=await t.act({type:'end-round',eliminated:[t.id(0),t.id(3)]});assert.equal(v.phase,'over');assert.equal(v.winner,'MAFIA');
});
test('players are not told about a Saint while the game is running',async()=>{
 const t=await table();await t.act({type:'eliminate',id:t.id(4),cause:'VOTE'});const v=await t.view(t.seats[0]);assert.equal(v.phase,'playing');assert.equal(v.saintOut,false);assert.ok(!JSON.stringify(v).includes('SAINT'));
});
test('Saint has a name, text and portrait in every world, and survives history and old saves',()=>{
 for(const l of ['bn','en','classic']){const r=UNIVERSES[l].roles.SAINT;assert.ok(r.name&&r.tag&&r.description);assert.equal(characterFor('SAINT',l).asset,'saint');assert.ok(fs.existsSync(new URL('../www/'+characterImage('SAINT',l),import.meta.url)));for(const d of ['bn','en'])assert.ok(characterName('SAINT',l,0,d));}
 assert.equal(cleanHistory([{role:'SAINT'}]).length,1);
 assert.equal(migrateGame({status:'config',names,roleCounts:{MAFIA:1,DOCTOR:1,POLICE:1}}).roleCounts.SAINT,0);
});
