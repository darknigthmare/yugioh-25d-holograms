import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, resumeCheckpointLabel } from '../src/ui/DuelResume.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);
const zombie=73445448,queen=38999506,celtic=91152256,cowboy=12014404,spy=7672244,reversal=66604523;
const blue=89631139;
const ids=cards=>cards.map(card=>card.uid);

// Number 22 pays a detach AND a hand-to-GY send before targeting. Its
// effect resolves only after the two hosts trade sides several times.
async function play({resources,coreModule},core,trial,replay) {
  const {OcgMessageType:M}=coreModule;
  const {turns,first,copy}=trial;
  const messages=[],saves=[],questions=[],events=[];
  const all=type=>messages.filter(m=>m.type===type);
  const started=()=>all(M.CHAINING).some(m=>m.code===zombie);
  const game=new NativeDuelGame({
    onAnimation(event) {
      events.push([event.type,event.stage,event.linkNumber,event.nativeMaterial,event.delta,event.target,event.zoneType,event.zoneIndex]);
    },
    onCheckpoint(record) {
      if (!started() || !(record.transition || record.priority || record.decision)) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      saves.push({text,events:events.length,questions:questions.length});
    },
    onDecision(request) {
      const p=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (p.type===M.SELECT_CHAIN) {
        const index=p.selects.findIndex(r=>r.code===reversal);
        return started() && index>=0 ? index : null;
      }
      if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      if (p.type===M.SELECT_POSITION) return coreModule.OcgPosition.FACEUP_ATTACK;
      if (p.type===M.SELECT_UNSELECT_CARD) return p.can_finish?null:0;
      if (p.type===M.SELECT_OPTION) return request.choices.at(-1).value;
      assert.equal(p.type,M.SELECT_CARD);
      if (p.min===2) return ids(request.candidates);
      if (p.selects.length===1) return [request.candidates[0].uid];
      const index=p.selects.findIndex(v=>v.overlay_sequence!=null ? v.overlay_sequence===copy
        : v.location===2 ? v.sequence===copy : v.code===cowboy);
      assert.ok(index>=0,JSON.stringify(p.selects));
      return [request.candidates[index].uid];
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:first,replay}),game.nativeError);
    const add=(code,location,sequence,position=8)=>
      game.runtime.addCard({code,controller:game.controllerForSide('player'),location,sequence,position});
    add(zombie,64,0);
    add(cowboy,64,1);
    for(let i=0;i<turns;i++) add(reversal,8,[4,3,2][i]);
    for(let i=0;i<4;i++) add(i<2?queen:celtic,4,i,1);
    add(spy,2,0);
    add(blue,2,1);
    add(blue,2,2);
    assert.ok(await game.start(),game.nativeError);
    if (!replay) {
      const materials=ids(game.playerMonsters.filter(Boolean));
      const extra=ids(game.playerExtraDeck);
      for (const uid of extra) assert.ok(await game.summonExtraDeck(uid),game.nativeError);
      assert.ok(await game.playSpellTrap(game.playerHand.find(c=>+c.id===spy).uid,1),game.nativeError);
      const hand=ids(game.playerHand);
      const action=game.getAvailableActions().nativeActions.find(a=>a.card?.nativeCode===zombie);
      assert.ok(await game.activateNativeAction(action.id),game.nativeError);
      const grave=ids(game.playerGraveyard.filter(c=>[queen,blue].includes(c.nativeCode)));
      assert.deepEqual(grave,[materials[copy],hand[copy]]);
      assert.deepEqual(ids(game.playerHand),[hand[1-copy]]);
      const hosts=[...game.playerMonsters,...game.opponentMonsters].filter(Boolean);
      assert.deepEqual(ids(hosts),turns%2?extra.reverse():extra);
      assert.deepEqual(ids(hosts[turns%2].xyzMaterials),[materials[1-copy]]);
      assert.deepEqual(ids(hosts[1-turns%2].xyzMaterials),materials.slice(2));
    }
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.deepEqual(all(M.CHAINING).map(m=>m.code),[spy,zombie,...Array(turns).fill(reversal)]);
    assert.equal(all(M.SWAP).length,turns);
    const moves=all(M.MOVE);
    const paid=moves.filter(m=>m.reason&128);
    assert.deepEqual(paid.map(m=>[m.from.location,m.to.location,m.reason&0x4000]),[[4,16,0],[2,16,0]]);
    const final={
      grave:ids(game.playerGraveyard),hand:ids(game.playerHand),field:game.runtime.queryField(),
      hosts:[...game.playerMonsters,...game.opponentMonsters].map(c=>c && [c.uid,...ids(c.xyzMaterials)]),
      moves,trace:game._record.trace,steps:game._record.steps
    };
    return {saves,events,questions,final};
  } finally { game.dispose(); }
}

export async function auditXyzSwitches() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const first of ['player','opponent']) for (const turns of [2,3]) for (const copy of [0,1]) {
    const trial={first,turns,copy};
    const source=await play(inputs,core,trial);
    const start=source.events.findIndex(e=>e[0]==='activate-monster-effect');
    const anchor=source.events.slice(start).filter(e=>e[0]==='chain-resolve' && e[2]===1);
    const current=anchor.length===2 && anchor.every(e=>e[5]===(turns%2?'opponent':'player') && e[6]==='main' && e[7]===0);
    const payments=[];
    let legacy=0,labels=0;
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
      if (point?.cost==='send') {
        if (/envoi au Cimetière/.test(resumeCheckpointLabel({record}))) labels++;
        delete point.cost;
        assert.deepEqual((await play(inputs,core,trial,record)).final,source.final);
        legacy++;
      }
    }
    const expected=[[1,1,'detach'],[1,2,'send']];
    rows.push({trial,checkpoints:source.saves.length,legacy,labels,current,payments,
      passed:current && JSON.stringify(payments)===JSON.stringify(expected) && labels===1});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditXyzSwitches();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
