import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { STARTER_CARDS } from '../src/cards.js';
import { encodeDuelSave, readDuelSave, replayHistory } from '../src/ui/DuelResume.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const bazoo=40133511,trap=27174286,queen=38999506,scout=3773196,spy=7672244,brain=87910978;
const hole=22959079,blue=89631139,clash=93236220,elf=91152256;
const gungnir=15286412,garmr=88283496,sprite=16638212;
const deck=STARTER_CARDS.filter(c=>c.type==='Normal Monster' && ![blue,elf,queen].includes(Number(c.id)))
  .slice(0,20).flatMap(c=>[c,c]);
const ids=cards=>cards.filter(Boolean).map(c=>c.uid);
const frame=e=>[e.type,e.stage,e.linkNumber,e.costLinks,e.slots,e.target,e.zoneIndex,e.delta,e.summoned,e.group];

// Positions prepared before starting the core. Bazoo pays one of two
// identical copies. The Spy and Brain Control pass that copy back and
// forth. Dimensionhole can return it on a later turn, D.D. Scout Plane
// can summon itself earlier, or a full field can prevent either return.
// The remaining three openers pay a temporary banishment from the field.
const cases=[
  {id:'second-end-phase',opener:gungnir,card:garmr},
  {id:'summon-procedure',opener:sprite,card:garmr},
  {id:'temporary-cost',opener:clash,card:queen},
  {id:'temporary-cost-chain',opener:clash,card:queen,trap:true},
  {id:'standby',opener:bazoo,card:queen,trap:true},
  {id:'end-trigger',opener:bazoo,card:scout},
  {id:'standby-blocked',opener:bazoo,card:queen,trap:true,full:true},
  {id:'end-trigger-blocked',opener:bazoo,card:scout,trap:true,full:true}
];

async function play({resources,coreModule},core,t,saved) {
  const {OcgMessageType:M,OcgLocation:L,OcgPosition:P}=coreModule;
  const messages=[],events=[],history=[],logs=[],saves=[],questions=[];
  const all=type=>messages.filter(m=>m.type===type);
  const uses=code=>all(M.CHAINING).filter(m=>m.code===code).length;
  const {opener}=t;
  const control=opener===bazoo;
  const copy=t.first==='player'?1:0;
  const startTurn=2-copy;
  const replay=replayHistory(null,500,{observe(turn,batch){
    for (const packet of batch) history.push(...packet.events.map(frame));
  },publish(){}});
  const game=new NativeDuelGame({
    onReplayBatch:replay.observe,
    onDuelStarted(){ if (saved) replay.publish((...entry)=>logs.push(entry),{handle(){}},game.playerController); },
    onAnimation(event){ events.push(frame(event)); history.push(frame(event)); },
    onLog(message,type){ if (message!=='Duel repris sur cet appareil.') logs.push([message,type]); },
    onCheckpoint(record) {
      if (!uses(opener) && !(opener===sprite && game._record.steps.length)) return;
      const text=encodeDuelSave({record,mode:'native',turn:game.turnCount,deck:'custom',
        difficulty:'normal',startedAt:1,savedAt:2,match:null,clock:null});
      const command=!(record.transition||record.priority||record.decision);
      saves.push({text,events:events.length,questions:questions.length,command});
    },
    onDecision(request) {
      const p=game.pendingNativeDecision;
      questions.push([request.nativeKind,game._record.steps.length]);
      if (p.type===M.SELECT_CHAIN) {
        const index=p.selects.findIndex(r=>r.code===trap);
        if (game.chain.links.length && index>=0 && all(M.CHAINING).at(-1).code===opener) return index;
        return p.forced?0:null;
      }
      if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
      if (p.type===M.SELECT_POSITION) return P.FACEUP_ATTACK;
      if (p.type===M.SELECT_UNSELECT_CARD) return request.choices[0].value;
      if (p.type===M.SELECT_EFFECTYN || p.type===M.SELECT_YESNO) return true;
      assert.equal(p.type,M.SELECT_CARD);
      const picks=p.selects.map((ref,i)=>({...ref,uid:request.candidates[i].uid}));
      if (picks[0].location===L.GRAVE) return [picks.find(c=>c.sequence===copy).uid];
      if (picks[0].location===L.REMOVED) return ids(t.full?picks.filter(c=>c.sequence===1):picks);
      return [picks.length===1?picks[0].uid:picks.find(c=>c.code===t.card).uid];
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:'normal',aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],initialShuffleRandomUint32:()=>0,
    runtimeOptions:{coreModule,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  try {
    assert.ok(await game.initDecks(deck,deck,[],[],{startingPlayer:t.first,replay:saved?.record}),game.nativeError);
    const add=(code,location,sequence,position=1,controller=game.playerController)=>
      game.runtime.addCard({code,controller,location,sequence,position});
    if (t.trap) add(trap,L.SZONE,0,8);
    if (!control) {
      add(t.card,L.MZONE,0);
      add(blue,L.MZONE,1);
      if (opener===clash) add(blue,L.MZONE,0,1,1-game.playerController);
      add(opener,opener===gungnir?L.SZONE:L.HAND,0,8);
    } else {
      [bazoo,blue,blue,...(t.full?[blue]:[])].forEach((code,i)=>add(code,L.MZONE,i));
      [t.card,t.card].forEach((code,i)=>add(code,L.GRAVE,i));
      add(t.full?t.card:elf,L.REMOVED,0);
      [spy,brain,hole,spy,brain].forEach((code,i)=>add(code,L.HAND,i,8));
    }
    game._synchronize();
    const paid=control?game.playerGraveyard[copy].uid:game.playerMonsters[0].uid;
    const unpaid=game.playerGraveyard[1-copy]?.uid;
    const check=cards=>assert.ok(ids(cards).includes(paid),t.id+' copy at turn '+game.turnCount);
    // At a plain command boundary the checkpoint may precede publication
    // of its batch. Its full contents belong to the replayed prefix.
    const finish=ok=>{
      assert.ok(ok,game.nativeError);
      if (saves.at(-1)?.command) saves.at(-1).events=events.length;
    };
    const advance=async turn=>{
      if (game.turnCount===turn) finish(await game.changePhase('end'));
    };
    const cast=async (code,n=1)=>{
      if (uses(code)>=n) return;
      const card=game.playerHand.find(c=>c.nativeCode===code);
      finish(await game.playSpellTrap(card.uid,2));
      if (code===spy) check(game.opponentMonsters);
      if (code===brain) check(game.playerMonsters);
      if (code===hole) check(game.playerBanished);
    };
    finish(await game.start());
    if (opener===sprite) {
      const action=game.getAvailableActions().nativeActions.find(a=>a.kind==='SELECT_SPECIAL_SUMMON');
      if (action) finish(await game.activateNativeAction(action.id));
      await advance(startTurn);
      check(game.playerMonsters);
    } else if (opener===gungnir) {
      if (!uses(gungnir)) finish(await game.activateSetSpellTrap(0));
      await advance(startTurn);
      if (game.turnCount===startTurn+2) check(game.playerBanished);
      await advance(startTurn+2);
      check(game.playerMonsters);
    } else if (opener===clash) {
      await cast(clash);
      await advance(startTurn);
      check(t.trap?game.playerBanished:game.playerMonsters);
    } else {
      if (!uses(bazoo)) finish(await game.activateMonsterEffect(0));
      if (!t.trap) await advance(startTurn);
      const controlTurn=startTurn+(t.trap?0:2);
      await cast(spy);
      await cast(brain);
      await cast(hole);
      await advance(controlTurn);
      if (!t.full) {
        await cast(spy,2);
        await cast(brain,2);
        await advance(controlTurn+2);
      }
      assert.ok(ids(game.playerGraveyard).includes(unpaid));
      check(t.full?game.playerGraveyard:game.playerMonsters);
    }
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    const moves=all(M.MOVE).filter(m=>m.card===t.card);
    const changes=moves.filter(m=>m.from.location===L.MZONE && m.to.location===L.MZONE);
    const returns=moves.filter(m=>m.from.location===L.REMOVED && m.to.location===L.MZONE);
    assert.deepEqual(changes.map(m=>m.to.controller),Array.from({length:!control?0:t.full?2:6},(_,i)=>(i+copy)%2));
    const timing=m=>{
      const before=messages.slice(0,messages.indexOf(m));
      return [before.filter(p=>p.type===M.NEW_TURN).length,before.findLast(p=>p.type===M.NEW_PHASE).phase,m.reason];
    };
    const {END,STANDBY,MAIN1}=coreModule.OcgPhase;
    const expected=t.trap?[startTurn,MAIN1,2048]:opener===gungnir?[startTurn+2,END,128]:
      opener===sprite?[startTurn+1,STANDBY,128]:[startTurn,END,control?2048:128];
    const second=t.card===scout?[startTurn+2,END,2048]:[startTurn+2,STANDBY,64];
    assert.deepEqual(returns.map(timing),[expected,...(control&&!t.full?[second]:[])]);
    assert.deepEqual(moves.filter(m=>m.to.location===L.GRAVE).map(m=>m.reason),t.full?[t.card===scout?131136:132096]:[]);
    const lp=[...(t.trap?[4000]:[]),...(!control?[]:t.full?[800]:[800,800])];
    assert.deepEqual(all(M.PAY_LPCOST).map(m=>m.amount),lp);
    assert.equal(game.playerLP,8000-lp.reduce((a,b)=>a+b,0));
    const final={grave:ids(game.playerGraveyard),banished:ids(game.playerBanished),monsters:ids(game.playerMonsters),
      lp:game.playerLP,turn:game.turnCount,field:game.runtime.queryField(),messages,
      trace:game._record.trace,steps:game._record.steps,changes:changes.length};
    return {saves,events,questions,history,logs,final};
  } finally { game.dispose(); }
}

export async function auditCostDelays() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const first of ['player','opponent']) for (const trial of cases) {
    const t={...trial,first};
    const source=await play(inputs,core,t);
    const records=source.saves.map(s=>readDuelSave(s.text));
    const points=records.map(s=>s.record.transition).filter(Boolean);
    const payments=points.filter(p=>p.stage==='payment').map(p=>p.cost);
    const control=t.opener===bazoo;
    assert.deepEqual(payments,t.opener===sprite?[]:['banish',...(t.trap?['lp']:[]),...(!control?[]:t.full?['lp']:['lp','lp'])]);
    const groups=source.events.filter(e=>e[0]==='native-field-return');
    const costs=points.filter(p=>p.stage==='costReturn').map(p=>[p.chain,p.link]);
    const notes=source.logs.filter(([line])=>line.includes('après paiement'));
    const delayed=control&&!t.full;
    assert.deepEqual(groups.map(e=>e[8]),[control||!!t.trap,...(delayed?[t.card===scout]:[])]);
    assert.deepEqual(groups.map(e=>e[3]),[t.trap?[1]:undefined,...(delayed?[undefined]:[])]);
    assert.deepEqual(costs,t.trap?[[1,2]]:[]);
    assert.deepEqual(notes,t.trap?[['Retour du bannissement au Maillon 2 après paiement au Maillon 1.','player']]:[]);
    for (const [i,saved] of records.entries()) {
      const snapshot=source.saves[i],r=saved.record;
      const resumed=await play(inputs,core,t,saved);
      assert.deepEqual(resumed.final,source.final);
      assert.deepEqual(resumed.history,source.history);
      assert.deepEqual(resumed.logs,source.logs);
      assert.deepEqual(resumed.questions,source.questions.slice(snapshot.questions));
      const offset=snapshot.command||r.pending||r.priority?i:i+1;
      assert.deepEqual(resumed.events,source.events.slice(snapshot.events));
      assert.deepEqual(resumed.saves.map(s=>s.text),source.saves.slice(offset).map(s=>s.text));
    }
    rows.push({id:t.id,first,turns:source.final.turn,steps:source.final.steps.length,controls:source.final.changes,
      payments:payments.length,returns:groups.length,linked:costs.length,checkpoints:records.length,passed:true});
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for (const row of await auditCostDelays()) console.log(JSON.stringify(row));
}
