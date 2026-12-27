import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue=89631139, celtic=91152256, alex=43096270, evacuation=94192409, drain=82732705;
const walls=[15610297,22093873,23093604,27143874,27416701,34620088,36931229,
  49776811,62892347,78371393,79491903,81782101,90829280];
const supply=17626381, phoenix=3370104, mathematician=41386308, virgil=601193;
const wind=22093873, moon=43413875, blizzed=60161788, nova=1945387;
const ash=14558127, thunder=31786629, foolish=81439173, army=32807846;
const wiretap=34507039, jammer=77414722, bribe=77538567, trap=37576645;

// Only activate the second copy *after* a fresh ATTACK message. A
// second link, or two removals before any replay, would test another rule.
async function replay(inputs,core,trial) {
  const {target,reverse,negated} = trial;
  const M=inputs.coreModule.OcgMessageType;
  const slots=reverse?[2,1,0]:[0,1,2];
  // End Phase effects of Yubel and Naga would alter the initial board.
  // Revive the last wall in the second chain instead.
  const call=target===79491903?59919307:97077563, revive=[78371393,79491903,90829280].includes(target);
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    add(blue,'opponent',4);
    add(alex,'player',4,slots[0]);
    add(celtic,'player',4,slots[1]);
    if (revive) {
      add(target,'player',16);
      add(call,'player',8,3,8);
    } else add(target,'player',4,slots[2],4);
    for (const i of [0,1]) add(evacuation,'player',8,i,8);
    if (negated) add(drain,'player',8,2);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks=all(M.ATTACK).map(m=>m.target?.sequence);
    const replays=all(M.SELECT_YESNO).filter(m=>m.description===30n).length;
    const battles=all(M.BATTLE).length;
    const remains=game.playerMonsters.some(c=>c?.nativeCode===target);
    const expected=negated?3:2;
    const passed=attacks.length===expected && attacks[0]!==attacks[1] && (!revive || links().includes(call))
      && (negated ? game.playerMonsters.every(c=>!c) : attacks.slice(0,2).every(slot=>slots.slice(0,2).includes(slot)))
      && replays===2 && battles===Number(negated) && remains!==negated
      && all(M.CHAINING).filter(m=>m.code===evacuation && m.chain_size===1).length===2
      && all(M.ATTACK).every(m=>m.card.sequence===0) && game.opponentLP===8000;
    return {trial,attacks,replays,battles,remains,links:links(),lp:game.opponentLP,passed};
  },(p,request,messages)=>{
    const attacks=messages.filter(m=>m.type===M.ATTACK);
    if (!attacks.length) return;
    if (p.type===M.SELECT_CHAIN) {
      const paid=messages.filter(m=>m.type===M.CHAINING && m.code===evacuation).length;
      if (revive && paid===2 && !messages.some(m=>m.type===M.CHAINING && m.code===call)) {
        const index=p.selects.findIndex(r=>r.code===call);
        if (index>=0) return index;
      }
      if (paid>=attacks.length) return;
      const i=p.selects.findIndex(r=>r.code===evacuation);
      if (i>=0) return i;
    }
    if (p.type===M.SELECT_PLACE) return [request.candidates.at(reverse?-1:0).uid];
    if (p.type===M.SELECT_CARD) {
      const gy=p.selects.findIndex(r=>r.controller===0 && r.location===16 && r.code===target);
      if (gy>=0) return [request.candidates[gy].uid];
      const i=p.selects.findIndex(r=>r.controller===0 && r.location===4 && r.sequence===attacks.at(-1).target.sequence);
      assert.ok(i>=0);
      return [request.candidates[i].uid];
    }
  });
}

async function draw(inputs,core,trial) {
  const {source,target,forced,defending,accept,reverse,drawPerTurn,deckSize}=trial;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    const slot=Number(reverse);
    add(source,defending?'player':'opponent',4,defending?0:slot);
    add(target,defending?'opponent':'player',4,defending?slot:0,4);
    for(let i=0;i<forced;i++) add(supply,'opponent',8,i);
    assert.equal(await game.start(),true);
    if (defending) {
      assert.equal(await game.changePhase('battle'),true);
      assert.equal(await game.executeAttack(0,slot),true);
    } else assert.equal(await game.changePhase('end'),true);
    const beforeDraw=game.opponentDeck.length;
    const horizon=trial.difficulty==='hard'?3:1;
    for (let turn=0;turn<horizon;turn++) assert.ok(await game.changePhase('end'));
    const chosen=links().includes(defending?target:source);
    const forcedDraws=links().filter(code=>code===supply).length;
    const ai=game.controllerForSide('opponent');
    const draws=all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
    const deckOut=all(M.WIN).some(m=>m.reason===2 && m.player!==ai);
    const passed=!all(M.WIN).length && chosen===accept && forcedDraws===forced
      && beforeDraw===deckSize-forced-Number(accept)-(defending?0:drawPerTurn)
      && draws===deckSize-beforeDraw+horizon*drawPerTurn && all(M.DAMAGE_STEP_END).length>=1
      && game.opponentDeck.length===beforeDraw-horizon*drawPerTurn;
    return {trial,links:links(),chosen,beforeDraw,draws,deckOut,passed};
  });
}

async function answer(inputs,core,trial) {
  const {ai,reverse,first,counter,alternate}=trial;
  const foe=1-ai, blossom=alternate?ash+1:ash;
  const cards=[[counter,ai,8,Number(reverse)],[first,foe,8,1-Number(reverse)],[thunder,foe,2]];
  const hand=[blossom];
  if(counter===jammer) hand.push(blue);
  if(reverse) hand.reverse();
  for(const id of hand) cards.push([id,ai,2]);
  for(const id of [blue,celtic,celtic,thunder,thunder,alex]) cards.push([id,foe,1]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if(!ai) await end();
    await activate(first);
    const flags=runtime.constants.OcgQueryFlags.CODE;
    const kept=runtime.queryLocation({controller:ai,location:2,flags}).some(r=>r?.code===blossom);
    const before=runtime.queryCount(foe,2);
    await activate(thunder);
    const after=runtime.queryCount(foe,2);
    const links=messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const negated=messages.filter(m=>m.type===M.CHAIN_NEGATED).length;
    const disabled=messages.filter(m=>m.type===M.CHAIN_DISABLED).length;
    const turns=messages.filter(m=>m.type===M.NEW_TURN).length;
    const passed=kept && before===1+Number(counter===bribe) && after===before-1
      && negated===1 && disabled===1 && turns===(ai?1:2)
      && String(links)===String([first,counter,thunder,blossom]) && runtime.queryCount(ai,2)===0;
    return {trial,links,turns,kept,before,after,negated,disabled,passed};
  });
}

export async function auditNativeDoubleReplay() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for(const difficulty of ['normal','hard']) for(const reverse of [false,true]) {
    const turn={difficulty,reverse};
    // Keep both sides of the safety boundary for each difficulty,
    // including the AI's initial draw when it attacks on its own turn.
    const reserve=difficulty==='hard'?3:1;
    for(const target of walls) for(const negated of [false,true])
      await add(replay,{...turn,target,negated,family:'doubleReplay'});
    for(const target of [phoenix,mathematician,virgil]) for(const forced of [0,1,2]) for(const accept of [false,true])
      await add(draw,{...turn,target,forced,accept,source:forced?nova:blue,defending:true,
        family:'defending',drawPerTurn:1,deckSize:reserve+forced+Number(accept)});
    // Three direct attacks by Divine Wind would otherwise end the duel before the draw check.
    for(const source of [wind,moon]) for(const accept of [false,true])
      await add(draw,{...turn,source,forced:0,accept,target:blizzed,defending:false,
        family:'attacking',lp:12000,drawPerTurn:1,deckSize:1+reserve+Number(accept)});
  }
  for(const ai of [0,1]) for(const reverse of [false,true]) for(const alternate of [false,true])
    for(const [first,counter] of [[army,bribe],[foolish,bribe],[foolish,jammer],[army,jammer],[trap,wiretap],[trap,bribe]])
      await add(answer,{family:'interruptions',ai,reverse,alternate,first,counter});
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows=await auditNativeDoubleReplay();
  for(const row of rows) console.log(JSON.stringify(row));
  if(rows.some(row=>!row.passed)) process.exitCode=1;
}
