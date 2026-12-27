import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { createNativeTcgCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave } from '../src/ui/DuelResume.js';

const stone=34029630, miracle=68334074, jackal=91182675, beast=55424270;
const crow=24508238, targets=[46986414,78193831];
const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);

// The two Stones must resolve before either cost can be paid. No counters
// or targets are injected. The replay starts from the same initial field.
async function play({resources,coreModule},core,trial,replay) {
  const { OcgMessageType:M }=coreModule;
  const main=[createNativeTcgCardTemplate(resources,beast),...deck.slice(1)];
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
      if (record.transition?.chain!==3) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      saves.push({text,events:events.length,questions:questions.length});
    },
    onDecision(request) {
      assert.ok(live);
      const prompt=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (prompt.type===M.SELECT_CHAIN) return null;
      if (prompt.type===M.SELECT_EFFECTYN) return false;
      if (prompt.type===M.SELECT_COUNTER) {
        assert.equal(prompt.cards.length,2);
        assert.equal(prompt.count,trial.jackal?3:2);
        return trial.allocation;
      }
      if (prompt.type===M.SELECT_CARD) {
        const index=prompt.selects.findIndex(r=>r.code===(trial.jackal?beast:trial.target));
        assert.ok(index>=0);
        return [request.candidates[index].uid];
      }
      if (prompt.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      assert.equal(prompt.type,M.SELECT_POSITION);
      return 1;
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(main,deck,[],[],{replay}),game.nativeError);
    const add=(code,location,sequence,position,controller=0)=>
      game.runtime.addCard({code,controller,location,sequence,position});
    add(stone,8,0,8);
    add(stone,8,1,8);
    if (trial.jackal) add(jackal,4,0,1);
    else {
      add(miracle,8,2,8);
      targets.forEach((code,i)=>add(code,16,i,1));
      if (trial.crow) add(crow,2,0,8,1);
    }
    assert.ok(await game.start(),game.nativeError);
    if (!replay) {
      for (const i of [0,1]) assert.ok(await game.activateSetSpellTrap(i),game.nativeError);
      assert.ok(trial.jackal ? await game.activateMonsterEffect(0) : await game.activateSetSpellTrap(2),game.nativeError);
    }
    assert.deepEqual(game.runtime.errors,[]);
    const all=type=>messages.filter(m=>m.type===type);
    assert.deepEqual(all(M.RETRY),[]);
    assert.deepEqual(all(M.REMOVE_COUNTER).map(m=>[m.sequence,m.count]),
      trial.allocation.flatMap((n,i)=>n?[[i,n]]:[]));
    const counters=game.playerSpells.slice(0,2).map(c=>c?.counters[1]??0);
    assert.deepEqual(counters,trial.allocation.map(n=>3-n));
    const final={
      counters,links:all(M.CHAINING).map(m=>m.code),
      summoned:game.playerMonsters.filter(Boolean).map(c=>c.nativeCode),
      banished:all(M.MOVE).filter(m=>m.to.location===32).map(m=>m.card),
      field:game.runtime.queryField(),trace:game._record.trace,steps:game._record.steps
    };
    return {saves,events,questions,final};
  } finally { game.dispose(); }
}

export async function auditCounterResume() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const trials=[];
  for (const target of targets) for (const crow of [false,true]) {
    for (const n of [0,1,2]) trials.push({target,crow,allocation:[n,2-n]});
  }
  for (const n of [0,1,2,3]) trials.push({jackal:true,allocation:[n,3-n]});
  const rows=[];
  for (const trial of trials) {
    const source=await play(inputs,core,trial);
    const {links,summoned,banished}=source.final;
    const validTarget=trial.crow ? links.at(-1)===crow && !summoned.length
      && banished.length===1 && banished[0]===trial.target
      : summoned.length===1 && summoned[0]===(trial.jackal ? beast : trial.target) && !banished.length;
    const stages=[];
    for (const [i,snapshot] of source.saves.entries()) {
      const {record}=readDuelSave(snapshot.text);
      const {stage,link}=record.transition;
      stages.push([stage,link]);
      const resumed=await play(inputs,core,trial,record);
      assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
      assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
      assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(i+1).map(s=>s.text));
      assert.deepEqual(resumed.final,source.final);
    }
    const expected=[['start',1],...trial.allocation.filter(Boolean).map(()=>['counter',1])];
    if (trial.jackal) expected.push(['payment',1],['paid',1]);
    else expected.push(['counterEnd',1]);
    if (trial.crow) expected.push(['payment',2],['paid',2],['solving',2],['resolved',2]);
    expected.push(['solving',1],['resolved',1],['end',0]);
    rows.push({trial,validTarget,links,summoned,banished,stages,expected,
      passed:validTarget && JSON.stringify(stages)===JSON.stringify(expected)});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditCounterResume();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
