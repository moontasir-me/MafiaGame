import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage??={getItem:()=>null,setItem(){},removeItem(){}};
const {mafiaText}=await import('../www/i18n.mjs');
const {UNIVERSES}=await import('../www/universe.mjs');
test('every Mafia role description on the secret card is whole English in English mode',()=>{
  for(const role of Object.values(UNIVERSES.bn.roles))assert.doesNotMatch(mafiaText(role.description,'en'),/[\u0980-\u09ff]/);
  assert.equal(mafiaText(UNIVERSES.bn.roles.POLICE.description,'bn'),UNIVERSES.bn.roles.POLICE.description);
});
