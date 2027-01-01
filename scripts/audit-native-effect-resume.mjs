import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { PublicChain } from '../src/ui/BoardDuelEvents.js';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { readDuelSave, encodeDuelSave, replayHistory } from '../src/ui/DuelResume.js';

// Seed just the initial field. The pinned core and card scripts generate every
// priority, payment, target, option, place and battle position themselves.
const effects = [83764718,4178474,98045062,14087893]; // Reborn, Break, Controller, Book
const team = { startingDrawCount:0, drawCountPerTurn:0 };
const deck = STARTER_CARDS.filter(c => c.type === 'Normal Monster').slice(0,20).flatMap(c=>[c,c]);
const blue = 89631139, dark = 46986414, snake = 99745551, tiger = 83986578;

async function play({ resources, coreModule }, core, variant, replay, stopAfterTransition=false) {
  const { OcgMessageType:M } = coreModule;
  const chain = new PublicChain(), timeline = new DuelTimeline();
  const checkpoints = new Map(), questions = [], transitions = [], events = [];
  let started = false, restored = false;
  const history = replayHistory(null,180,{
    observe(turn,batch) {
      timeline.turn = turn;
      for (const {events} of batch) for (const event of events) timeline.receive(event);
    },
    publish() { restored = true; }
  });
  const game = new NativeDuelGame({
    onReplayBatch: history.observe,
    onDuelStarted() {
      if (replay) history.publish(()=>{}, {handle:e=>chain.receive(e)},game.playerController);
      started=true;
    },
    onAnimation(event) {
      assert.ok(started,'animation during replay');
      if (variant.followUp) events.push([event.type,event.stage,event.linkNumber]);
      timeline.turn=game.turnCount;
      timeline.receive(event);
      chain.receive(event);
    },
    onCheckpoint(record) {
      const link = game._resolvingLink || game.chain.links.length;
      if (!record.transition && (!link || game.pendingNativeDecision?.player !== game.playerController)) return;
      const save = encodeDuelSave({record,mode:'native',turn:game.turnCount,
        deck:'custom',difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      if (record.transition) {
        if (variant.followUp==='third' || (variant.followUp && !record.transition.payments)) {
          transitions.push({save,events:events.length,questions:questions.length});
          if (stopAfterTransition) game.dispose();
        }
      } else checkpoints.set((record.confirmed ? 'after' : 'before') + record.steps.length,save);
    },
    onDecision(request) {
      assert.ok(started,'question during replay');
      const p=game.pendingNativeDecision;
      const link=game._resolvingLink || game.chain.links.length;
      if (!link && variant.followUp && p.type===M.SELECT_EFFECTYN) {
        questions.push({at:game._record.steps.length,kind:request.nativeKind,link});
        return true;
      }
      if (!link) { assert.equal(p.type,M.SELECT_CHAIN); return null; }
      const hint=Number(game.runtime.selectionHint?.id || 0);
      questions.push({at:game._record.steps.length,kind:request.nativeKind,link,
        resolving:!!game._resolvingLink, hint:hint >= 500 && hint <= 551 ? hint : null});
      if (p.type === M.SELECT_CHAIN) {
        const index=p.selects.findIndex(item=>item.code===effects[link]);
        assert.ok(index>=0);
        return index;
      }
      if (p.type === M.SELECT_CARD) {
        const target=p.selects.findIndex(item=>item.location===4 && item.controller===game.controllerForSide('opponent')
          && item.sequence===(link===2 ? variant.target : 1-variant.target));
        const index=hint===501 ? variant.target : Math.max(0,target);
        return [request.candidates[index].uid];
      }
      if (p.type === M.SELECT_PLACE) return [request.candidates.at(variant.target ? -1 : 0).uid];
      if (p.type === M.SELECT_OPTION) return variant.mode;
      if (p.type === M.SELECT_POSITION) return variant.target ? 1 : 4;
      assert.equal(p.type,M.SELECT_UNSELECT_CARD);
      return request.choices[0].value;
    }
  }, {
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:'player',replay}),game.nativeError);
    const add = (code,side,location,sequence,position) =>
      game.runtime.addCard({code,controller:game.controllerForSide(side),location,sequence,position});
    effects.forEach((code,i)=>add(code,'player',8,i,8));
    if (variant.followUp==='third') add(tiger,'opponent',4,2,1);
    add(blue,'player',4,0,1);
    add(blue,'opponent',4,0,1);
    add(dark,'opponent',4,1,1);
    add(variant.followUp ? snake : blue,'player',2,0,8);
    add(variant.followUp ? snake : dark,'player',2,1,8);
    add(dark,'player',16,0,1);
    let completed=await game.start();
    if (completed && !replay) completed=await game.activateSetSpellTrap(0);
    if (stopAfterTransition && transitions.length) {
      assert.equal(completed,false);
      return {events,questions,transitions};
    }
    assert.ok(completed,game.nativeError);
    assert.equal(restored,!!replay);
    assert.deepEqual(game.runtime.errors,[]);
    const final = {
      field:game.runtime.queryField(), chain:chain.rows(), journal:timeline.entries('chain'),
      lp:[game.playerLP,game.opponentLP], trace:game._record.trace, steps:game._record.steps
    };
    assert.deepEqual(final.chain.map(row=>row.n),variant.followUp ? [1] : [4,3,2,1]);
    assert.equal(chain.finished,true);
    return {checkpoints,questions,final,transitions,events};
  } finally { game.dispose(); }
}

export async function auditEffectResume({before=false} = {}) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const mode of [0,1]) for (const target of [0,1]) {
    const variant={mode,target};
    const source=await play(inputs,core,variant);
    assert.deepEqual(source.questions.map(q=>q.hint).filter(Boolean),
      mode ? [509,501,502,500,520,551] : [509,501,502,528,551]);
    for (const [index,question] of source.questions.entries()) {
      const row={...variant,...question};
      for (const stage of ['before','after']) {
        const confirmed=stage==='after';
        const save=source.checkpoints.get(stage+(question.at+Number(confirmed)));
        if (!save) {
          assert.ok(before && confirmed && ['SELECT_OPTION','SELECT_UNSELECT_CARD','SELECT_POSITION'].includes(question.kind));
          row[stage]=false;
          continue;
        }
        const {record}=readDuelSave(save);
        if (!before && !record.priority) {
          assert.equal(record.decision.link,question.link);
          assert.equal(record.decision.resolving,question.resolving);
          row.action=record.decision.action;
        }
        const resumed=await play(inputs,core,variant,record);
        assert.deepEqual(resumed.questions,source.questions.slice(index+Number(confirmed)));
        assert.deepEqual(resumed.final,source.final);
        row[stage]=true;
      }
      rows.push(row);
    }
  }
  return {effects,versions:4,questions:rows.length,pending:rows.filter(r=>r.before).length,
    confirmed:rows.filter(r=>r.after).length,rows};
}

// The discard for Raigeki Break now triggers Tsuchinoko after the
// four-link Chain, without another player command in between.
export async function auditChainTransitions({before=false} = {}) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const mode of [0,1]) for (const target of [0,1]) {
    const variant={mode,target,followUp:true};
    const source=await play(inputs,core,variant);
    const marks=source.events.flatMap(([type,stage,link],i)=>{
      if (type==='chain-pop' && link===1) return [{stage:'start',link,length:i+1}];
      if (type==='chain-end') return [{stage:'end',link:0,length:i+1}];
      if (type==='chain-resolve') return [{stage,link,length:i+1}];
      return [];
    });
    assert.equal(source.final.journal.length,2);
    assert.deepEqual(marks.map(m=>m.link),[1,4,4,3,3,2,2,1,1,0,1,1,1,0]);
    assert.equal(source.transitions.length,before ? 0 : marks.length);
    let chain=0;
    for (const [index,{stage,link,length}] of marks.entries()) {
      if (stage==='start') chain++;
      const row={mode,target,chain,stage,link,verified:false};
      const snapshot=source.transitions[index];
      if (snapshot) {
        const {record}=readDuelSave(snapshot.save);
        const point=record.transition;
        assert.deepEqual([point.chain,point.stage,point.link],[chain,stage,link]);
        assert.ok(snapshot.events>=length && snapshot.events<(marks[index+1]?.length ?? Infinity));
        const resumed=await play(inputs,core,variant,record);
        assert.deepEqual(resumed.final,source.final);
        assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
        assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
        assert.deepEqual(resumed.transitions.map(r=>r.save),source.transitions.slice(index+1).map(r=>r.save));
        Object.assign(row,{verified:true,answers:record.steps.length,eventsLeft:resumed.events.length,
          questionsLeft:resumed.questions.length,bytes:Buffer.byteLength(snapshot.save)});
      }
      rows.push(row);
    }
  }
  return {effects:[...effects,snake],variants:4,points:rows.length,verified:rows.filter(r=>r.verified).length,rows};
}

// Tsuchinoko's Special Summon triggers King Tiger Wanghu. No commands
// are injected between the discard cost and the end of the third Chain.
export async function auditThreeChains({before=false} = {}) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[],runs=[];
  for (const mode of [0,1]) for (const target of [0,1]) {
    const variant={mode,target,followUp:'third'};
    const source=await play(inputs,core,variant);
    assert.equal(source.final.journal.length,3);
    const expected=[[1,'start',1],[1,'payment',2,1],[1,'paid',2,1]];
    if (mode===1) expected.push([1,'payment',3,1],[1,'paid',3,1]);
    for (const link of [4,3,2,1]) expected.push([1,'solving',link],[1,'resolved',link]);
    expected.push([1,'end',0]);
    for (const n of [2,3]) expected.push([n,'start',1],[n,'solving',1],[n,'resolved',1],[n,'end',0]);
    let index=0,previous;
    const events=[],questions=[];
    for (const [chain,stage,link,payments] of expected) {
      const row={mode,target,chain,stage,link,verified:false};
      rows.push(row);
      if (before && payments) continue;
      const snapshot=source.transitions[index++];
      const {record}=readDuelSave(snapshot.save);
      const point=record.transition;
      assert.deepEqual([point.chain,point.stage,point.link,point.payments],[chain,stage,link,payments]);
      // Dispose the process inside each save callback. Start the next one
      // from its exact output, not from a checkpoint copied from the baseline.
      const interrupted=await play(inputs,core,variant,previous,true);
      assert.equal(interrupted.transitions.length,1);
      assert.equal(interrupted.transitions[0].save,snapshot.save);
      previous=readDuelSave(interrupted.transitions[0].save).record;
      events.push(...interrupted.events);
      questions.push(...interrupted.questions);
      assert.deepEqual(events,source.events.slice(0,snapshot.events));
      assert.deepEqual(questions,source.questions.slice(0,snapshot.questions));
      Object.assign(row,{verified:true,answers:record.steps.length,bytes:Buffer.byteLength(snapshot.save)});
    }
    assert.equal(index,source.transitions.length);
    const resumed=await play(inputs,core,variant,previous);
    assert.deepEqual(resumed.final,source.final);
    assert.deepEqual([...events,...resumed.events],source.events);
    assert.deepEqual([...questions,...resumed.questions],source.questions);
    runs.push({mode,target,restarts:index,chains:resumed.final.journal.length,events:source.events.length,
      questions:source.questions.length,answers:source.final.steps.length,trace:source.final.trace});
  }
  return {effects:[...effects,snake,tiger],runs,points:rows.length,verified:rows.filter(r=>r.verified).length,rows};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const audit=process.argv.includes('--three') ? auditThreeChains
    : process.argv.includes('--transitions') ? auditChainTransitions : auditEffectResume;
  console.log(JSON.stringify(await audit(),null,2));
}
