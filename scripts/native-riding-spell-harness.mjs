import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {loadNativeRidingResources} from '../src/core/native/NativeRidingAssets.js';
import {createNativeRidingRuntime,nativeRidingProfile,nativeRidingCounters} from '../src/core/native/NativeRidingFormat.js';
import {chooseNativeAIResponse,validateNativeDuelResponse} from '../src/core/native/NativeDuelDecisions.js';
import {createNativeDuelRuntime} from '../src/core/native/NativeDuelRuntime.js';
import {encodeReplay} from '../src/core/native/NativeDuelReplay.js';

export async function nativeRidingSpellHarness(){
  const inputs=await loadNativeAuditInputs(),fetch=async u=>new Response(await readFile(new URL('../public'+u,import.meta.url),'utf8'));
  const resources=await loadNativeRidingResources({nativeResources:inputs.resources,fetch});
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true}),C=inputs.coreModule;
  const {OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q,OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,SelectBattleCMDAction:B}=C;
  const flags=Object.values(Q).reduce((a,b)=>a|b,0);
  async function create({format=2,playerDeck,enemyDeck,hand=[],opponentHand=[],own=[],enemy=[],grave=[],opponentGrave=[],extra=[],opponentExtra=[],traps=[],opponentTraps=[],lp=[20000,20000]}={}){
    const pool=format==='tcg'?inputs.resources:resources;
    const runtimeOptions={coreModule:C,initializer:inputs.initializer,createCore:()=>core,
      cards:pool.cards,scripts:pool.scripts,seed:[1n,2n,3n,4n],
      team1:{startingLP:lp[0],startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:lp[1],startingDrawCount:0,drawCountPerTurn:0}};
    // Initial positions consume real copies from each loan. No duplicate is
    // inserted to manufacture a target or an extra Synchro material.
    const remaining=(deck,prepared)=>{
      if(!deck)return Array(40).fill(89631139);
      const rest=[...deck.main];
      for(const row of prepared){
        const code=row.code??row,i=rest.indexOf(code);
        assert.ok(i>=0,'Missing card '+code+' in '+deck.name);
        rest.splice(i,1);
      }
      return rest;
    };
    const decks=[remaining(playerDeck,[...hand,...own,...grave,...traps]),
      remaining(enemyDeck,[...opponentHand,...enemy,...opponentGrave,...opponentTraps])];
    const r=format==='tcg'?await createNativeDuelRuntime(runtimeOptions):
      await createNativeRidingRuntime(runtimeOptions,nativeRidingProfile(format));
    const events=[],prompts=[],responses=[],decisions=[];let prompt,turn=0,phase;
    const respond=response=>{responses.push(structuredClone(response));decisions.push({prompt:structuredClone(prompt),response:structuredClone(response)});r.respond(response);};
    const put=(list,controller,location,position)=>list.forEach((v,sequence)=>r.addCard({controller,code:typeof v==='number'?v:v.code,location,sequence,position,...(typeof v==='object'?v:{})}));
    for(const controller of [0,1])put(decks[controller],controller,L.DECK,P.FACEDOWN_DEFENSE);
    for(const [list,controller,location,position] of [[hand,0,L.HAND,P.FACEDOWN_DEFENSE],[opponentHand,1,L.HAND,P.FACEDOWN_DEFENSE],
      [own,0,L.MZONE,P.FACEUP_ATTACK],[enemy,1,L.MZONE,P.FACEUP_ATTACK],[grave,0,L.GRAVE,P.FACEUP_ATTACK],
      [opponentGrave,1,L.GRAVE,P.FACEUP_ATTACK],[playerDeck?.extra??extra,0,L.EXTRA,P.FACEDOWN_DEFENSE],[enemyDeck?.extra??opponentExtra,1,L.EXTRA,P.FACEDOWN_DEFENSE],
      [traps,0,L.SZONE,P.FACEDOWN_DEFENSE],[opponentTraps,1,L.SZONE,P.FACEDOWN_DEFENSE]])put(list,controller,location,position);
    r.start();
    function advance(select){
      for(let n=0;n<200;n++){
        const batch=r.advance();events.push(...batch.messages);
        for(const m of batch.messages){if(m.type===M.NEW_TURN)turn++;if(m.type===M.NEW_PHASE)phase=m.phase;}
        prompt=batch.prompt;
        if(prompt?.type===M.SELECT_IDLECMD||prompt?.type===M.SELECT_BATTLECMD)return prompt;
        assert.ok(prompt,'Scenario ended before a command');prompts.push(structuredClone(prompt));
        const response=select?.(prompt)??(prompt.type===M.SELECT_CHAIN&&!prompt.forced?{type:R.SELECT_CHAIN,index:null}:
          prompt.type===M.SELECT_EFFECTYN?{type:R.SELECT_EFFECTYN,yes:false}:
          chooseNativeAIResponse(prompt,{constants:C,metadata:pool.metadata,cardReader:r.options.cardReader}));
        assert.ok(response,'A native legal response is required');respond(response);
      }
      assert.fail('Native decision budget');
    }
    function command(action,index=null,select){respond({type:prompt.type===M.SELECT_IDLECMD?R.SELECT_IDLECMD:R.SELECT_BATTLECMD,action,index});return advance(select);}
    const counts=()=>nativeRidingCounters(r)?.map(c=>c.count);
    const pass=()=>command(prompt.type===M.SELECT_IDLECMD?I.TO_EP:B.TO_EP);
    function until(count,controller=0){for(let n=0;n<40;n++){if(prompt.type===M.SELECT_IDLECMD&&prompt.player===controller&&counts()[controller]>=count)return;pass();}assert.fail('Counter budget');}
    function cast(code,{controller=prompt.player,select,description}={}){
      assert.equal(prompt.player,controller);
      const index=prompt.activates.findIndex(c=>c.code===code&&(description==null||c.description===(BigInt(code)<<20n|BigInt(description))));
      assert.ok(index>=0,'Native activation absent '+code+' at '+counts());return command(I.SELECT_ACTIVATE,index,select);
    }
    const selectCard=(controller,location,code)=>(p)=>{
      if(p.type!==M.SELECT_CARD)return null;
      const i=p.selects.findIndex(c=>c.controller===controller&&c.location===location&&(code==null||c.code===code));
      return i<0?null:{type:R.SELECT_CARD,indicies:[i]};
    };
    const cards=(controller,location)=>r.queryLocation({controller,location,flags}).filter(c=>c?.code);
    const monster=(controller=0,sequence=0)=>r.queryCard({controller,location:L.MZONE,sequence,flags});
    const life=()=>r.queryField().players.map(p=>p.lp);
    const battle=()=>command(I.TO_BP);
    const main2=()=>command(B.TO_M2);
    const attack=(index=0,select)=>command(B.SELECT_BATTLE,index,select);
    const synchro=code=>{const i=prompt.special_summons.findIndex(c=>c.code===code);assert.ok(i>=0,'Synchro absent '+code);return command(I.SELECT_SPECIAL_SUMMON,i);};
    function replay(record){
      // create() advances to the first selectable command. A loaded Trap
      // or hand effect can already have opened optional chains before then.
      assert.deepEqual(record.slice(0,decisions.length),decisions);
      for(const decision of record.slice(decisions.length)){
        const response=decision.response??decision;
        if(decision.prompt)assert.equal(encodeReplay(prompt),encodeReplay(decision.prompt),'Native replay prompt diverged');
        if(![M.SELECT_IDLECMD,M.SELECT_BATTLECMD].includes(prompt.type))assert.ok(validateNativeDuelResponse(prompt,response,{constants:C,metadata:pool.metadata,cardReader:r.options.cardReader}));
        respond(response);let batch;
        do{
          batch=r.advance();events.push(...batch.messages);
          for(const m of batch.messages){if(m.type===M.NEW_TURN)turn++;if(m.type===M.NEW_PHASE)phase=m.phase;}
          prompt=batch.prompt;
        }while(!prompt&&batch.status===C.OcgProcessResult.CONTINUE);
        assert.ok(prompt,'Replay ended before its recorded boundary');
      }
    }
    advance();
    return {r,events,prompts,responses,decisions,respond,replay,counts,pass,until,cast,selectCard,cards,monster,life,battle,main2,attack,synchro,advance,
      get prompt(){return prompt;},get turn(){return turn;},get phase(){return phase;},close(){r.close();}};
  }
  return {create,resources,C,L,P,Q,M,R,I,B};
}
