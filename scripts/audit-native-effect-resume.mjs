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
const blue = 89631139, dark = 46986414;

async function play({ resources, coreModule }, core, variant, replay) {
  const { OcgMessageType:M } = coreModule;
  const chain = new PublicChain(), timeline = new DuelTimeline();
  const checkpoints = new Map(), questions = [];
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
      timeline.turn=game.turnCount;
      timeline.receive(event);
      chain.receive(event);
    },
    onCheckpoint(record) {
      const link = game._resolvingLink || game.chain.links.length;
      if (!link || game.pendingNativeDecision.player !== game.playerController) return;
      const save = encodeDuelSave({record,mode:'native',turn:game.turnCount,
        deck:'custom',difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      checkpoints.set((record.confirmed ? 'after' : 'before') + record.steps.length,save);
    },
    onDecision(request) {
      assert.ok(started,'question during replay');
      const p=game.pendingNativeDecision;
      const link=game._resolvingLink || game.chain.links.length;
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
    add(blue,'player',4,0,1);
    add(blue,'opponent',4,0,1);
    add(dark,'opponent',4,1,1);
    add(blue,'player',2,0,8);
    add(dark,'player',2,1,8);
    add(dark,'player',16,0,1);
    assert.ok(await game.start(),game.nativeError);
    if (!replay) assert.ok(await game.activateSetSpellTrap(0),game.nativeError);
    assert.equal(restored,!!replay);
    assert.deepEqual(game.runtime.errors,[]);
    const final = {
      field:game.runtime.queryField(), chain:chain.rows(), journal:timeline.entries('chain'),
      lp:[game.playerLP,game.opponentLP], trace:game._record.trace, steps:game._record.steps
    };
    assert.deepEqual(final.chain.map(row=>row.n),[4,3,2,1]);
    assert.equal(chain.finished,true);
    return {checkpoints,questions,final};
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await auditEffectResume(),null,2));
}
