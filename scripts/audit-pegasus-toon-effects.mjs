// Prepared public positions test real Lua effects. They are separate from
// the three forty-card, normally shuffled complete Duel fixtures.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {NativeDuelGame} from '../src/core/native/NativeDuelGame.js';
const world=15259703,mermaid=65458948,blueToon=53183600,stone=13039848,vorse=14898066,mst=5318639,relinquished=64631466,ritual=41426869,idol=27125110,restrict=63519819,poly=24094653;
const team={startingDrawCount:0,drawCountPerTurn:0};
function decision(game,request,C,options={}){
 const p=game.pendingNativeDecision,M=C.OcgMessageType;
 if(p.type===M.SELECT_CHAIN)return p.forced?0:null;
 if(p.type===M.SELECT_EFFECTYN||p.type===M.SELECT_YESNO)return false;
 if(p.type===M.SELECT_UNSELECT_CARD)return p.can_finish?null:0;
 if(request.multiple){
  if(options.target&&p.type===M.SELECT_CARD){const n=p.selects.findIndex(r=>r.code===options.target);if(n>=0)return [request.candidates[n].uid];}
  const n=Math.min(request.candidates.length,16);
  for(let mask=0;mask<2**n;mask++){
   const ids=request.candidates.slice(0,n).filter((_,i)=>mask&(1<<i)).map(c=>c.uid);
   if(ids.length<(request.minimum||0)||ids.length>(request.maximum??n))continue;
   if(!request.validateSelection||request.validateSelection(ids))return ids;
  }
  throw new Error('No legal fixture choice '+request.nativeKind);
 }
 return request.choices?.[0]?.value??0;
}
async function fixture(inputs,core,cards,run,options={}){
 const {resources,coreModule:C}=inputs,L=C.OcgLocation,M=C.OcgMessageType,messages=[];
 const game=new NativeDuelGame({onDecision:r=>decision(game,r,C,options)},{rulesMode:'strict',nativeResources:resources,aiDifficulty:'hard',aiDelay:0,seed:[1n,2n,3n,4n],teams:[team,team],validateDeck:()=>({valid:true,issues:[]}),runtimeOptions:{coreModule:C,createCore:()=>core,onMessages:batch=>messages.push(...batch)}});
 try{
  assert.ok(await game.initDecks([{id:vorse}],[{id:vorse}],[],[],{startingPlayer:'opponent'}));
  for(const [code,side,location,sequence=0,position=1] of cards)game.runtime.addCard({code,controller:game.controllerForSide(side),location:L[location],sequence,position});
  assert.ok(await game.start(),game.nativeError);assert.equal(game.turnCount,2);
  const action=(code,kind)=>game.getAvailableActions().nativeActions.find(a=>a.card?.id===code&&a.kind===kind);
  const play=async(code,kind)=>{const a=action(code,kind);assert.ok(a,'Unavailable fixture action '+code+' '+kind);assert.ok(await game.activateNativeAction(a.id),game.nativeError);};
  const result=await run({game,messages,C,action,play});
  assert.equal(game.nativeError,null);assert.deepEqual(game.runtime.errors,[]);assert.ok(!messages.some(m=>m.type===M.RETRY));return result;
 }finally{game.dispose();}
}
export async function auditPegasusEffects(){
 const inputs=await loadNativeAuditInputs(),core=await inputs.coreModule.default({...inputs.initializer,sync:true}),rows=[];
 for(const blocking of [false,true])rows.push(await fixture(inputs,core,[[world,'player','HAND'],[mermaid,'player','HAND'],[vorse,'player','HAND'],[stone,'opponent','MZONE',0,4],...(blocking?[[blueToon,'opponent','MZONE',1,4]]:[])],async({game,action,play,messages,C})=>{
  assert.equal(action(mermaid,'SELECT_SPECIAL_SUMMON'),undefined);
  await play(world,'SELECT_ACTIVATE');assert.equal(game.playerLP,7000);
  await play(mermaid,'SELECT_SPECIAL_SUMMON');await play(vorse,'SELECT_SUMMON');
  const toon=game.getMonsterEntries('player').find(e=>e.card.id===mermaid),normal=game.getMonsterEntries('player').find(e=>e.card.id===vorse);
  assert.ok(toon&&normal);assert.ok(await game.changePhase('battle'));
  assert.ok(!game.getAvailableActions().attackCardUids.includes(toon.card.uid));assert.ok(game.getAvailableActions().attackCardUids.includes(normal.card.uid));
  assert.ok(await game.changePhase('end'));assert.ok(await game.changePhase('battle'));
  const allowed=game.getAvailableActions();assert.ok(allowed.attackCardUids.includes(toon.card.uid));
  assert.equal(allowed.directAttackCardUids.includes(toon.card.uid),!blocking);
  if(!blocking){assert.ok(await game.executeAttack(toon,null));assert.equal(game.playerLP,6500);assert.equal(game.opponentLP,6600);assert.ok(game.opponentMonsters.some(c=>c?.id===stone));}
  assert.ok(messages.some(m=>m.type===C.OcgMessageType.CHAINING&&m.code===world));
  return {name:blocking?'opposing-toon-blocks-direct':'world-condition-delay-direct-and-cost',passed:true,playerLP:game.playerLP,opponentLP:game.opponentLP};
 }));
 rows.push(await fixture(inputs,core,[[world,'player','HAND'],[mermaid,'player','HAND'],[mst,'player','HAND']],async({game,play})=>{
  await play(world,'SELECT_ACTIVATE');await play(mermaid,'SELECT_SPECIAL_SUMMON');assert.ok(game.playerMonsters.some(c=>c?.id===mermaid));await play(mst,'SELECT_ACTIVATE');assert.ok(!game.playerMonsters.some(c=>c?.id===mermaid));assert.ok(game.playerGraveyard.some(c=>c.id===mermaid));return {name:'world-destruction-destroys-original-toon',passed:true};
 },{target:world}));
 rows.push(await fixture(inputs,core,[[relinquished,'player','HAND'],[ritual,'player','HAND'],[59383041,'player','HAND'],[vorse,'opponent','MZONE',0,4]],async({game,play,messages,C})=>{
  await play(ritual,'SELECT_ACTIVATE');let card=game.playerMonsters.find(c=>c?.id===relinquished);assert.ok(card);assert.ok(game.playerGraveyard.some(c=>c.id===59383041));await play(relinquished,'SELECT_ACTIVATE');card=game.playerMonsters.find(c=>c?.id===relinquished);assert.equal(card.getAtk(),1900);assert.ok(!game.opponentMonsters.some(Boolean));assert.ok(messages.some(m=>m.type===C.OcgMessageType.SPSUMMONING&&m.code===relinquished));return {name:'relinquished-ritual-material-and-absorption',passed:true,atk:card.getAtk()};
 }));
 for(const material of [false,true])rows.push(await fixture(inputs,core,[[poly,'player','HAND'],[relinquished,'player','HAND'],[restrict,'player','EXTRA'],[vorse,'player','MZONE'],[stone,'opponent','MZONE',0,4],...(material?[[idol,'player','HAND']]:[])],async({game,action,play,messages,C})=>{
  if(!material){assert.equal(action(poly,'SELECT_ACTIVATE'),undefined);return {name:'fusion-rejects-missing-idol',passed:true};}
  await play(poly,'SELECT_ACTIVATE');let card=game.getMonsterEntries('player').find(e=>e.card.id===restrict)?.card;assert.ok(card);assert.ok(game.playerGraveyard.some(c=>c.id===idol)&&game.playerGraveyard.some(c=>c.id===relinquished));await play(restrict,'SELECT_ACTIVATE');card=game.getMonsterEntries('player').find(e=>e.card.id===restrict)?.card;assert.equal(card.getAtk(),1300);assert.ok(await game.changePhase('battle'));const actions=game.getAvailableActions();assert.ok(actions.attackCardUids.includes(card.uid));assert.ok(!actions.attackCardUids.includes(game.playerMonsters.find(c=>c?.id===vorse).uid));assert.ok(messages.some(m=>m.type===C.OcgMessageType.SPSUMMONING&&m.code===restrict));return {name:'fusion-exact-materials-absorption-and-attack-lock',passed:true,atk:card.getAtk()};
 }));
 return {engine:'ocgcore-wasm',preparedPublicPositions:true,rows};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await auditPegasusEffects(),null,2));
