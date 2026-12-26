import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { PublicChain } from '../src/ui/BoardDuelEvents.js';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { readDuelSave, encodeDuelSave, replayHistory } from '../src/ui/DuelResume.js';

// Scripted initial battlefield, as in audit-native-combat-responses. The
// native engine plays the actions, activations, costs and resolution itself.
const mirror = 44095762, waboku = 12607053, wiretap = 34507039, jammer = 19252988;
const bribe = 77538567, tools = 3819470, blue = 89631139;
const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const deck = STARTER_CARDS.filter(c => c.type === 'Normal Monster').slice(0,20).flatMap(c=>[c,c]);

async function exchange({ resources, coreModule }, core, opening, difficulty, replay) {
  const { OcgMessageType:M } = coreModule;
  const chain = new PublicChain(), timeline = new DuelTimeline();
  const checkpoints = [];
  let started = false, restored = false;
  const history = replayHistory(null,180,{
    observe(turn,batch) {
      timeline.turn = turn;
      for (const {events} of batch) for (const event of events) timeline.receive(event);
    },
    publish() { restored = true; }
  });
  const result = () => ({
    field:game.runtime.queryField(), chain:chain.rows(), journal:timeline.entries('chain'),
    lp:[game.playerLP,game.opponentLP]
  });
  let checkpoint;
  const game = new NativeDuelGame({
    onReplayBatch: history.observe,
    onDuelStarted() {
      if (replay) history.publish(()=>{}, {handle:e=>chain.receive(e)},game.playerController);
      started=true;
    },
    onAnimation(event) {
      assert.ok(started,'animation during replay');
      timeline.turn=game.turnCount;
      timeline.receive(event);
      chain.receive(event);
    },
    onCheckpoint(record) { checkpoint = record; },
    onDecision(request) {
      assert.equal(request.nativeKind,'SELECT_CHAIN');
      assert.equal(game.pendingNativeDecision.type,M.SELECT_CHAIN);
      const last = game.runtime.queryField().chain.at(-1);
      if (last?.triggering_controller === game.controllerForSide('opponent')) {
        const save = encodeDuelSave({record:checkpoint,mode:'native',turn:game.turnCount,
          deck:'custom',difficulty,startedAt:1,savedAt:2,match:null,clock:null});
        checkpoints.push({snapshot:structuredClone(result()),save});
        return 0;
      }
      return null;
    }
  }, {
    rulesMode:'native',nativeResources:resources,aiDifficulty:difficulty,aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:'opponent',replay}),game.nativeError);
    const add = (code,side,location,sequence,position) =>
      game.runtime.addCard({code,controller:game.controllerForSide(side),location,sequence,position});
    [opening,bribe,wiretap,jammer,tools].forEach((code,i)=>add(code,'opponent',8,i,8));
    [wiretap,wiretap,wiretap,jammer].forEach((code,i)=>add(code,'player',8,i,8));
    add(blue,'player',4,0,1);
    assert.ok(await game.start(),game.nativeError);
    if (!replay) {
      assert.ok(await game.changePhase('battle'),game.nativeError);
      assert.ok(await game.executeAttack(0,null),game.nativeError);
    }
    assert.equal(restored,!!replay);
    assert.deepEqual(game.runtime.errors,[]);
    const final = result();
    assert.equal(final.chain.length,9);
    assert.deepEqual(final.chain.filter(row=>row.status==='activation').map(row=>row.n),[8,6,4,2]);
    assert.deepEqual(final.lp,[8000,7000]);
    assert.equal(chain.finished,true);
    return {checkpoints,final};
  } finally { game.dispose(); }
}

export async function auditChainResume() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  for (const opening of [mirror,waboku]) for (const difficulty of ['normal','hard']) {
    const source = await exchange(inputs,core,opening,difficulty);
    assert.deepEqual(source.checkpoints.map(item=>item.snapshot.chain.length),[1,3,5,7]);
    for (const [index,{snapshot,save}] of source.checkpoints.entries()) {
      const record = readDuelSave(save).record;
      const next = await exchange(inputs,core,opening,difficulty,record);
      assert.deepEqual(next.checkpoints,source.checkpoints.slice(index));
      assert.deepEqual(next.final,source.final);
      rows.push({opening,difficulty,atLink:snapshot.chain.length,steps:record.steps.length,
        bytes:Buffer.byteLength(save),links:next.final.chain.length,negated:[8,6,4,2],
        samePendingState:true,sameFinalState:true,sameJournal:true});
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await auditChainResume(),null,2));
}
