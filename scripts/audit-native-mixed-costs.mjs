import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, resumeCheckpointLabel } from '../src/ui/DuelResume.js';

const desires=35261759, parshath=42444868, tools=3819470, reveal=77414722, discard=89631139;
const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);

// Pot of Desires banishes ten face-down cards. Rebirth of Parshath
// shows a Counter Trap, discards and pays LP. A third link can negate
// the second. Every payment stands, even for the negated activation.
async function play({resources,coreModule},core,trial,replay) {
  const { OcgMessageType:M }=coreModule;
  const saves=[], events=[], questions=[], messages=[];
  let live=false;
  const game=new NativeDuelGame({
    onDuelStarted(){ live=true; },
    onAnimation(event) {
      assert.ok(live);
      events.push([event.type,event.stage,event.linkNumber,event.zoneIndex,event.delta]);
    },
    onCheckpoint(record) {
      assert.ok(live);
      if (!messages.some(m=>m.type===M.CHAINING)) return;
      if (!record.transition && !record.decision && !record.priority) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      saves.push({text,events:events.length,questions:questions.length});
    },
    onDecision(request) {
      assert.ok(live);
      const prompt=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (prompt.type===M.SELECT_CHAIN) {
        const chosen=game.chain.links.length===1 ? parshath : tools;
        const index=prompt.selects.findIndex(r=>r.code===chosen);
        return index<0 ? null : index;
      }
      if (prompt.type===M.SELECT_EFFECTYN || prompt.type===M.SELECT_YESNO) return false;
      assert.equal(prompt.type,M.SELECT_CARD);
      const confirm=Number(game.runtime.selectionHint?.id)===526;
      const index=prompt.selects.findIndex(r=>r.code===(confirm || trial.same?reveal:discard));
      assert.ok(index>=0);
      return [request.candidates[index].uid];
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:trial.first,replay}),game.nativeError);
    const add=(code,location,sequence,position=8)=>
      game.runtime.addCard({code,controller:game.controllerForSide('player'),location,sequence,position});
    add(desires,8,0);
    add(parshath,8,1);
    if (trial.interrupt) add(tools,8,2);
    add(reveal,2,0);
    add(discard,2,1);
    assert.ok(await game.start(),game.nativeError);
    if (!replay) assert.ok(await game.activateSetSpellTrap(0),game.nativeError);
    assert.deepEqual(game.runtime.errors,[]);
    const all=type=>messages.filter(m=>m.type===type);
    assert.deepEqual(all(M.RETRY),[]);
    assert.equal(all(M.MOVE).filter(m=>m.from.location===1 && m.to.location===32
      && (m.to.position&10) && m.reason===128).length,10);
    assert.deepEqual(all(M.PAY_LPCOST).map(m=>m.amount),trial.interrupt?[1000,1000]:[1000]);
    assert.deepEqual(all(M.CHAIN_NEGATED).map(m=>m.chain_size),[trial.interrupt?2:1]);
    const final={
      links:all(M.CHAINING).map(m=>m.code),
      hand:game.playerHand.map(c=>c.nativeCode),
      grave:game.playerGraveyard.map(c=>c.nativeCode),
      deck:game.playerDeck.length,lp:game.playerLP,
      field:game.runtime.queryField(),trace:game._record.trace,steps:game._record.steps
    };
    return {saves,events,questions,final};
  } finally { game.dispose(); }
}

export async function auditMixedCosts() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const first of ['player','opponent']) for(const interrupt of [true,false]) for(const same of [true,false]) {
    const trial={first,interrupt,same};
    const source=await play(inputs,core,trial);
    const {links,lp,hand,grave,deck}=source.final;
    assert.deepEqual(links,interrupt?[desires,parshath,tools]:[desires,parshath]);
    assert.equal(lp,interrupt?6000:7000);
    assert.equal(deck,interrupt?28:31);
    assert.equal(grave[0],same?reveal:discard);
    assert.equal(hand[0],same?discard:reveal);
    const revealed=source.events.filter(([type])=>type==='reveal').length;
    const steps=[];
    let legacy=false;
    for(const [i,snapshot] of source.saves.entries()) {
      const {record}=readDuelSave(snapshot.text);
      const point=record.transition;
      if (point?.stage==='payment') steps.push([point.link,point.payments,point.cost]);
      if (point?.stage==='shown') steps.push([point.link,'shown']);
      const label=resumeCheckpointLabel({record});
      assert.doesNotMatch(label,/77414722|89631139|1000|undefined/);
      const resumed=await play(inputs,core,trial,record);
      assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
      assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
      // Pending decisions and priorities are offered again on resume.
      // Confirmed choices and atomic payment steps must never fire twice.
      const offset=record.pending || record.priority ? i : i+1;
      assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(offset).map(s=>s.text));
      assert.deepEqual(resumed.final,source.final);
      if (point?.cost==='discard') {
        delete point.cost;
        assert.deepEqual((await play(inputs,core,trial,record)).final,source.final);
        legacy=true;
      }
    }
    const expected=[...Array.from({length:10},(_,i)=>[1,i+1,'banish']),[2,'shown'],[2,1,'discard'],[2,2,'lp']];
    if (interrupt) expected.push([3,1,'lp']);
    rows.push({trial,links,lp,deck,count:source.saves.length,steps,legacy,revealed,
      passed:legacy && revealed===1 && JSON.stringify(steps)===JSON.stringify(expected)});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditMixedCosts();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
