import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, resumeCheckpointLabel, partialSelection, restoredSelection, replayHistory } from '../src/ui/DuelResume.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);
const bazoo=40133511,snow=55623480,returnTrap=27174286,tools=3819470;
const blue=89631139,queen=38999506,elf=91152256,dragon=39111158;
const ids=cards=>cards.map(c=>c.uid);
const frame=e=>[e.type,e.stage,e.linkNumber,e.target,e.zoneType,e.zoneIndex,e.delta,e.costLinks,e.slots];

// Bazoo banishes three monsters. Snow pays a further seven, sometimes
// including Bazoo itself. A return trap can bring both groups back in one
// native summon. Seven Tools can negate it, then be negated in turn.
async function play({resources,coreModule},core,trial,saved) {
  const {OcgMessageType:M}=coreModule;
  const {first,counters,remove}=trial;
  const replies=[snow,returnTrap,...Array(counters).fill(tools)];
  const messages=[],saves=[],questions=[],events=[],logs=[],partials=[],journal=[];
  const all=type=>messages.filter(m=>m.type===type);
  const started=()=>all(M.CHAINING).some(m=>m.code===bazoo);
  const encode=(record,selection)=>encodeDuelSave({record,selection,mode:'native',turn:game.turnCount,
    deck:'custom',difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
  const history=replayHistory(null,500,{observe(turn,batch){
    for (const {events} of batch) journal.push(...events.map(frame));
  },publish(){}});
  let selection=saved?.selection;
  const game=new NativeDuelGame({
    onReplayBatch:history.observe,
    onDuelStarted(){ if (saved) history.publish((...entry)=>logs.push(entry),{handle(){}},game.playerController); },
    onAnimation(event){ events.push(frame(event)); journal.push(frame(event)); },
    onLog(message,type){ if (message!=='Duel repris sur cet appareil.') logs.push([message,type]); },
    onCheckpoint(record) {
      if (!started() || !(record.transition || record.priority || record.decision)) return;
      saves.push({text:encode(record),events:events.length,questions:questions.length});
    },
    onDecision(request) {
      const p=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (p.type===M.SELECT_CHAIN) {
        const index=p.selects.findIndex(r=>r.code===replies[game.chain.links.length-1]);
        return started() && index>=0 ? index : null;
      }
      if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      if (p.type===M.SELECT_POSITION) return coreModule.OcgPosition.FACEUP_ATTACK;
      if (p.type===M.SELECT_EFFECTYN || p.type===M.SELECT_YESNO) return false;
      assert.equal(p.type,M.SELECT_CARD);
      const picks=p.selects.map((ref,i)=>({...ref,uid:request.candidates[i].uid}));
      const count=p.max;
      const chosen=picks.filter(c=>count===3 ? c.code===queen : count===7
        ? c.location!==8 && c.code!==snow && (remove || c.code!==bazoo) : true);
      // Select representatives of both payments. Returning the first
      // source must not restore its broken relation to the original slot.
      if (picks[0].location===32) chosen.sort((a,b)=>(2*Number(b.code===bazoo)+Number(b.code===queen))-(2*Number(a.code===bazoo)+Number(a.code===queen)));
      const answer=ids(chosen.slice(0,count));
      assert.equal(answer.length,count);
      if (selection) {
        const restored=restoredSelection(game._record,request,selection);
        assert.deepEqual(restored,answer.slice(0,selection.values.length));
        selection=null;
        return [...restored,...answer.slice(restored.length)];
      }
      if (!saved && count>1) {
        const {record}=readDuelSave(saves.at(-1).text);
        assert.equal(record.pending,p.type);
        for (const length of [1,count-1]) {
          const selected=partialSelection(record,request,answer.slice(0,length));
          assert.ok(selected);
          assert.equal(request.validateSelection(selected.values),length>=p.min);
          partials.push({...saves.at(-1),text:encode(record,selected)});
        }
      }
      return answer;
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:first,replay:saved?.record}),game.nativeError);
    const add=(code,location,sequence,position=8)=>
      game.runtime.addCard({code,controller:game.controllerForSide('player'),location,sequence,position});
    add(bazoo,4,0,1);
    add(returnTrap,8,0);
    for(let i=0;i<counters;i++) add(tools,8,i+1);
    [queen,queen,queen,blue,blue,blue,elf,elf,elf,dragon,dragon,snow].forEach((code,i)=>add(code,16,i,1));
    assert.ok(await game.start(),game.nativeError);
    if (!saved) assert.ok(await game.activateMonsterEffect({owner:'player',zoneType:'main',zoneIndex:0}),game.nativeError);
    assert.ok(!selection);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.deepEqual(all(M.CHAINING).map(m=>m.code),[bazoo,...replies]);
    const moves=all(M.MOVE);
    const costs=moves.filter(m=>(m.reason&128) && m.to.location===32);
    const returns=moves.filter(m=>m.from.location===32 && m.to.location===4);
    assert.equal(costs.length,10);
    assert.equal(returns.length,counters===1 ? 0 : remove?5:4);
    assert.equal(game.playerLP,4000-counters*1000);
    assert.deepEqual(all(M.CHAIN_NEGATED).map(m=>m.chain_size),counters?[2+counters]:[]);
    const final={grave:ids(game.playerGraveyard),banished:ids(game.playerBanished),
      monsters:ids(game.playerMonsters.filter(Boolean)),lp:game.playerLP,
      field:game.runtime.queryField(),moves,trace:game._record.trace,steps:game._record.steps};
    return {saves,events,questions,partials,journal,logs,final};
  } finally { game.dispose(); }
}

export async function auditCostReturns() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const first of ['player','opponent']) for(const counters of [0,1,2]) for(const remove of [true,false]) {
    const trial={first,counters,remove};
    const source=await play(inputs,core,trial);
    const payments=[],returns=[];
    for(const [i,snapshot] of [...source.saves,...source.partials].entries()) {
      const saved=readDuelSave(snapshot.text);
      const point=saved.record.transition;
      if (point?.stage==='payment') payments.push([point.link,point.payments,point.cost]);
      if (point?.stage==='costReturn') {
        assert.match(resumeCheckpointLabel(saved),/retour/i);
        returns.push(point.link);
      }
      const resumed=await play(inputs,core,trial,saved);
      assert.deepEqual(resumed.final,source.final);
      assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
      assert.deepEqual(resumed.journal,source.journal);
      assert.deepEqual(resumed.logs,source.logs);
      assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
      const offset=saved.selection ? source.saves.findIndex(s=>s.events===snapshot.events && s.questions===snapshot.questions
        && readDuelSave(s.text).record.pending===saved.record.pending && readDuelSave(s.text).record.trace===saved.record.trace)
        : saved.record.pending || saved.record.priority ? i : i+1;
      assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(offset).map(s=>s.text));
    }
    const expected=[...Array.from({length:3},(_,i)=>[1,i+1,'banish']),
      ...Array.from({length:7},(_,i)=>[2,i+1,'banish']),...Array.from({length:counters+1},(_,i)=>[3+i,1,'lp'])];
    assert.deepEqual(payments,expected);
    const group=source.events.find(e=>e[0]==='native-field-return');
    const linked=group?.[2]===3 && String(group[7])==='1,2';
    const passed=counters===1 ? !group && !returns.length : linked && String(returns)==='3';
    rows.push({trial,checkpoints:source.saves.length,partials:source.partials.length,payments:payments.length,returns,linked,passed});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditCostReturns();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
