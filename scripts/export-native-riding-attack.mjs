import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {NativeRidingGame} from '../src/core/native/NativeRidingGame.js';
import {buildNativeRidingDeck} from '../src/content/NativeRidingDecks.js';
import {chooseNativeAIResponse,nativeSelectablePlaces} from '../src/core/native/NativeDuelDecisions.js';
import {encodeReplay} from '../src/core/native/NativeDuelReplay.js';

const output=process.argv[2]??'/workspace/v47-qa/riding';
const inputs=await loadNativeAuditInputs(),player=buildNativeRidingDeck('synchron'),opponent=buildNativeRidingDeck('resonator');
const fetch=async url=>new Response(await readFile(new URL('../public'+url,import.meta.url),'utf8'));
await mkdir(output,{recursive:true});
let success=false;
for(let attempt=0;attempt<8&&!success;attempt++){
  let game;const journal=[];
  const callbacks={onDecision:request=>{
    const p=game.pendingNativeDecision,r=chooseNativeAIResponse(p,{constants:game.runtime.constants,metadata:game.resources.metadata,cardReader:game.runtime.options.cardReader});
    assert.ok(r);
    if('indicies'in r)return r.indicies?.map(String)??null;
    if('places'in r)return r.places.map(place=>String(nativeSelectablePlaces(p).findIndex(p=>p.player===place.player&&p.location===place.location&&p.sequence===place.sequence)));
    for(const key of ['yes','position','index','value'])if(key in r)return r[key];
    return request.choices?.[0]?.value;
  }};
  game=new NativeRidingGame(callbacks,{ridingVersion:2,nativeResources:inputs.resources,ridingFetch:fetch,aiDelay:0,
    runtimeOptions:{coreModule:inputs.coreModule,initializer:inputs.initializer,onMessages:batch=>journal.push(...batch)}});
  try{
    assert.equal(await game.initDecks(player.main,opponent.main,player.extra,opponent.extra,{startingPlayer:'player'}),true);
    assert.equal(await game.start(),true);
    const {OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,SelectBattleCMDAction:B}=game.runtime.constants;
    const played=new Map();
    for(let n=0;n<200&&!game._duelEnded;n++){
      const actions=game.getAvailableActions(),p=game.pendingNativeDecision;
      if(actions.attackCardUids.length){
        const checkpoint=game.pendingSelectionRecord??game.latestRidingCheckpoint;
        assert.ok(checkpoint?.riding);assert.equal(p.type,M.SELECT_BATTLECMD);assert.deepEqual(game.runtime.errors,[]);
        const attacker=game.getMonsterEntries('player').find(e=>actions.attackCardUids.includes(e.card.uid));
        const publicCard=entry=>({id:entry.card.id,name:entry.card.name,zoneType:entry.zoneType,zoneIndex:entry.zoneIndex,position:entry.card.position,attack:entry.card.currentAtk,nativeRef:entry.card.nativeRef});
        const attack={attacker:publicCard(attacker),defenders:game.getMonsterEntries('opponent').filter(e=>!e.card.isSetFaceDown).map(publicCard),direct:actions.directAttackCardUids.includes(attacker.card.uid)};
        await writeFile(output+'/riding-attack.json',encodeReplay({record:checkpoint,turn:game.turnCount,phase:game.currentPhase,playerLP:game.playerLP,opponentLP:game.opponentLP,attack,journal,attempt,main:[player.main.map(c=>Number(c.id)),opponent.main.map(c=>Number(c.id))],extra:[player.extra.map(c=>Number(c.id)),opponent.extra.map(c=>Number(c.id))]}));
        console.log(JSON.stringify({file:output+'/riding-attack.json',turn:game.turnCount,attack,steps:checkpoint.steps.length,journal:journal.length,attempt}));success=true;break;
      }
      if(p?.type===M.SELECT_BATTLECMD){
        assert.equal(await game.respondNative({type:R.SELECT_BATTLECMD,action:B.TO_EP,index:null}),true);continue;
      }
      assert.equal(p?.type,M.SELECT_IDLECMD);
      const turn=game.turnCount,count=played.get(turn)??0;played.set(turn,count+1);
      if(count<10){
        const kind=['SELECT_SPECIAL_SUMMON','SELECT_SUMMON','SELECT_POS_CHANGE','SELECT_ACTIVATE','SELECT_SPELL_SET'].find(kind=>actions.nativeActions.some(a=>a.kind===kind));
        const action=kind&&actions.nativeActions.find(a=>a.kind===kind);
        if(action){assert.equal(await game.activateNativeAction(action.id),true);continue;}
      }
      assert.equal(await game.respondNative({type:R.SELECT_IDLECMD,action:actions.canBattlePhase?I.TO_BP:I.TO_EP,index:null}),true);
    }
  }finally{game.dispose();}
}
assert.ok(success,'Could not reach an unforced legal player attack');
