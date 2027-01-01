import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeDuelGame} from '../src/core/native/NativeDuelGame.js';
import {loadNativeCardResources} from '../src/core/native/NativeCardData.js';
import {createNativeTcgCardTemplate,isSupportedNativeCatalogueCard} from '../src/core/native/NativeCardCatalogue.js';
import {createTcgFormatPolicy} from '../src/core/tcg/TcgCardLegality.js';
import {createCampaignProgress} from '../src/content/SoloCampaign.js';
import {TRAVEL_KEY} from '../src/content/BeaconStory.js';
import {chainIds} from '../src/content/StarChainLessons.js';
import {constructionIds} from '../src/content/StarConstruction.js';
import {CIRCUIT_KEY, freshCircuit, circuitRevision, playableMission, playableDecks, circuitFits,
  encodeCircuit, readCircuit, readStoredCircuit, settle} from '../src/content/StarCircuit.js';
import {encodeTransfer, readTransfer, transferSnapshot, importTransfer} from '../src/ui/DuelTransfer.js';
import {encodeDuelSave, readDuelSave} from '../src/ui/DuelResume.js';
import {duelThreeSave} from '../scripts/match-duel3-fixture.mjs';
import {MatchController} from '../src/ui/MatchController.js';
import {TCGMatchClock} from '../src/ui/TCGMatchClock.js';
import {SOLO_SAVE_KEY} from '../src/ui/SoloCampaignController.js';

const resources=await loadNativeCardResources({fetch:async path=>new Response(readFileSync(new URL('../public'+path,import.meta.url)))});
const options={...createTcgFormatPolicy(resources),native:true,format:'TCG',
  isSupportedCard:(card,section)=>isSupportedNativeCatalogueCard(resources,card,section),resolveCard:id=>createNativeTcgCardTemplate(resources,id)};
const keys={activeDuel:'duel',activeMatch:'match'};
const circuit=freshCircuit(), progress=createCampaignProgress();
const context={circuit,progress,travel:{version:1,intro:true}};

async function savedGame(kind){
  const city=kind==='city', solo=kind==='islands';
  const id=city?'city-0-three-dragons':'first-formation', mission=playableMission(id);
  const mode=kind==='native'?'native':'strict';
  const campaign=city||solo?{id,resultId:'game1',...(city?{stake:2,round:0,revision:circuitRevision(circuit)}:{})}:undefined;
  const difficulty=campaign?mission.aiDifficulty:'normal';
  const match=kind==='match'?MatchController.deserialize(duelThreeSave().controller,{engineOptions:options}):null;
  if(match)match.chooseFirstPlayer('opponent','player');
  const {player,opponent}=match?match.prepareNextDuel().launch.decks:playableDecks(id);
  let record;
  const game=new NativeDuelGame({onCheckpoint:r=>{record=structuredClone(r);}},{
    rulesMode:mode,nativeResources:resources,aiDifficulty:difficulty,aiDelay:0,seed:[1n,7n,31n,92n],initialShuffleRandomUint32:()=>0
  });
  try {
    assert.ok(await game.startDuel(player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck,
      {startingPlayer:'player'}),game.nativeError);
    if(game.getAvailableActions().canShuffleHand)assert.ok(await game.shuffleHand());
    return encodeDuelSave({record,turn:game.turnCount,deck:'custom',campaign,mode,difficulty,
      match:match?.serializeCheckpoint()??null,clock:match?new TCGMatchClock().serialize():null,startedAt:Date.now(),savedAt:Date.now()});
  }finally{game.dispose();}
}
function destination(){
  const map=new Map([['duel','local'],['collection','keep'],[CIRCUIT_KEY,'local city'],[SOLO_SAVE_KEY,'local solo']]);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  return {map,storage,keys,before:transferSnapshot(storage,keys),resources,builderOptions:()=>options,current:()=>true,confirm:()=>true};
}
for(const kind of ['city','islands','strict','native','match'])test('portable checkpoint with native preflight · '+kind,async()=>{
  const data=savedGame(kind);
  const dest=destination(),raw=await data;
  const text=encodeTransfer(raw,context);
  assert.ok(await importTransfer(text,dest));
  assert.equal(dest.map.get('duel'),raw);
  assert.equal(dest.map.get('collection'),'keep');
  assert.equal(dest.map.has(TRAVEL_KEY),kind==='islands');
  assert.equal(dest.map.get(CIRCUIT_KEY)==='local city',kind!=='city');
  assert.equal(dest.map.get(SOLO_SAVE_KEY)==='local solo',kind!=='islands');
  if(kind==='islands')assert.ok(JSON.parse(dest.map.get(TRAVEL_KEY)).intro);
});
test('a suspended tournament keeps optional Club and Chain progress through native verification',async()=>{
  const trained={...freshCircuit(),chains:chainIds,construction:constructionIds,clubWins:constructionIds.slice(1)};
  const raw=await savedGame('city'),dest=destination();
  const text=encodeTransfer(raw,{circuit:trained});
  const result=await importTransfer(text,dest);
  assert.deepEqual(result.circuit,trained);
  assert.deepEqual(readStoredCircuit(dest.map.get(CIRCUIT_KEY)),trained);
  assert.equal(dest.map.get('collection'),'keep');
  assert.equal(dest.map.get('duel'),raw);
  assert.equal(circuitRevision(result.circuit),circuitRevision(circuit));
});
test('incompatible scripts, divergent checkpoint and damaged files never reach confirmation',async()=>{
  const raw=await savedGame('city'),save=readDuelSave(raw);
  const dest=destination();
  let asked=0;
  dest.confirm=()=>{asked++;return true;};
  for(const patch of [{revision:'another-script'},{trace:save.record.trace^1},{seed:[1n,2n,3n]}]){
    const modified=encodeDuelSave({...save,record:{...save.record,...patch}});
    await assert.rejects(importTransfer(encodeTransfer(modified,context),dest));
    assert.equal(dest.map.get('duel'),'local');
  }
  const file=JSON.parse(encodeTransfer(raw,context));
  assert.throws(()=>readTransfer(JSON.stringify({...file,version:2})));
  assert.throws(()=>readTransfer(JSON.stringify({...file,circuit:null})));
  assert.throws(()=>readTransfer('[]'));
  assert.equal(asked,0);
});
test('a different campaign Deck cannot be exported with a paused Duel',async()=>{
  const saved=readDuelSave(await savedGame('city'));
  const changed=encodeDuelSave({...saved,campaign:{...saved.campaign,id:'city-0-tribute-investment'}});
  assert.throws(()=>encodeTransfer(changed,context));
  for(const key of ['main','extra','shuffled'])for(const i of [0,1]){
    const record=structuredClone(saved.record);
    record[key][i][0]=record[key][i][0]===46986414?89631139:46986414;
    assert.throws(()=>encodeTransfer(encodeDuelSave({...saved,record}),context));
  }
});
test('the turn shown for confirmation must be the one restored by the interpreter',async()=>{
  const saved=readDuelSave(await savedGame('city'));
  const dest=destination(),before=new Map(dest.map);
  let asked=0;
  dest.confirm=()=>{asked++;return true;};
  const file=encodeTransfer(encodeDuelSave({...saved,turn:saved.turn+1}),context);
  await assert.rejects(importTransfer(file,dest));
  assert.equal(asked,0);
  assert.deepEqual(dest.map,before);
});
test('V41 standings, a text result id and the interrupted bet survive a transfer and settle once',async()=>{
  const legacy={format:'star-circuit',version:1,intro:true,deck:'three-dragons',spot:{x:0,z:6.25},
    discoveries:['harbour'],finish:'three-dragons',history:[
      {id:'city-3-three-dragons',stake:2,resultId:'7n',winner:'player',signature:1},
      {id:'city-1-tribute-investment',stake:2,resultId:'loss',winner:'opponent'}
    ]};
  const circuit=readCircuit(JSON.stringify(legacy));
  assert.equal(circuit.stars,2);
  const save=readDuelSave(await savedGame('city'));
  const ticket={...save.campaign,resultId:'007n',revision:circuitRevision(legacy),round:legacy.history.length};
  const raw=encodeDuelSave({...save,campaign:ticket});
  const file=encodeTransfer(raw,{circuit});
  const imported=await importTransfer(file,destination());
  assert.deepEqual(imported.saved.campaign,ticket);
  assert.deepEqual(imported.circuit.history,legacy.history);
  assert.equal(imported.circuit.finish,legacy.finish);
  assert.equal(imported.circuit.stars,2);
  assert.ok(settle(imported.circuit,ticket,'player'));
  assert.equal(imported.circuit.stars,4);
  assert.equal(settle(imported.circuit,ticket,'player'),null);
  assert.throws(()=>encodeTransfer(raw,{circuit:imported.circuit}));
  assert.deepEqual(imported.circuit.history.map(row=>row.resultId),['7n','loss','007n']);
});
test('one win across the old notebook size limit preserves the next suspended Duel and its bet',async t=>{
  const limit=2_000_000;
  const shape=JSON.parse(encodeCircuit(freshCircuit()));
  const row=i=>({id:'city-1-three-dragons',stake:1,resultId:String(i).padStart(36,'0'),winner:'player',finish:'classic'});
  const length=Math.floor((limit-JSON.stringify(shape).length+1)/(JSON.stringify(row(0)).length+1));
  shape.history=Array.from({length},(_,i)=>row(i));
  const before=JSON.stringify(shape);
  const state=readCircuit(before);
  const ticket={...row(length),round:length,revision:circuitRevision(state)};
  assert.ok(circuitFits(before));
  assert.ok(settle(state,ticket,'player'));
  const legacy=JSON.stringify({...shape,history:state.history});
  assert.ok(legacy.length>limit);
  assert.equal(readCircuit(legacy),null);
  const rescued=readStoredCircuit(legacy);
  assert.deepEqual(rescued,state);
  const text=encodeCircuit(rescued);
  t.diagnostic('v1 '+before.length+' → '+legacy.length+' bytes, packed '+text.length);
  assert.ok(circuitFits(text));
  assert.deepEqual(readCircuit(text),state);
  const save=readDuelSave(await savedGame('city'));
  const campaign={...save.campaign,round:state.history.length,revision:circuitRevision(state)};
  const raw=encodeDuelSave({...save,campaign});
  const dest=destination();
  const imported=await importTransfer(encodeTransfer(raw,{circuit:rescued}),dest);
  assert.deepEqual(imported.circuit,state);
  assert.equal(dest.map.get(CIRCUIT_KEY),text);
  assert.ok(settle(imported.circuit,campaign,'opponent'));
  assert.equal(imported.circuit.stars,state.stars-campaign.stake);
  assert.equal(settle(imported.circuit,campaign,'opponent'),null);
  assert.deepEqual(readCircuit(encodeCircuit(imported.circuit)),imported.circuit);

  // Even a packed archive eventually runs out of space. The old local
  // history must remain recoverable for inspection, with no silent trim
  // or export of a Duel the receiving device could not import.
  const rows=Array.from({length:23000},(_,i)=>row(i));
  const large=readStoredCircuit(JSON.stringify({...shape,history:rows}));
  const archive=encodeCircuit(large);
  assert.equal(circuitFits(archive),false);
  assert.equal(readCircuit(archive),null);
  assert.equal(JSON.parse(archive).ledger.length,rows.length);
  const interrupted={...campaign,round:rows.length,revision:circuitRevision(large)};
  assert.throws(()=>encodeTransfer(encodeDuelSave({...save,campaign:interrupted}),{circuit:large}));
  assert.deepEqual(large.history,rows);
});
test('cancel, concurrent changes and failed storage keep the previous save',async()=>{
  const text=encodeTransfer(await savedGame('islands'),context);
  for(const kind of ['match','cancel','quota','conflict','leave']){
    const d=destination(),before=new Map(d.map);
    if(kind==='match') d.map.set('match','busy');
    if(kind==='cancel')d.confirm=()=>false;
    if(kind==='leave')d.current=()=>false;
    if(kind==='conflict')d.confirm=()=>{d.map.set('duel','more recent');return true;};
    if(kind==='quota')d.storage.setItem=(key,val)=>{if(key==='duel')throw new Error('quota');d.map.set(key,val);};
    if(kind==='cancel')assert.equal(await importTransfer(text,d),false);
    else await assert.rejects(importTransfer(text,d));
    if(kind==='match')before.set('match','busy');
    if(kind==='conflict')before.set('duel','more recent');
    assert.deepEqual(d.map,before);
  }
});

// One-shot selections, counter allocation and ordering all store drafts,
// but only the latter two pass through the board's sequence editor.
const draftCases=[
  {
    kind:'SELECT_CARD',
    // Thunder Dragon can fetch one or both remaining copies.
    cards:[31786629], accepted:[['1'],['1','0'],['0','1']],
    declined:[['2'],['1','1'],['0','1','2'],['-1'],[1],[]]
  },
  {
    kind:'SORT_CARD',
    // Materiactor Meltthrough lets the player order six cards.
    cards:[66059345], accepted:[[2,1],[4,3,1,5,0,2]],
    declined:[[6],[1,1],['0'],[-1]]
  },
  {
    kind:'SELECT_COUNTER',
    // Defender protects two monsters from Dark Hole. Three hosts offer
    // different capacities. Only the amounts already selected are saved.
    cards:[6061630,39910367,43422537,2525268,53129443],
    accepted:[[1,0,0],[1,1,0],[1,0,1],[2,0,0]],
    declined:[[0,0,0],[0,2,0],[1,1,1],[0,0],[1,-1,1]]
  }
];
for(const {kind,cards,accepted,declined} of draftCases)test('import validates the pending '+kind+' draft before confirmation',async()=>{
  const {player,opponent}=playableDecks('first-formation');
  const deck=player.mainDeck.slice();
  for(const [i,code] of cards.entries())deck[i?40-i:0]=options.resolveCard(code);
  if(kind==='SELECT_CARD')for(const i of [10,20])deck[i]=options.resolveCard(cards[0]);
  let record;
  const game=new NativeDuelGame({
    onCheckpoint(){},
    onDecision(request){
      if(request.nativeKind==='SELECT_CHAIN')return null;
      if(request.nativeKind==='SELECT_EFFECTYN')return true;
      if(request.nativeKind==='SELECT_PLACE')return [request.candidates[0].uid];
      assert.equal(request.nativeKind,kind);
      record=structuredClone(game.pendingSelectionRecord);
      return accepted.at(-1);
    }
  },{
    rulesMode:'strict',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,7n,31n,92n],initialShuffleRandomUint32:()=>0
  });
  try {
    assert.ok(await game.startDuel(deck,opponent.mainDeck,[],[],{startingPlayer:'player'}),game.nativeError);
    const hand=i=>game.playerHand.find(c=>Number(c.id)===cards[i]).uid;
    if(kind==='SELECT_COUNTER'){
      assert.ok(await game.summonMonster(hand(0),0),game.nativeError);
      assert.ok(await game.activateFieldSpellFromHand(hand(1)),game.nativeError);
      assert.ok(await game.playSpellTrap(hand(2),0),game.nativeError);
      assert.ok(await game.summonMonster(hand(3),1),game.nativeError);
      assert.ok(await game.playSpellTrap(hand(4),0),game.nativeError);
    }else{
      const action=game.getAvailableActions().nativeActions.find(a=>a.kind==='SELECT_ACTIVATE' && a.cardUid===hand(0));
      assert.ok(action);
      assert.ok(await game.activateNativeAction(action.id),game.nativeError);
    }
  } finally { game.dispose(); }
  assert.ok(record);
  const valid={trace:record.trace,kind,values:accepted[0]};
  const file=selection=>encodeTransfer(encodeDuelSave({record,selection,turn:1,deck:'custom',mode:'strict',
    difficulty:'normal',match:null,clock:null,startedAt:1,savedAt:2}));
  for(const values of accepted){
    const target=destination();
    assert.ok(await importTransfer(file({...valid,values}),target));
    assert.deepEqual(readDuelSave(target.map.get('duel')).selection.values,values);
  }
  const invalid=declined.map(values=>({values}));
  invalid.push({trace:record.trace+1},{kind:'SELECT_TRIBUTE'},{name:'Thunder Dragon'});
  for(const change of invalid){
    const target=destination(),before=new Map(target.map);
    let asked=false;
    target.confirm=()=>{asked=true;return true;};
    await assert.rejects(importTransfer(file({...valid,...change}),target),JSON.stringify(change));
    assert.equal(asked,false);
    assert.deepEqual(target.map,before);
  }
});
