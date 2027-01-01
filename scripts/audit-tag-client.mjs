import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {openNativeTagSession,readTagSave} from '../src/core/native/NativeTagSession.js';
import {chooseNativeAIResponse} from '../src/core/native/NativeDuelDecisions.js';

export async function auditTagClient(){
  const {resources,coreModule,initializer}=await loadNativeAuditInputs();
  const options={resources,runtime:{coreModule,initializer},seed:[107n,211n,307n,401n]};
  const ids=['tribute-investment','three-dragons','ritual-balance','synchronization'];
  const d=await openNativeTagSession(ids,options);
  const {OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,SelectBattleCMDAction:B}=coreModule;
  const seats=[],handoffs=new Set(),counts=new Map();let saved,invalidRejected=false,staleRejected=false,restored=false,attacks=0;
  try{
    assert.deepEqual(d.snapshot().teams.map(t=>t.lp),[16000,16000]);
    assert.equal(d.snapshot().phase,'MAIN1');
    for(let n=0;n<1900&&d.winner===null;n++){
      const p=d.prompt;assert.ok(p);
      handoffs.add(d.seat);
      assert.equal(d.snapshot().cards.some(c=>[2,64].includes(c.location)),false);
      assert.equal(d.snapshot((d.seat+1)%4).cards.some(c=>[2,64].includes(c.location)),false);
      assert.equal(d.snapshot(d.seat).cards.some(c=>c.location===2&&c.team!==(d.seat>>1)),false);
      if(p.type===M.SELECT_IDLECMD&&!seats.some(x=>x.turn===d.turn))seats.push({turn:d.turn,seat:d.seat});
      let response;
      if(p.type===M.SELECT_IDLECMD){
        // A public summon and attack exercise the shared field. No effect or
        // outcome is imposed; afterwards an ordinary deck-out ends the audit.
        const summon=d.commands.find(c=>c.response.action===I.SELECT_SUMMON);
        const battle=d.commands.find(c=>c.response.action===I.TO_BP);
        const quota=(counts.get(d.turn)||0)<1;
        response=quota&&summon?summon.response:attacks<4&&battle?battle.response:d.commands.find(c=>c.response.action===I.TO_EP)?.response;
        if(quota&&summon)counts.set(d.turn,1);
      }else if(p.type===M.SELECT_BATTLECMD){
        const attack=attacks<4?d.commands.find(c=>c.response.action===B.SELECT_BATTLE):null;
        response=attack?.response??d.commands.find(c=>c.response.action===B.TO_EP)?.response;
        if(attack)attacks++;
      }else response=chooseNativeAIResponse(p,{constants:coreModule,metadata:resources.metadata,side:'opponent'});
      assert.ok(response,'Legal native answer for '+M[p.type]);
      const serial=d.serial;
      if(!invalidRejected)invalidRejected=!d.respond({type:999},serial);
      if(!staleRejected)staleRejected=!d.respond(response,serial-1);
      assert.equal(d.respond(response,serial),true);
      if(!saved&&d.turn>=9){
        saved=d.export();
        const r=await openNativeTagSession(null,{...options,record:readTagSave(saved)});
        try{assert.deepEqual(r.snapshot(r.seat),d.snapshot(d.seat));restored=true;}finally{r.close();}
      }
    }
    assert.notEqual(d.winner,null,'A real native win must finish the audit');
    assert.deepEqual(seats.slice(0,4).map(x=>x.seat),[0,2,1,3]);
    assert.equal(handoffs.size,4);assert.ok(restored&&invalidRejected&&staleRejected);
    const corrupt=readTagSave(saved);corrupt.trace^=1;
    await assert.rejects(openNativeTagSession(null,{...options,record:corrupt}));
    const invalidHashes=[undefined,null,-1,0x100000000,1.3,'100'];
    for(const prompt of invalidHashes){
      const incomplete=readTagSave(saved);
      if(prompt===undefined)delete incomplete.steps[0].prompt;else incomplete.steps[0].prompt=prompt;
      await assert.rejects(openNativeTagSession(null,{...options,record:incomplete}));
    }
    return {engine:'ocgcore-wasm',format:'EDOPro shared-field Tag, not current official four-field Tag',
      nativeWinner:d.winner,nativeReason:d.reason,turns:d.turn,humanResponses:d.record.steps.length,automaticPasses:d.automaticPasses,
      firstFourTurns:seats.slice(0,4),fourParticipants:handoffs.size,swaps:d.swaps.length,attackDeclarations:attacks,
      privateHandsMasked:true,invalidRejected,staleRejected,restored,corruptRejected:true,incompleteStepRejected:true,invalidPromptHashesRejected:invalidHashes.length,errors:d.runtime.errors};
  }finally{d.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await auditTagClient(),null,2));
