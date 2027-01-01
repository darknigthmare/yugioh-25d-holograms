import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {loadNativeRidingResources} from '../src/core/native/NativeRidingAssets.js';
import {nativeRidingProfile,createNativeRidingRuntime,nativeRidingCounters,validateNativeRidingDeck} from '../src/core/native/NativeRidingFormat.js';
import {NativeRidingGame} from '../src/core/native/NativeRidingGame.js';
import {chooseNativeAIResponse,nativeSelectablePlaces} from '../src/core/native/NativeDuelDecisions.js';
import {encodeReplay,decodeReplay} from '../src/core/native/NativeDuelReplay.js';
import {nativeRidingSites,freshCircuit,cityEntry,playableDecks,encounterId,venueDecks,circuitRevision} from '../src/content/StarCircuit.js';
import {encodeTransfer,readTransfer,verifyTransfer} from '../src/ui/DuelTransfer.js';
import {encodeDuelSave,readDuelSave} from '../src/ui/DuelResume.js';

const localFetch=async url=>new Response(await readFile(new URL('../public'+url,import.meta.url),'utf8'));
export async function nativeRidingAudit({checkManualSave}={}){
  const inputs=await loadNativeAuditInputs(),resources=await loadNativeRidingResources({nativeResources:inputs.resources,fetch:localFetch});
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const {OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q,OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I}=inputs.coreModule;
  const options={coreModule:inputs.coreModule,initializer:inputs.initializer,createCore:()=>core,
    cards:resources.cards,scripts:resources.scripts,seed:[1n,2n,3n,4n],
    team1:{startingLP:20000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:20000,startingDrawCount:0,drawCountPerTurn:0}};
  async function scenario(version,hand=[],monster=false){
    const runtime=await createNativeRidingRuntime(options,nativeRidingProfile(version)),messages=[];
    let prompt,turn=0;
    for(const controller of [0,1])for(let n=0;n<30;n++)runtime.addCard({controller,code:89631139,location:L.DECK,position:P.FACEDOWN_DEFENSE});
    for(const code of hand)runtime.addCard({controller:0,code,location:L.HAND,position:P.FACEDOWN_DEFENSE});
    if(monster)runtime.addCard({controller:1,code:89631139,location:L.MZONE,sequence:0,position:P.FACEUP_ATTACK});
    runtime.start();
    const ai=p=>chooseNativeAIResponse(p,{constants:runtime.constants,metadata:resources.metadata,cardReader:runtime.options.cardReader});
    function advance(select){
      for(let n=0;n<200;n++){
        const batch=runtime.advance();messages.push(...batch.messages);
        turn+=batch.messages.filter(m=>m.type===M.NEW_TURN).length;prompt=batch.prompt;
        if(prompt?.type===M.SELECT_IDLECMD)return prompt;
        assert.ok(prompt,'Fixture must reach an explicit decision');
        const response=select?.(prompt)??(prompt.type===M.SELECT_CHAIN&&!prompt.forced?{type:R.SELECT_CHAIN,index:null}:ai(prompt));
        assert.ok(response,'Fixture response required');runtime.respond(response);
      }
      assert.fail('Fixture decision budget');
    }
    const counts=()=>nativeRidingCounters(runtime).map(c=>c.count);
    const pass=()=>{runtime.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});return advance();};
    const until=count=>{for(let n=0;n<40;n++){if(counts()[0]>=count&&prompt.player===0)return;pass();}assert.fail('Counter progression budget');};
    const cast=(code,effect,select)=>{
      const index=prompt.activates.findIndex(a=>a.code===code&&(effect==null||a.description===(BigInt(code)<<20n|BigInt(effect))));
      assert.ok(index>=0,'Native activation not offered '+code+' / '+effect);
      runtime.respond({type:R.SELECT_IDLECMD,action:I.SELECT_ACTIVATE,index});return advance(select);
    };
    const query=(controller,location)=>runtime.queryLocation({controller,location,flags:Q.CODE});
    advance();
    return {runtime,messages,counts,pass,until,cast,query,get prompt(){return prompt;},get turn(){return turn;}};
  }
  const report={assets:{cards:23,scripts:23,speedSpells:21,normalizations:resources.ridingNormalizations.length},rules:[],replays:[]};
  const catalogue=await scenario(2,[...resources.ridingSpeedSpells]);
  try{assert.deepEqual(catalogue.runtime.errors,[]);report.assets.initializedSpeedSpells=resources.ridingSpeedSpells.size;}
  finally{catalogue.runtime.close();}
  for(const version of [1,2]){
    const s=await scenario(version,[76103675,19523799,33767325]);
    try{
      assert.deepEqual(s.counts(),[0,0]);s.pass();assert.deepEqual(s.counts(),[1,1]);
      s.until(12);for(let n=0;n<8;n++)s.pass();assert.deepEqual(s.counts(),[12,12]);
      if(s.prompt.player!==0)s.pass();
      s.cast(76103675);assert.deepEqual(s.counts(),[version===1?10:12,12]);
      s.cast(19523799);assert.deepEqual(s.counts(),[version===1?8:12,12]);
      s.cast(33767325);assert.deepEqual(s.counts(),[version===1?6:12,version===1?11:12]);
      const damage=s.messages.filter(m=>m.type===M.DAMAGE);
      assert.deepEqual(damage.map(m=>m.amount).sort((a,b)=>a-b),[200,800,1000,2000,2000,2000]);
      assert.deepEqual(s.runtime.errors,[]);
      report.rules.push({version,firstTurnCounters:0,cap:12,perDamageEvent:true,ordinarySpellPenalty:2000,damageEvents:damage.length});
    }finally{s.runtime.close();}
    const baton=await scenario(version,[513000145]);
    try{
      assert.equal(baton.prompt.activates.some(a=>a.code===513000145),false);
      baton.until(2);const deck=baton.runtime.queryCount(0,L.DECK);
      baton.cast(513000145);
      assert.equal(baton.runtime.queryCount(0,L.DECK),deck-2);
      assert.deepEqual(baton.counts(),[2,2]);
      assert.equal(baton.messages.some(m=>m.type===M.DAMAGE),false,'A genuine Speed Spell must not take the ordinary-Spell penalty');
      assert.equal(baton.runtime.queryCount(0,L.GRAVE),2);
      assert.deepEqual(baton.runtime.errors,[]);
      report.rules.push({version,speedSpell:513000145,drawn:2,discarded:1,penalty:0});
    }finally{baton.runtime.close();}
  }
  for(const [cost,effect] of [[4,0],[7,1],[10,2]]){
    const s=await scenario(2,[513000145,513000158,513000154],true);
    try{
      assert.equal(s.prompt.activates.some(a=>a.code===511600374),false);
      s.until(12);const hand=s.runtime.queryCount(0,L.HAND);
      s.cast(511600374,effect,p=>{
        if(cost!==10||p.type!==M.SELECT_CARD)return null;
        const index=p.selects.findIndex(c=>c.controller===1&&c.location===L.MZONE&&c.code===89631139);
        assert.ok(index>=0);return {type:R.SELECT_CARD,indicies:[index]};
      });
      assert.equal(s.counts()[0],12-cost);
      if(cost===4)assert.ok(s.messages.some(m=>m.type===M.DAMAGE&&m.player===1&&m.amount===2400));
      if(cost===7)assert.equal(s.runtime.queryCount(0,L.HAND),hand+1);
      if(cost===10){assert.equal(s.runtime.queryCount(1,L.MZONE),0);assert.equal(s.runtime.queryCount(1,L.GRAVE),1);}
      assert.deepEqual(s.runtime.errors,[]);report.rules.push({version:2,cost,remaining:12-cost,resolved:true});
    }finally{s.runtime.close();}
  }
  const circuit=freshCircuit();
  const games=[];
  function game(version,replayed=[]){
    let g;
    const callbacks={onDecision:request=>{
      const p=g.pendingNativeDecision,r=chooseNativeAIResponse(p,{constants:g.runtime.constants,metadata:resources.metadata,cardReader:g.runtime.options.cardReader});
      assert.ok(r,'Human fixture decision required');
      if('indicies'in r)return r.indicies?.map(String)??null;
      if('places'in r)return r.places.map(place=>String(nativeSelectablePlaces(p).findIndex(p=>p.player===place.player&&p.location===place.location&&p.sequence===place.sequence)));
      for(const key of ['yes','position','index','value'])if(key in r)return r[key];
      return request.choices?.[0]?.value;
    }};
    g=new NativeRidingGame(callbacks,{ridingVersion:version,nativeResources:resources,seed:[1n,2n,3n,4n],aiDelay:0,
      initialShuffleRandomUint32:()=>0x12345678,
      runtimeOptions:{coreModule:inputs.coreModule,initializer:inputs.initializer,createCore:()=>core,onMessages:b=>replayed.push(...b)}});
    games.push(g);return g;
  }
  for(const site of nativeRidingSites)for(const [choice] of venueDecks(circuit,site)){
    const id=encounterId(site,choice),entry=cityEntry(id),loan=entry.ridingLoan;
    const version=site.riding.version,{player:a,opponent:b}=playableDecks(id);
    for(const deck of [a,b])assert.equal(validateNativeRidingDeck(resources,deck).valid,true);
    const g=game(version);
    try{
      assert.equal(await g.initDecks(a.mainDeck,b.mainDeck,a.extraDeck,b.extraDeck),true);assert.equal(await g.start(),true);
      assert.equal(g.playerFieldSpell.active,true);assert.equal(g.playerFieldSpell.fieldActivationState,'preinstalled');
      const first=g.pendingSelectionRecord??g.latestRidingCheckpoint;assert.ok(first?.riding);assert.equal(g.playerLP,4000);assert.equal(g.playerHand.length,6);
      const {OcgResponseType:R,SelectIdleCMDAction:I}=g.runtime.constants;
      assert.equal(await g.respondNative({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null}),true);
      const checkpoint=decodeReplay(encodeReplay(g.pendingSelectionRecord??g.latestRidingCheckpoint));
      const before={playerLP:g.playerLP,opponentLP:g.opponentLP,counters:g.ridingState,hand:g.playerHand.map(c=>c.id),field:g.getControlledFieldCards('player').map(c=>[c.id,c.nativeRef])};
      assert.ok(checkpoint.riding);assert.ok(checkpoint.steps.length);
      const campaign={id,stake:0,round:0,revision:circuitRevision(circuit),resultId:'verify-'+id};
      const state={record:checkpoint,turn:g.turnCount,mode:'strict',deck:'kaiba',difficulty:entry.aiDifficulty,
        match:null,clock:null,savedAt:2,startedAt:1,campaign};
      const saved=checkManualSave ? checkManualSave(g,state) : encodeDuelSave(state);
      const bundle=readTransfer(encodeTransfer(saved,{circuit}));
      assert.deepEqual(bundle.saved.campaign,campaign);
      await verifyTransfer(bundle,inputs.resources,{ridingFetch:localFetch,
        runtimeOptions:{coreModule:inputs.coreModule,initializer:inputs.initializer,createCore:()=>core}});
      const different=venueDecks(circuit,site).find(([key])=>key!==choice)[0];
      assert.throws(()=>readDuelSave(encodeDuelSave({...state,campaign:{...campaign,id:encounterId(site,different)}})));
      const replayed=[],restored=game(version,replayed);
      assert.equal(await restored.initDecks(a.mainDeck,b.mainDeck,a.extraDeck,b.extraDeck,{replay:checkpoint}),true);assert.equal(await restored.start(),true);
      assert.deepEqual({playerLP:restored.playerLP,opponentLP:restored.opponentLP,counters:restored.ridingState,hand:restored.playerHand.map(c=>c.id),field:restored.getControlledFieldCards('player').map(c=>[c.id,c.nativeRef])},before);
      assert.deepEqual(restored.runtime.errors,[]);
      const wrong=game(version===1?2:1);assert.equal(await wrong.initDecks(a.mainDeck,b.mainDeck,a.extraDeck,b.extraDeck,{replay:checkpoint}),false);
      const savedState={playerLP:g.playerLP,opponentLP:g.opponentLP,counters:g.ridingState};
      async function finish(duel){
        for(let n=0;n<30&&!duel._duelEnded;n++){
          assert.equal(await duel.respondNative({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null}),true);
        }
        assert.ok(duel._duelEnded);assert.deepEqual(duel.runtime.errors,[]);
        return {winner:duel.winner,reason:duel.endReason,playerLP:duel.playerLP,opponentLP:duel.opponentLP,turns:duel.turnCount};
      }
      const result=await finish(g);assert.deepEqual(await finish(restored),result);
      report.replays.push({version,loan,steps:checkpoint.steps.length,...savedState,restored:true,transferVerified:true,otherLoanRejected:true,crossVersionRejected:true,finished:true,result});
    }finally{for(const g of games.splice(0))g.dispose();}
  }
  return report;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=await nativeRidingAudit();
  if(process.argv[2]){await mkdir(process.argv[2],{recursive:true});await writeFile(process.argv[2]+'/native-riding.json',JSON.stringify(result,null,2));}
  console.log(JSON.stringify(result,null,2));
}
