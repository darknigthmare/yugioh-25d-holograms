import assert from 'node:assert/strict';
import { BoxGeometry, Scene, SphereGeometry, Vector3 } from 'three';
import { createCeremony } from '../src/ui/StarCityCeremony.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { play } from './audit-star-signatures.mjs';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { isSupportedNativeCatalogueCard } from '../src/core/native/NativeCardCatalogue.js';
import { getContinuousFieldSpellStatModifier } from '../src/core/ClassicFieldSpellEffects.js';
import { validateCustomDeck } from '../src/ui/DeckBuilderRules.js';
import { allLoadouts, allVenues, beaten, canPlay, ceremonyArchive, circuitRevision, cityEntry,
  encodeCircuit, encounterId, gate, hasFinish, playableDecks, readCircuit, techniques,
  unlocked, valleyVenues, venueDecks } from '../src/content/StarCircuit.js';
import { resolveDuelSave } from '../src/ui/DuelResume.js';
import { encodeTransfer, readTransfer, verifyTransfer } from '../src/ui/DuelTransfer.js';

export async function duelHarness(venues){
  const inputs=await loadNativeAuditInputs();
  const {resources,coreModule,initializer}=inputs;
  const options={native:true,format:'TCG',...createTcgFormatPolicy(resources),
    isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s)};
  const core=await coreModule.default({...initializer,sync:true});
  const decks=[];
  for(const v of venues){
    const checked=[];
    for(const [deck] of allLoadouts){
      const id=encounterId(v,deck);
      const entry=cityEntry(id);
      const {player,opponent}=playableDecks(id);
      assert.equal(entry.venue,v);
      if(v.valley||v.terrain){
        assert.equal(entry.aiDifficulty,'hard');
        assert.equal(opponent.mainDeck.filter(c=>c.id===(v.terrain||v.valley).id).length,3);
        assert.equal(opponent.extraDeck.length,0);
      }
      for(const [side,list] of Object.entries({player,opponent})){
        assert.equal(list.mainDeck.length,40);
        assert.deepEqual(list.mainDeck.map(c=>c.id),entry[side+'Deck']);
        assert.deepEqual(list.extraDeck.map(c=>c.id),entry[side+'ExtraDeck']);
        const validation=validateCustomDeck(list,'strict',options);
        assert.equal(validation.valid,true,id+' '+validation.message);
      }
      checked.push(deck);
    }
    decks.push({field:(v.terrain||v.valley)?.id,opponent:v.opponent.opponentName,cards:v.opponent.opponentDeck,checked});
  }
  return {decks,playRound:(state,venue,plan)=>playRound(inputs,core,options,state,venue,plan)};
}

function standings(s){
  const {stars,fragments,semi,champion,restarts,seals,discoveries,dawn,sluice}=s;
  return {stars,fragments,semi,champion,restarts,seals,discoveries,dawn,sluice,
    main:allVenues.map(v=>[beaten(s,v),unlocked(s,v)])};
}

// Read both the original and the restored native game. A card merely in
// the deck, set on the field or in a negated Chain is not an activation.
function observeDuel(entry,coreModule,log){
  const {OcgMessageType:M,OcgLocation:L}=coreModule;
  const decks=playableDecks(entry.id);
  const known=new Set(Object.values(decks).flatMap(d=>[...d.mainDeck,...d.extraDeck].map(c=>Number(c.id))));
  const fieldId=Number((entry.venue.terrain||entry.venue.valley)?.id);
  return (game,messages,stage)=>{
    const ai=game.controllerForSide('opponent');
    if(fieldId){
      const active=game.opponentFieldSpell;
      assert.equal(active?.id,fieldId);
      assert.equal(active?.active,true);
      assert.equal(active.fieldActivationState,'resolved');
      assert.equal(active.nativeRef.controller,ai);
      assert.equal(active.nativeRef.sequence,5);
    }
    const activations=[];
    const plays=[];
    for(const [i,m] of messages.entries()){
      if(![M.SUMMONING,M.SPSUMMONING,M.FLIPSUMMONING,M.CHAINING].includes(m.type))continue;
      assert.ok(known.has(m.code),'Card outside the mission Decks '+m.code);
      plays.push([m.type,m.controller,m.code]);
      if(m.type!==M.CHAINING||m.code!==fieldId)continue;
      assert.deepEqual([m.controller,m.location,m.sequence],[ai,L.SZONE,5]);
      assert.ok(messages.slice(0,i).some(e=>e.type===M.MOVE&&e.card===fieldId&&e.from.location===L.HAND&&
        e.from.controller===ai&&e.to.controller===ai&&e.to.location===L.SZONE&&e.to.sequence===5));
      const end=messages.findIndex((e,n)=>n>i&&e.type===M.CHAIN_END);
      assert.ok(end>i);
      const chain=messages.slice(i+1,end);
      assert.ok(chain.some(e=>e.type===M.CHAIN_SOLVED&&e.chain_size===m.chain_size));
      assert.ok(!chain.some(e=>[M.CHAIN_NEGATED,M.CHAIN_DISABLED].includes(e.type)&&e.chain_size===m.chain_size));
      activations.push(i);
    }
    if(fieldId)assert.ok(activations.length);
    const stats=[];
    if(fieldId)for(const side of ['player','opponent'])for(const {card} of game.getMonsterEntries(side)){
      // Effect Monsters may have a separate, non-field ATK adjustment.
      if(card.isSetFaceDown||card.isEffectMonster||card.isLinkMonster)continue;
      const {atk,def}=getContinuousFieldSpellStatModifier(card,fieldId);
      assert.equal(card.currentAtk,Math.max(0,card.baseAtk+atk),card.name);
      assert.equal(card.currentDef,Math.max(0,card.baseDef+def),card.name);
      stats.push({side,id:card.id,atk:card.currentAtk,def:card.currentDef,bonus:atk});
    }
    log[stage]={activations,plays,stats,opponentLP:game.opponentLP};
  };
}

async function playRound(inputs,core,options,state,venue,plan){
  const [deck,type,target,,seed]=plan;
  const id=encounterId(venue,deck);
  const entry=cityEntry(id);
  const rematch=beaten(state,venue);
  const round=state.history.length;
  const ticket={id,stake:0,round,resultId:(venue.valley?'valley-':'rematch-')+round,revision:circuitRevision(state)};
  assert.equal(venueDecks(state,venue).length,rematch||venue.heat||venue.flight||venue.locator||venue.riding||venue.shadow||venue.soul||venue.battleCity?6:3);
  assert.ok(canPlay(state,entry,ticket));
  assert.ok(!canPlay(state,entry,{...ticket,stake:1}));
  if(!venue.heat?.island&&!venue.battleCity&&!venue.soul){
    state.spot=gate(venue);
  if(!venue.flight&&!venue.locator&&!venue.riding&&!venue.shadow&&!venue.soul&&!venue.battleCity)state.deck=deck;
  }
  const prior=encodeCircuit(state);
  const original={},replayed={};
  const suspend=await play(inputs,core,state,ticket,plan,'suspend',null,observeDuel(entry,inputs.coreModule,original));
  assert.equal(encodeCircuit(state),prior);
  const bundle=readTransfer(encodeTransfer(suspend.text,{circuit:state}));
  assert.equal(bundle.kind,'city');
  assert.deepEqual(bundle.saved.campaign,ticket);
  assert.equal(resolveDuelSave(bundle.saved,null,null,bundle.circuit).mission,entry);
  await verifyTransfer(bundle,inputs.resources,options);
  assert.equal(encodeCircuit(bundle.circuit),prior);
  const restored=bundle.circuit;
  const result=await play(inputs,core,restored,ticket,plan,'win',bundle.saved,observeDuel(entry,inputs.coreModule,replayed));
  assert.deepEqual(original.checkpoint,replayed.checkpoint);
  assert.deepEqual(result.field,suspend.field);
  assert.deepEqual(result.before,suspend.before);
  assert.equal(result.facts[techniques[deck].stat],1);
  assert.throws(()=>resolveDuelSave(bundle.saved,null,null,restored));
  const next=readCircuit(encodeCircuit(restored));
  assert.deepEqual(next,restored);
  const expected=standings(state);
  if(venue.site&&!venue.heat&&!venue.locator)expected.main[venue.index]=[true,true];
  assert.deepEqual(standings(next),expected);
  assert.deepEqual(next.history.slice(0,-1),state.history);
  assert.equal(next.history.at(-1).signature,1);
  assert.equal(next.lastGain,0);
  assert.ok(beaten(next,venue));
  assert.ok(hasFinish(next,deck));
  assert.equal(venueDecks(next,venue).length,6);
  const recent=ceremonyArchive(next)[0];
  assert.equal(recent.venue,venue);
  assert.equal(recent.gain,0);
  assert.equal(recent.summary,result.summary);
  const {plays,activations}=replayed.result;
  return {next,row:{id,field:(venue.terrain||venue.valley)?.id,rematch,seed,type,target,first:entry.firstPlayerId,
    steps:result.steps.length,replayed:bundle.saved.record.steps.length,winner:result.winner,reason:result.reason,
    playerLP:result.facts.playerLP,opponentLP:replayed.result.opponentLP,turns:result.facts.turnCount,stars:next.stars,activations:activations.length,
    cards:[...new Set(plays.map(p=>p[2]))],stats:[...original.checkpoint.stats,...replayed.result.stats]}};
}

export function ceremonies(state){
  const archive=ceremonyArchive(state).reverse();
  assert.equal(archive.length,state.history.length);
  const scene=new Scene(),eye=new Vector3(),aim=new Vector3();
  const geometry={box:new BoxGeometry(),star:new SphereGeometry(),orb:new SphereGeometry()};
  const {update,slots,stones,cup,glove,wearable}=createCeremony(geometry,state,scene);
  const won=new Set();
  for(const [index,memory] of archive.entries()){
    const item=state.history[index],{venue}=cityEntry(item.id);
    assert.equal(memory.venue,venue);
    assert.equal(memory.round,index+1);
    won.add(venue.index);
    const badges=valleyVenues.map(v=>won.has(v.index));
    assert.deepEqual(memory.badges,badges);
    assert.equal(memory.finish,item.finish);
    for(const reduced of [true,false]){
      assert.ok(update('film',{...venue,memory},4,4,reduced,eye,aim,1.6));
      assert.equal(cup.visible,venue.index===7);
      assert.equal(glove.visible,!cup.visible);
      for(const model of [glove,wearable]){
        const visible=m=>model.children[glove.children.indexOf(m)];
        assert.deepEqual(stones.map(stone=>visible(stone).visible),badges);
        assert.equal(slots.filter(({slot})=>visible(slot).material.isMeshBasicMaterial).length,memory.stars);
        const emblems=model.children.filter(m=>m.visible&&m.name);
        assert.ok(emblems.length&&emblems.every(m=>m.name===item.finish));
      }
    }
  }
  assert.ok(won.size>=6);
  return archive.length;
}
