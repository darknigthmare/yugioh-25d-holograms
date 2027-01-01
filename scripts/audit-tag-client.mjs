import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeDuelRuntime} from '../src/core/native/NativeDuelRuntime.js';
import {openNativeTagSession,readTagSave,tagSeatName} from '../src/core/native/NativeTagSession.js';
import {chooseNativeAIResponse} from '../src/core/native/NativeDuelDecisions.js';

export async function auditTagClient(){
  const {resources,coreModule,initializer}=await loadNativeAuditInputs();
  const options={resources,runtime:{coreModule,initializer},seed:[107n,211n,307n,401n],randomUint32:()=>0x12345678};
  const ids=['tribute-investment','three-dragons','ritual-balance','synchronization'];
  // https://www.yugioh-card.com/en/play/tagduel/ requires a field per
  // duelist, and a response opportunity for either opposing duelist.
  // Probe the supported API before adding the four independent Decks.
  const probe=await createNativeDuelRuntime({...resources,coreModule,initializer});
  const {OcgLocation:L,OcgPosition:P}=coreModule;
  const secondaryUnsupportedLocations=[L.HAND,L.MZONE,L.SZONE,L.GRAVE,L.REMOVED];
  try{
    for(const seat of [2,3])assert.throws(()=>probe.addCard({controller:seat,team:seat>>1,
      code:89631139,location:coreModule.OcgLocation.DECK}),/team\/controller must be 0 or 1/);
    // Bypass only the JS secondary-duelist guard with valid native team IDs.
    // OCG_DuelNewCard silently drops this card: duelist is not a field owner.
    const secondary={code:89631139,controller:0,team:0,duelist:1,location:L.MZONE,sequence:0,position:P.FACEUP_ATTACK};
    probe.core.duelNewCard(probe.handle,secondary);
    assert.equal(probe.queryCount(0,L.MZONE),0,'The raw WASM has no secondary field');
    probe.addCard({...secondary,duelist:0});
    assert.equal(probe.queryCount(0,L.MZONE),1,'A primary field accepts the same monster');
    for(const location of secondaryUnsupportedLocations){
      assert.throws(()=>probe.addCard({...secondary,location}),/Secondary native duelists support only/);
    }
    assert.throws(()=>probe.addCard({...secondary,location:L.DECK,controller:1}),/Secondary native duelists support only/);
    probe.addCard({...secondary,location:L.DECK});
    probe.addCard({...secondary,code:60800381,location:L.EXTRA});
    assert.deepEqual([2,3].map(controller=>probe.queryCount(controller,L.MZONE)),[0,0]);
  }finally{probe.close();}
  const d=await openNativeTagSession(ids,options);
  const {OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,SelectBattleCMDAction:B}=coreModule;
  const seats=[],handoffs=new Set(),counts=new Map();let saved,invalidRejected=false,staleRejected=false,restored=false,attacks=0,firstBattlePhaseOfferedTurn=null;
  try{
    const fieldControllers=d.runtime.queryField().players.length;
    assert.equal(fieldControllers,2);
    const promptPlayers=new Set();
    assert.deepEqual(d.snapshot().teams.map(t=>t.lp),[16000,16000]);
    assert.equal(d.snapshot().phase,'MAIN1');
    for(let n=0;n<1900&&d.winner===null;n++){
      const p=d.prompt;assert.ok(p);
      promptPlayers.add(p.player);handoffs.add(d.seat);
      assert.equal(d.snapshot().cards.some(c=>[2,64].includes(c.location)),false);
      assert.equal(d.snapshot((d.seat+1)%4).cards.some(c=>[2,64].includes(c.location)),false);
      assert.equal(d.snapshot(d.seat).cards.some(c=>c.location===2&&c.team!==(d.seat>>1)),false);
      if(p.type===M.SELECT_IDLECMD&&!seats.some(x=>x.turn===d.turn)){
        const journal=d.snapshot().events.findLast(line=>line.startsWith('Tour '+d.turn+' · '));
        assert.equal(journal,'Tour '+d.turn+' · '+tagSeatName(d.seat),'The journal must identify the participant after the native swap');
        seats.push({turn:d.turn,seat:d.seat});
      }
      let response;
      if(p.type===M.SELECT_IDLECMD){
        if(p.to_bp&&firstBattlePhaseOfferedTurn===null)firstBattlePhaseOfferedTurn=d.turn;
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
    assert.deepEqual([...promptPlayers].sort(),[0,1]);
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
      fieldControllers,promptPlayers:[...promptPlayers].sort(),rejectedControllers:[2,3],officialFourFieldTag:false,
      rawSecondaryFieldIgnored:true,secondaryUnsupportedLocationsRejected:secondaryUnsupportedLocations,secondaryForeignControllerRejected:true,
      nativeWinner:d.winner,nativeReason:d.reason,turns:d.turn,humanResponses:d.record.steps.length,automaticPasses:d.automaticPasses,firstBattlePhaseOfferedTurn,
      firstFourTurns:seats.slice(0,4),journalParticipantVerifiedTurns:seats.length,fourParticipants:handoffs.size,swaps:d.swaps.length,attackDeclarations:attacks,
      privateHandsMasked:true,invalidRejected,staleRejected,restored,corruptRejected:true,incompleteStepRejected:true,invalidPromptHashesRejected:invalidHashes.length,errors:d.runtime.errors};
  }finally{d.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await auditTagClient(),null,2));
