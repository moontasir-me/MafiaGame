import {teamOf} from './engine.mjs';
import {readProfile,saveProfile} from './profile.mjs';
export function recordLocalResult(game,locale,storage=localStorage){
 if(game.status!=='over'||game.localResultRecorded)return false;
 let ledger;try{ledger=JSON.parse(storage.getItem('mafia.local-ledger.v2'))||[];}catch{ledger=[];}
 const date=game.endedAt||new Date().toISOString();
 for(const p of game.players){let row=ledger.find(v=>v.name.toLocaleLowerCase()===p.name.toLocaleLowerCase());if(!row){row={name:p.name,score:0,history:[]};ledger.push(row);}row.score+=p.score;row.history.unshift({game:game.id,role:p.role,characterIndex:p.characterIndex||0,locale,won:!p.quit&&teamOf(p.role)===game.winner,quit:!!p.quit,points:p.winPoints,date});row.history=row.history.slice(0,5);}
 const profile=readProfile(storage);if(!game.hostProfile||game.hostProfile.id===profile.id){profile.score++;profile.history.unshift({game:game.id,role:'HOST',characterIndex:0,locale,won:true,points:1,date});profile.history=profile.history.slice(0,5);saveProfile(profile,storage);}
 // Someone other than the phone's owner ran the game: the host's point goes to that name.
 else if(game.hostProfile.name){const name=game.hostProfile.name;let row=ledger.find(v=>v.name.toLocaleLowerCase()===name.toLocaleLowerCase());if(!row){row={name,score:0,history:[]};ledger.push(row);}row.score++;row.history.unshift({game:game.id,role:'HOST',characterIndex:0,locale,won:true,points:1,date});row.history=row.history.slice(0,5);}
 storage.setItem('mafia.local-ledger.v2',JSON.stringify(ledger));game.localResultRecorded=true;return true;
}
