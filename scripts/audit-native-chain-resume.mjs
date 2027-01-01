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

async function exchange({ resources, coreModule }, core, opening, difficulty, replay, before, includeCosts=false) {
  const { OcgMessageType:M } = coreModule;
  const chain = new PublicChain(), timeline = new DuelTimeline();
  const checkpoints = [], confirmations = [], transitions = [], events = [];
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
  const capture = (record,link) => {
    if (checkpoints.at(-1)?.link === link) return;
    const save = encodeDuelSave({record,mode:'native',turn:game.turnCount,
      deck:'custom',difficulty,startedAt:1,savedAt:2,match:null,clock:null});
    checkpoints.push({link,save,snapshot:structuredClone({
      field:game.runtime.queryField(),prompt:game.pendingNativeDecision,lp:[game.playerLP,game.opponentLP]
    })});
  };
  const game = new NativeDuelGame({
    onReplayBatch: history.observe,
    onDuelStarted() {
      if (replay) history.publish(()=>{}, {handle:e=>chain.receive(e)},game.playerController);
      started=true;
    },
    onAnimation(event) {
      assert.ok(started,'animation during replay');
      events.push([event.type,event.stage,event.linkNumber]);
      timeline.turn=game.turnCount;
      timeline.receive(event);
      chain.receive(event);
    },
    onCheckpoint(record) {
      if (record?.transition) {
        if (record.transition.payments && !includeCosts) return;
        const save=encodeDuelSave({record,mode:'native',turn:game.turnCount,
          deck:'custom',difficulty,startedAt:1,savedAt:2,match:null,clock:null});
        transitions.push({save,events:events.length});
        return;
      }
      // The old engine saved only human decisions with offered answers.
      if (before && game.pendingNativeDecision?.type === M.SELECT_CHAIN && game.chain.links.length) {
        capture(record,game.chain.links.length);
      } else if (record?.priority) capture(record,record.priority);
      else if (record?.confirmed === M.SELECT_CHAIN && game.chain.links.length && game.chain.chainStatus==='building') {
        const side=game.pendingNativeDecision.player === game.playerController ? 'player' : 'opponent';
        assert.equal(record.decision.side,side);
        assert.equal(record.decision.link,game.chain.links.length);
        confirmations.push({link:game.chain.links.length,side,save:encodeDuelSave({record,mode:'native',
          turn:game.turnCount,deck:'custom',difficulty,startedAt:1,savedAt:2,match:null,clock:null})});
      }
    },
    onDecision(request) {
      assert.equal(request.nativeKind,'SELECT_CHAIN');
      assert.equal(game.pendingNativeDecision.type,M.SELECT_CHAIN);
      const last = game.runtime.queryField().chain.at(-1);
      if (last?.triggering_controller === game.controllerForSide('opponent')) {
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
    return {checkpoints,confirmations,final,events,transitions};
  } finally { game.dispose(); }
}

export async function auditChainResume({before=false} = {}) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  for (const opening of [mirror,waboku]) for (const difficulty of ['normal','hard']) {
    const source = await exchange(inputs,core,opening,difficulty,undefined,before);
    assert.deepEqual(source.checkpoints.map(item=>item.link),before ? [1,3,5,7] : [1,2,3,4,5,6,7,8,9]);
    assert.deepEqual(source.confirmations.map(item=>item.link),before ? [] : [1,2,3,4,5,6,7,8]);
    for (const [index,{link,save}] of source.checkpoints.entries()) {
      const record = readDuelSave(save).record;
      const next = await exchange(inputs,core,opening,difficulty,record,before);
      assert.deepEqual(next.checkpoints,source.checkpoints.slice(index));
      assert.deepEqual(next.final,source.final);
      // A real choice on either side gets a second boundary immediately
      // after submission. Empty offers still retain their priority checkpoint.
      const confirmation=source.confirmations.find(item=>item.link===link);
      if (confirmation) {
        const accepted=readDuelSave(confirmation.save).record;
        assert.equal(accepted.steps.length,record.steps.length+1);
        const resumed=await exchange(inputs,core,opening,difficulty,accepted,before);
        assert.deepEqual(resumed.checkpoints,source.checkpoints.slice(index+1));
        assert.deepEqual(resumed.confirmations,source.confirmations.filter(item=>item.link>link));
        assert.deepEqual(resumed.final,source.final);
      }
      rows.push({opening,difficulty,atLink:link,steps:record.steps.length,
        confirmed:confirmation?.side==='player',opponentConfirmed:confirmation?.side==='opponent',
        bytes:Buffer.byteLength(save),links:next.final.chain.length,negated:[8,6,4,2],
        samePendingState:true,sameFinalState:true,sameJournal:true});
    }
  }
  return rows;
}

export async function auditLongTransitions({before=false,includeCosts=false,legacyCosts=false} = {}) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const opening of [mirror,waboku]) for (const difficulty of ['normal','hard']) {
    const source=await exchange(inputs,core,opening,difficulty,undefined,false,includeCosts);
    const marks=source.events.flatMap(([type,stage,link])=>{
      if (type==='chain-pop' && link===1) return [{stage:'start',link}];
      if (type==='chain-end') return [{stage:'end',link:0}];
      if (type==='chain-resolve' || type==='chain-negated') return [{stage,link}];
      return [];
    });
    assert.deepEqual(marks.filter(m=>m.stage==='negated').map(m=>m.link),[8,6,4,2]);
    if (includeCosts) marks.splice(1,0,{stage:'payment',link:9},{stage:'paid',link:9});
    assert.equal(source.transitions.length,before ? 0 : marks.length-(legacyCosts ? 2 : 0));
    let index=0;
    for (const {stage,link} of marks) {
      const row={opening,difficulty,stage,link,verified:false};
      const missing=legacyCosts && (stage==='payment'||stage==='paid');
      const snapshot=missing ? null : source.transitions[index];
      if (snapshot) {
        const {record}=readDuelSave(snapshot.save);
        const point=record.transition;
        assert.deepEqual([point.chain,point.stage,point.link],[1,stage,link]);
        if (stage==='payment'||stage==='paid') assert.equal(point.payments,1);
        const resumed=await exchange(inputs,core,opening,difficulty,record,false,includeCosts);
        assert.deepEqual(resumed.final,source.final);
        assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
        assert.deepEqual(resumed.transitions.map(r=>r.save),source.transitions.slice(index+1).map(r=>r.save));
        Object.assign(row,{verified:true,answers:record.steps.length,eventsLeft:resumed.events.length});
        index++;
      }
      rows.push(row);
    }
  }
  return {variants:4,points:rows.length,verified:rows.filter(r=>r.verified).length,rows};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const includeCosts=process.argv.includes('--payments');
  const audit=includeCosts || process.argv.includes('--transitions') ? auditLongTransitions : auditChainResume;
  console.log(JSON.stringify(await audit({includeCosts}),null,2));
}
