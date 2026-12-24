import test from 'node:test';import assert from 'node:assert/strict';import {MOODS,nextMood} from '../www/tong-cat.mjs';
test('the cat never repeats a mood, wakes with a stretch, and naps more at night',()=>{
 const count=night=>{let last='sit',naps=0;for(let i=0;i<4000;i++){const mood=nextMood(last,night);assert.ok(MOODS[mood]);assert.notEqual(mood,last);if(last==='sleep')assert.equal(mood,'stretch');if(mood==='sleep')naps++;last=mood;}return naps;};
 assert.ok(count(true)>count(false)*1.2);
 for(const r of [0,.999999,1])assert.ok(MOODS[nextMood('walk',false,()=>r)]);
});
