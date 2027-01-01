import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {NativeDuelGame,NATIVE_TCG_DUEL_FLAGS} from '../src/core/native/NativeDuelGame.js';
import {buildMissionDecks} from '../src/content/SoloCampaign.js';
import {buildPegasusToonDeck,pegasusToonProfiles} from '../src/content/PegasusToonDecks.js';

function answer(game,request,C){
 const p=game.pendingNativeDecision,M=C.OcgMessageType;
 if(p.type===M.SELECT_CHAIN)return p.forced?0:null;
 if(p.type===M.SELECT_EFFECTYN||p.type===M.SELECT_YESNO)return false;
 if(p.type===M.SELECT_UNSELECT_CARD)return p.can_finish?null:0;
 if(request.multiple){
  const candidates=request.candidates||[],n=Math.min(candidates.length,16);
  for(let mask=0;mask<2**n;mask++){
   const values=candidates.slice(0,n).filter((_,i)=>mask&(1<<i)).map(c=>c.uid);
   if(values.length<(request.minimum||0)||values.length>(request.maximum??n))continue;
   if(!request.validateSelection||request.validateSelection(values))return values;
  }
  throw new Error('No legal public choice '+request.nativeKind);
 }
 return request.choices?.[0]?.value??0;
}
const active=(game,kind)=>game.getAvailableActions().nativeActions.filter(a=>a.kind===kind);
const atk=a=>a.card?.currentAtk??a.card?.atk??0;
function openingWords(cards,opening,seed){
 const list=cards.map(c=>Number(c.id)),picks=opening.map((code,n)=>{const i=list.length-1-n,j=list.indexOf(code);assert.ok(j>=0&&j<=i);[list[i],list[j]]=[list[j],list[i]];return j;});
 return ()=>{if(picks.length)return picks.shift();seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
}
const openings={solomon:[15259703,65458948,91842653,53183600,65570596],mokuba:[15259703,65458948,64631466,41426869,65570596],kaiba:[15259703,65458948,24094653,64631466,27125110]};
// Regression fixtures constrain only the ordinary client-shuffle samples.
// The production Deck factory supplies neither seeds nor an opening order.
export async function playPegasus(inputs,core,id,seed=19,{opening=true}={}){
 const {resources,coreModule:C}=inputs,player=buildMissionDecks('tribute-investment').player,opponent=buildPegasusToonDeck(id),messages=[],outcomes=[];let steps=0;
 let word=seed>>>0;const random=()=>{word^=word<<13;word^=word>>>17;word^=word<<5;return word>>>0;};
 const foeWords=openingWords(opponent.mainDeck,openings[id],seed);let draws=0;
 const shuffle=()=>draws++<39||!opening?random():foeWords();
 const game=new NativeDuelGame({onDecision:r=>answer(game,r,C),onCheckpoint:record=>{steps=Math.max(steps,record.steps.length);},onGameOver:(winner,result)=>outcomes.push({winner,reason:result.reason})},{rulesMode:'strict',nativeResources:resources,aiDifficulty:'hard',aiDelay:0,seed:[1n,2n,3n,4n],initialShuffleRandomUint32:shuffle,runtimeOptions:{coreModule:C,createCore:()=>core,onMessages:batch=>messages.push(...batch)}});
 try{
  assert.equal(await game.startDuel(player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck,{startingPlayer:'opponent'}),true,game.nativeError);
  assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
  for(let step=0;step<1200&&!game.winner;step++){
   assert.equal(game.nativeError,null);const a=game.getAvailableActions();
   let action=active(game,'SELECT_SUMMON').sort((a,b)=>atk(b)-atk(a))[0];
   if(action){assert.ok(await game.activateNativeAction(action.id),game.nativeError);continue;}
   action=active(game,'SELECT_ACTIVATE')[0];if(action){assert.ok(await game.activateNativeAction(action.id),game.nativeError);continue;}
   action=active(game,'SELECT_SPELL_SET')[0];if(action){assert.ok(await game.activateNativeAction(action.id),game.nativeError);continue;}
   if(a.canBattlePhase){assert.ok(await game.changePhase('battle'),game.nativeError);continue;}
   if(a.attackCardUids.length){
    const source=game.getMonsterEntries('player').filter(e=>a.attackCardUids.includes(e.card.uid)).sort((a,b)=>b.card.getAtk()-a.card.getAtk())[0];
    const enemies=game.getMonsterEntries('opponent'),target=a.directAttackCardUids.includes(source.card.uid)?null:enemies.find(e=>e.card.isSetFaceDown)||enemies.sort((a,b)=>a.card.getAtk()-b.card.getAtk())[0]||null;
    assert.ok(await game.executeAttack(source,target),game.nativeError);continue;
   }
   if(a.canEndPhase){assert.ok(await game.changePhase('end'),game.nativeError);continue;}
   throw new Error('No public action '+game.phase);
  }
  assert.ok(game.winner,'Duel did not finish');assert.equal(outcomes.length,1);assert.deepEqual(game.runtime.errors,[]);
  const M=C.OcgMessageType;assert.ok(!messages.some(m=>m.type===M.RETRY));assert.ok(messages.some(m=>m.type===M.WIN));
  const codes=messages.filter(m=>[M.CHAINING,M.SUMMONING,M.SPSUMMONING].includes(m.type)).map(m=>m.code);
  if(opening){const ai=game.controllerForSide('opponent');assert.ok(messages.some(m=>m.type===M.CHAINING&&m.code===15259703&&m.controller===ai));assert.ok(messages.some(m=>m.type===M.SPSUMMONING&&[65458948,91842653,53183600,38369349].includes(m.code)&&m.controller===ai));const signature={mokuba:64631466,kaiba:63519819}[id];if(signature)assert.ok(messages.some(m=>m.type===M.SPSUMMONING&&m.code===signature&&m.controller===ai));}
  return {id,seed,fixtureOpening:opening,...outcomes[0],turns:game.turnCount,playerLP:game.playerLP,opponentLP:game.opponentLP,steps,played:[...new Set(codes)],toonWorldActivations:messages.filter(m=>m.type===M.CHAINING&&m.code===15259703).length};
 }finally{game.dispose();}
}
export async function auditPegasusGames({opening=true}={}){
 const inputs=await loadNativeAuditInputs(),core=await inputs.coreModule.default({...inputs.initializer,sync:true}),rows=[];
 for(const p of pegasusToonProfiles){rows.push(await playPegasus(inputs,core,p.id,19,{opening}));console.error(p.id,'completed',rows.at(-1).winner);}
 return {engine:'ocgcore-wasm',rows};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await auditPegasusGames({opening:!process.argv.includes('--unconstrained')}),null,2));
