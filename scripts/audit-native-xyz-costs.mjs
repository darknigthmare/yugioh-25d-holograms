import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, resumeCheckpointLabel } from '../src/ui/DuelResume.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);
const celtic=91152256,castel=82633039,cowboy=12014404,evacuate=94192409,wrath=49010598,tools=3819470;
const ids=cards=>cards.map(card=>card.uid);

// Cowboy detaches one chosen copy. Castel detaches both copies before
// targeting a second Xyz. Compulsory can return either source or target.
// Divine Wrath (discard) and Seven Tools (LP) interrupt the same payment.
async function play({resources,coreModule},core,trial,replay) {
  const {OcgMessageType:M}=coreModule;
  const {host,interrupt,copy,first}=trial;
  const replies=interrupt==='protect'?[wrath,tools]:interrupt==='negate'?[wrath]:[evacuate];
  const messages=[],saves=[],questions=[],events=[];
  const game=new NativeDuelGame({
    onAnimation(event) {
      events.push([event.type,event.stage,event.linkNumber,event.nativeMaterial?.change,event.delta]);
    },
    onCheckpoint(record) {
      if (!messages.some(m=>m.type===M.CHAINING) || !(record.transition || record.priority || record.decision)) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      saves.push({text,events:events.length,questions:questions.length});
    },
    onDecision(request) {
      const p=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (p.type===M.SELECT_CHAIN) {
        const response=replies[game.chain.links.length-1];
        const index=p.selects.findIndex(r=>r.code===response);
        return index<0 ? null : index;
      }
      if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      if (p.type===M.SELECT_POSITION) return coreModule.OcgPosition.FACEUP_DEFENSE;
      if (p.type===M.SELECT_UNSELECT_CARD) return p.can_finish?null:0;
      assert.equal(p.type,M.SELECT_CARD);
      const hint=Number(game.runtime.selectionHint?.id);
      if (p.min===2) return ids(request.candidates);
      if (p.selects.length===1) return [request.candidates[0].uid];
      const index=p.selects.findIndex(v=>hint===519 ? v.overlay_sequence===copy :
        v.code===(interrupt==='bounce'?host:cowboy));
      assert.ok(index>=0);
      return [request.candidates[index].uid];
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  const all=type=>messages.filter(m=>m.type===type);
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:first,replay}),game.nativeError);
    const add=(code,location,sequence,position=8)=>
      game.runtime.addCard({code,controller:game.controllerForSide('player'),location,sequence,position});
    add(host,64,0);
    if (host===castel) add(cowboy,64,1);
    replies.forEach((card,i)=>add(card,8,i));
    for (let i=0;i<(host===castel?4:2);i++) add(celtic,4,i,1);
    add(89631139,2,0);
    assert.ok(await game.start(),game.nativeError);
    if (!replay) {
      const materials=ids(game.playerMonsters.filter(Boolean));
      const extra=ids(game.playerExtraDeck);
      for (const uid of extra) assert.ok(await game.summonExtraDeck(uid));
      const action=game.getAvailableActions().nativeActions.find(a=>a.card?.nativeCode===host
        && a.description===(BigInt(host)<<20n)+BigInt(host===castel));
      assert.ok(await game.activateNativeAction(action.id),game.nativeError);
      assert.equal(await game.activateNativeAction(action.id),false);
      const returned=interrupt==='negate'?[]:extra.filter((_,i)=>i===1 || interrupt==='bounce');
      assert.deepEqual(ids(game.playerExtraDeck),returned);
      assert.ok(game.playerExtraDeck.every(card=>card.xyzMaterials.length===0));
      const grave=ids(game.playerGraveyard.filter(c=>c.nativeCode===celtic));
      const paid=host===cowboy?[materials[copy]]:materials.slice(0,2);
      assert.deepEqual(grave.slice(0,paid.length),paid);
      const live=game.playerMonsters.flatMap(c=>c?ids(c.xyzMaterials):[]);
      assert.deepEqual([...grave,...live].sort(),materials.sort());
    }
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.deepEqual(all(M.CHAINING).map(m=>m.code),[host,...replies]);
    assert.deepEqual(all(M.CHAIN_NEGATED).map(m=>m.chain_size),
      interrupt==='negate'?[1]:interrupt==='protect'?[2]:[]);
    assert.equal(game.playerLP,interrupt==='protect'?7000:8000);
    assert.equal(game.opponentLP,host===cowboy && interrupt==='protect'?7200:8000);
    const moves=all(M.MOVE);
    const paid=moves.filter(m=>m.from.overlay_sequence!=null && (m.reason&128));
    assert.equal(paid.length,host===cowboy?1:2);
    const final={
      grave:ids(game.playerGraveyard),extra:ids(game.playerExtraDeck),
      field:game.runtime.queryField(),hosts:game.playerMonsters.map(c=>c && [c.uid,...ids(c.xyzMaterials)]),
      moves,trace:game._record.trace,steps:game._record.steps
    };
    return {saves,events,questions,final};
  } finally { game.dispose(); }
}

export async function auditXyzCosts() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const first of ['player','opponent']) for (const host of [cowboy,castel]) {
    for (const interrupt of ['bounce','negate','protect',...(host===castel?['target']:[])]) {
      for (const copy of host===cowboy?[0,1]:[null]) {
        const trial={first,host,interrupt,copy};
        const source=await play(inputs,core,trial);
        const payments=[];
        let legacy=0;
        for (const [i,snapshot] of source.saves.entries()) {
          const {record}=readDuelSave(snapshot.text);
          const point=record.transition;
          if (point?.stage==='payment') payments.push([point.link,point.payments,point.cost]);
          const resumed=await play(inputs,core,trial,record);
          assert.deepEqual(resumed.final,source.final);
          assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
          assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
          const offset=record.pending || record.priority ? i : i+1;
          assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(offset).map(s=>s.text));
          if (point?.cost==='detach') {
            assert.match(resumeCheckpointLabel({record}),/détachement/);
            delete point.cost;
            assert.deepEqual((await play(inputs,core,trial,record)).final,source.final);
            legacy++;
          }
        }
        const expected=[[1,1,'detach']];
        if (host===castel) expected.push([1,2,'detach']);
        if (['protect','negate'].includes(interrupt)) expected.push([2,1,'discard']);
        if (interrupt==='protect') expected.push([3,1,'lp']);
        rows.push({trial,checkpoints:source.saves.length,legacy,payments,returns:source.final.extra.length,
          passed:JSON.stringify(payments)===JSON.stringify(expected)});
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditXyzCosts();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
