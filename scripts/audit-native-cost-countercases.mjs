import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, replayHistory } from '../src/ui/DuelResume.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster').slice(0,20).flatMap(c=>[c,c]);
const bazoo=40133511,snow=55623480,trap=27174286,burial=48976825;
const blue=89631139,queen=38999506,elf=91152256,dragon=39111158;
const ids=cards=>cards.filter(Boolean).map(c=>c.uid);
const frame=e=>[e.type,e.stage,e.linkNumber,e.costLinks,e.slots,e.target,e.zoneIndex,e.delta];

// On the prepared table the first Queen was banished before activation.
// Bazoo pays a second one. Snow pays the third with six other monsters.
// Triples of identical passcodes cannot be distinguished by card name.
// The independent oracle below uses native, physical pile positions.
const cases=[
  {id:'no-trap',pick:[],links:[]},
  {id:'bury-only',bury:2,pick:[],links:[]},
  {id:'same-name-unpaid',pick:[0,1],links:[]},
  {id:'same-name-first',pick:[0,2],links:[1]},
  {id:'same-name-second',pick:[0,9],links:[2]},
  {id:'same-name-both',pick:[2,9],links:[1,2]},
  {id:'bury-first-no-credit',bury:2,pick:[0,1],links:[]},
  {id:'bury-first-keep-second',bury:2,pick:[0,8],links:[2]},
  {id:'bury-second-keep-first',bury:9,pick:[0,2],links:[1]},
  {id:'bury-old-shift-both',bury:0,pick:[1,8],links:[1,2]},
  {id:'next-chain-first',later:true,pick:[2],links:[]},
  {id:'next-chain-second',later:true,pick:[9],links:[]},
  {id:'repeat-link-old',again:true,pick:[2],links:[]},
  {id:'repeat-link-new',again:true,pick:[3],links:[1]}
];

async function play({resources,coreModule},core,t,saved) {
  const {OcgMessageType:M}=coreModule;
  const messages=[],events=[],history=[],logs=[],saves=[],questions=[];
  const all=type=>messages.filter(m=>m.type===type);
  const started=()=>all(M.CHAINING).some(m=>m.code===bazoo);
  const replay=replayHistory(null,500,{observe(turn,batch){
    for (const packet of batch) history.push(...packet.events.map(frame));
  },publish(){}});
  const firstChain=t.again?[bazoo]:[bazoo,snow,...(t.pick.length&&!t.later?[trap]:[]),...(t.bury!=null?[burial]:[])];
  const nextChain=t.again?[bazoo,trap]:t.later?[trap]:[];
  const game=new NativeDuelGame({
    onReplayBatch:replay.observe,
    onDuelStarted(){ if (saved) replay.publish((...entry)=>logs.push(entry),{handle(){}},game.playerController); },
    onAnimation(event){ events.push(frame(event)); history.push(frame(event)); },
    onLog(message,type){ if (message!=='Duel repris sur cet appareil.') logs.push([message,type]); },
    onCheckpoint(record) {
      if (!started() || !record.transition) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      saves.push({text,events:events.length,questions:questions.length});
    },
    onDecision(request) {
      const p=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (p.type===M.SELECT_CHAIN) {
        const chain=all(M.CHAIN_END).length?nextChain:firstChain;
        const index=p.selects.findIndex(r=>r.code===chain[game.chain.links.length]);
        return started() && game.chain.links.length && index>=0?index:null;
      }
      if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      if (p.type===M.SELECT_POSITION) return coreModule.OcgPosition.FACEUP_ATTACK;
      if (p.type===M.SELECT_EFFECTYN || p.type===M.SELECT_YESNO) return false;
      assert.equal(p.type,M.SELECT_CARD);
      const picks=p.selects.map((ref,i)=>({...ref,uid:request.candidates[i].uid}));
      if (picks[0].location===32) {
        const indices=p.max===3?[t.bury]:t.pick;
        return indices.map(i=>picks.find(c=>c.sequence===i).uid);
      }
      if (p.max===7) return ids(picks.filter(c=>c.location===16 && c.code!==snow));
      return [picks.find(c=>c.code===queen).uid];
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:t.first,replay:saved?.record}),game.nativeError);
    const add=(code,location,sequence,position=1)=>
      game.runtime.addCard({code,controller:game.controllerForSide('player'),location,sequence,position});
    [bazoo,blue,blue,...(t.again?[bazoo]:[])].forEach((code,i)=>add(code,4,i));
    if (t.pick.length) add(trap,8,0,8);
    if (t.bury!=null) add(burial,8,1,8);
    [queen,dragon].forEach((code,i)=>add(code,32,i));
    [queen,queen,elf,elf,elf,blue,dragon,dragon,...(t.again?[]:[snow])].forEach((code,i)=>add(code,16,i));
    assert.ok(await game.start(),game.nativeError);
    if (!saved) assert.ok(await game.activateMonsterEffect(0),game.nativeError);
    if (nextChain.length && all(M.CHAIN_END).length===1) {
      assert.ok(t.again?await game.activateMonsterEffect(3):await game.activateSetSpellTrap(0),game.nativeError);
    }
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.deepEqual(all(M.CHAINING).map(m=>m.code),[...firstChain,...nextChain]);
    assert.equal(all(M.CHAIN_END).length,nextChain.length?2:1);
    const moves=all(M.MOVE);
    const payments=moves.filter(m=>m.reason&128);
    const returns=moves.filter(m=>m.from.location===32 && m.to.location===4);
    assert.deepEqual(payments.map(m=>[m.to.location,m.to.sequence,m.card]),(t.again?[queen,queen]:
      [queen,dragon,dragon,blue,elf,elf,elf,queen]).map((code,i)=>[32,i+2,code]));
    assert.deepEqual(all(M.PAY_LPCOST).map(m=>m.amount),t.pick.length?[4000]:[]);
    assert.equal(game.playerLP,t.pick.length?4000:8000);
    const buried=moves.filter(m=>m.from.location===32 && m.to.location===16);
    assert.deepEqual(buried.map(m=>[m.from.sequence,m.card]),t.bury!=null?[[t.bury,queen]]:[]);
    const pile=Array.from({length:payments.length+2},(_,i)=>i);
    if (t.bury!=null) pile.splice(t.bury,1);
    const expected=t.pick.map(i=>pile[i]);
    const actual=returns.map(m=>pile.splice(m.from.sequence,1)[0]);
    assert.deepEqual(actual.sort((a,b)=>a-b),expected);
    assert.equal(pile.length,game.playerBanished.length);
    assert.equal(returns.filter(m=>m.card===queen).length,t.pick.length-Number(t.pick.includes(1)&&t.bury!==0));
    const final={grave:ids(game.playerGraveyard),banished:ids(game.playerBanished),
      monsters:ids(game.playerMonsters),lp:game.playerLP,field:game.runtime.queryField(),
      moves,trace:game._record.trace,steps:game._record.steps};
    return {saves,events,questions,history,logs,final};
  } finally { game.dispose(); }
}

export async function auditCostCountercases() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const first of ['player','opponent']) for (const trial of cases) {
    const t={...trial,first};
    const source=await play(inputs,core,t);
    const points=source.saves.map(s=>readDuelSave(s.text).record.transition);
    const payments=points.filter(p=>p.stage==='payment').map(p=>[p.chain,p.link,p.payments,p.cost]);
    const expected=t.again?[[1,1,1,'banish'],[2,1,1,'banish']]:
      [[1,1,1,'banish'],...Array.from({length:7},(_,i)=>[1,2,i+1,'banish'])];
    if (t.pick.length) expected.push(t.again?[2,2,1,'lp']:t.later?[2,1,1,'lp']:[1,3,1,'lp']);
    assert.deepEqual(payments,expected,t.id);
    const link=t.again?2:3;
    const groups=source.events.filter(e=>e[0]==='native-field-return');
    const costs=points.filter(p=>p.stage==='costReturn').map(p=>[p.chain,p.link]);
    const notes=source.logs.filter(([line])=>line.startsWith('Retour du bannissement au Maillon'));
    assert.equal(groups.length,t.pick.length?1:0,t.id);
    if (groups.length) assert.equal(groups[0][4].length,t.pick.length);
    assert.deepEqual(groups[0]?.[3]??[],t.links,t.id);
    assert.equal(groups[0]?.[2],t.links.length?link:undefined,t.id);
    assert.deepEqual(costs,t.links.length?[[t.again?2:1,link]]:[],t.id);
    assert.deepEqual(notes,t.links.length?[[`Retour du bannissement au Maillon ${link} après paiement `+
      (t.links.length===1?'au Maillon ':'aux Maillons ')+t.links.join(' et ')+'.','player']]:[],t.id);
    for(const [i,snapshot] of source.saves.entries()) {
      const resumed=await play(inputs,core,t,readDuelSave(snapshot.text));
      assert.deepEqual(resumed.final,source.final);
      assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
      assert.deepEqual(resumed.history,source.history);
      assert.deepEqual(resumed.logs,source.logs);
      assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
      assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(i+1).map(s=>s.text));
    }
    rows.push({id:t.id,first,payments:payments.length,returnCount:t.pick.length,costLinks:t.links,
      returnNotes:notes.length,checkpoints:source.saves.length,passed:true});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for (const row of await auditCostCountercases()) console.log(JSON.stringify(row));
}
