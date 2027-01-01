import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {soulEncounters,hearSoulCard,freshSoulCards,recordHeartProof,parseSoulCards,reconcileSoulCards} from '../src/content/SoulCards.js';
import {workshops} from '../src/content/StarWorkshops.js';
import {openWorkshop} from '../src/core/native/NativeWorkshop.js';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {gestures} from './audit-star-workshops.mjs';
export async function auditSoulHearts(){
 const {resources,coreModule,initializer}=await loadNativeAuditInputs();
 const core=await coreModule.default({...initializer,sync:true});
 const setup={resources,runtime:{coreModule,createCore:()=>core}},rows=[];
 let saved=freshSoulCards();
 for(const captive of soulEncounters){
  const lesson=workshops.find(w=>w.id===captive.lessonId),seq=gestures[workshops.indexOf(lesson)];
  assert.ok(lesson&&seq);
  for(const replay of [false,true]){
   const x=await openWorkshop(lesson,setup);
   try{
    const keys=replay?saved.proofs[captive.id]:seq;
    for(const key of keys){
     assert.equal(x.snapshot().confirmed,false);
     assert.equal(x.play(key),true,captive.id+' '+key);
    }
    const frame=x.snapshot();assert.equal(frame.kind,'won');assert.equal(frame.confirmed,true);
    const target=frame.cards.find(c=>c.zone==='field'&&c.code===Number(lesson.target.id));assert.ok(target);assert.ok(!target.faceDown);
    if(!replay){saved=recordHeartProof(hearSoulCard(saved,captive.id),captive.id,x.history());rows.push({id:captive.id,lesson:lesson.id,gestures:seq.length,target:lesson.target.name,zone:target.index,confirmed:true});}
   }finally{x.close();}
  }
 }
 assert.equal(parseSoulCards({format:'ygo-soul-cards',version:1,...saved})!==null,true);
 assert.deepEqual(reconcileSoulCards(saved,[]).rescued,[]);
 return {rows,proofReplays:3,nativeInvocations:6,rescuedByTraining:0};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await auditSoulHearts(),null,2));
