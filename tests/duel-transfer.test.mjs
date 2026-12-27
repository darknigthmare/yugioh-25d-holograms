import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NativeDuelGame} from '../src/core/native/NativeDuelGame.js';
import {loadNativeCardResources} from '../src/core/native/NativeCardData.js';
import {createNativeTcgCardTemplate} from '../src/core/native/NativeCardCatalogue.js';
import {createTcgFormatPolicy} from '../src/core/tcg/TcgCardLegality.js';
import {createCampaignProgress} from '../src/content/SoloCampaign.js';
import {TRAVEL_KEY} from '../src/content/BeaconStory.js';
import {CIRCUIT_KEY, freshCircuit, circuitRevision, playableMission, playableDecks} from '../src/content/StarCircuit.js';
import {encodeTransfer, readTransfer, transferSnapshot, importTransfer} from '../src/ui/DuelTransfer.js';
import {encodeDuelSave, readDuelSave} from '../src/ui/DuelResume.js';
import {duelThreeSave} from '../scripts/match-duel3-fixture.mjs';
import {MatchController} from '../src/ui/MatchController.js';
import {TCGMatchClock} from '../src/ui/TCGMatchClock.js';
import {SOLO_SAVE_KEY} from '../src/ui/SoloCampaignController.js';

const resources=await loadNativeCardResources({fetch:async path=>new Response(readFileSync(new URL('../public'+path,import.meta.url)))});
const options={...createTcgFormatPolicy(resources),native:true,format:'TCG',resolveCard:id=>createNativeTcgCardTemplate(resources,id)};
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
