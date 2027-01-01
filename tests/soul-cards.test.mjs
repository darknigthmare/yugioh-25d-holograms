import test from 'node:test';
import assert from 'node:assert/strict';
import {soulEncounters,soulEncounter,soulSaveKey,freshSoulCards,parseSoulCards,loadSoulCards,saveSoulCards,hearSoulCard,recordHeartProof,recordHeartAttempt,reconcileSoulCards,readSoulCardProgress} from '../src/content/SoulCards.js';

const pack=p=>JSON.stringify({format:'ygo-soul-cards',version:1,...p});
const result=(id,winner='player',n=1,deck='tribute-investment')=>({id:'soul-'+id+'-'+deck,resultId:'native-'+id+'-'+n,winner,stake:0});

test('three canonical memories keep narrative seals outside all playable Decks',()=>{
 assert.deepEqual(soulEncounters.map(s=>s.id),['solomon','mokuba','kaiba']);
 assert.ok(soulEncounters.every(s=>Object.isFrozen(s)&&s.villainId==='pegasus'&&!s.cardId&&!s.atk&&!s.def));
 assert.equal(soulEncounter('oc'),null);
 assert.equal(new Set(soulEncounters.map(s=>s.key)).size,3);
 for(const a of soulEncounters)for(const b of soulEncounters)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=6);
});

test('versioned progress validates IDs and command boundaries without trusting rescue flags',()=>{
 const p=hearSoulCard(freshSoulCards(),'solomon');
 const value=recordHeartAttempt(p,'solomon',['2-1','16-0','zone-4']);
 assert.deepEqual(parseSoulCards(pack(value)),value);
 assert.deepEqual(parseSoulCards(pack({...value,rescued:['solomon','mokuba','kaiba'],complete:true})),value);
 for(const change of [{version:2},{heard:['oc']},{heard:['solomon','solomon']},{proofs:{oc:[]}},{attempts:{oc:[]}},{proofs:{solomon:['zone-7']}},{proofs:{solomon:['<script>']}},{proofs:{solomon:Array(257).fill('ok')}},{heard:[],proofs:{solomon:['ok']}}])assert.equal(parseSoulCards(pack({...value,...change})),null);
 assert.equal(parseSoulCards('{'),null);
 assert.equal(recordHeartProof(p,'mokuba',['ok']),null);
 assert.equal(recordHeartProof(p,'solomon',[]),null);
});

test('unfinished gestures survive storage and completed proofs remove their unfinished branch',()=>{
 let saved='';const win={localStorage:{getItem:k=>k===soulSaveKey?saved:null,setItem:(k,v)=>{assert.equal(k,soulSaveKey);saved=v;}}};
 let p=recordHeartAttempt(hearSoulCard(freshSoulCards(),'solomon'),'solomon',['2-1']);
 assert.ok(saveSoulCards({...p,rescued:['solomon']},win));
 assert.deepEqual(loadSoulCards(win),p);
 assert.equal('rescued' in JSON.parse(saved),false);
 p=recordHeartProof(p,'solomon',['2-1','16-0','zone-4']);assert.ok(!('solomon' in p.attempts));
 assert.ok(saveSoulCards(p,win));assert.deepEqual(loadSoulCards(win),p);
 assert.deepEqual(readSoulCardProgress({ownerDocument:{defaultView:win}},{history:[]}).rescued,[]);
 assert.equal(saveSoulCards(p,{get localStorage(){throw new Error('refused');}}),false);
 assert.deepEqual(loadSoulCards({get localStorage(){throw new Error('refused');}}),freshSoulCards());
});

test('only validated native rescue ledger victories free a friend and defeats allow a rematch',()=>{
 const p={...freshSoulCards(),rescued:['mokuba'],complete:true};
 assert.deepEqual(reconcileSoulCards(p,[]).rescued,[]);
 const defeat=reconcileSoulCards(p,[result('solomon','opponent')]);
 assert.deepEqual(defeat.rescued,[]);assert.equal(defeat.results.solomon.winner,'opponent');
 const h=[result('solomon','opponent'),result('solomon','player',2),result('solomon','opponent',3),result('mokuba','draw'),result('kaiba','player')];
 const r=reconcileSoulCards(p,h);assert.deepEqual(r.rescued,['solomon','kaiba']);assert.equal(r.complete,false);assert.equal(r.results.solomon.winner,'opponent');
 h.push(result('mokuba','player',2));assert.equal(reconcileSoulCards(p,h).complete,true);
});

test('tournament, malformed, duplicate and invented Deck results cannot release a captive',()=>{
 const rows=[{...result('solomon'),stake:1},result('mokuba','oc'),result('kaiba','player',1,'invented-deck'),{...result('kaiba'),resultId:'<bad>'},{...result('kaiba'),id:'other-soul-kaiba-tribute-investment'},{...result('solomon'),resultId:''}];
 assert.deepEqual(reconcileSoulCards(freshSoulCards(),rows).rescued,[]);
 assert.deepEqual(reconcileSoulCards(freshSoulCards(),[result('solomon','opponent'),result('mokuba','player')].map(r=>({...r,resultId:'same-id'}))).rescued,[]);
 for(const deck of ['tribute-investment','ritual-balance','three-dragons','synchronization','rank-four','link-exchange'])assert.deepEqual(reconcileSoulCards(freshSoulCards(),[result('solomon','player',1,deck)]).rescued,['solomon']);
});
