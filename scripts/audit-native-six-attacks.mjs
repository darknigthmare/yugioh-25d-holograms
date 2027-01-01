import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue=89631139, ultimate=23995346, celtic=91152256, alex=43096270, mokey=27288416;
const ghost=17238333, aitsu=48202661, fusionist=1641882, evacuation=94192409;
const supply=17626381, chaser=27870033, nova=1945387, mathematician=41386308, phoenix=3370104;
const virgil=601193, blizzed=60161788, mimic=1102515, ant=6783559;
const jar=83968380, upstart=70368879, hole=53129443, raigeki=12580477, ash=14558127;
const thunder=31786629, jammer=77414722, bribe=77538567, judgment=41420027;
const sweepers=[2134346,10526791,13076804,36717258,63972571,75840616,85605684,95793022,98630720];

async function offense(inputs,core,trial) {
  const {source,reverse,replay} = trial;
  const {OcgMessageType:M} = inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    const lead=Number(reverse), strike=1-lead;
    add(source,'opponent',4,lead);
    add(ultimate,'opponent',4,strike);
    for (const [i,card] of [celtic,alex,mokey,aitsu,ghost].entries()) add(card,'player',4,i,(!replay && i===4)?1:4);
    if (replay) {
      add(fusionist,'player',4,5,4);
      add(evacuation,'player',8,3,8);
    }
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence ?? null]);
    const useful = attacks.slice(Number(replay));
    const replays = all(M.SELECT_YESNO).filter(m=>m.description===30n).length;
    const cleared = game.getMonsterEntries('player').length===0;
    const passed = cleared && useful.length===6 && useful[5][1]===null && useful[5][0]===strike
      && useful.slice(0,5).every(a=>a[0]===lead) && replays===Number(replay)
      && (!replay || attacks[0][1]!==attacks[1][1] && links().includes(evacuation))
      && game.playerLP<=trial.lp-4500 && game.opponentLP===8000 && all(M.BATTLE).length===6;
    return {trial,attacks,replays,cleared,lp:game.playerLP,passed};
  },(p,request,messages)=>{
    if (!replay) return;
    const original = messages.find(m=>m.type===M.ATTACK);
    if (!original) return;
    if (p.type===M.SELECT_CHAIN) {
      const index = p.selects.findIndex(r=>r.code===evacuation);
      if (index>=0) return index;
    }
    if (p.type===M.SELECT_CARD) {
      const index = p.selects.findIndex(r=>r.controller===0 && r.location===4 && r.sequence===original.target.sequence);
      assert.ok(index>=0);
      return [request.candidates[index].uid];
    }
  });
}

async function defending(inputs,core,trial) {
  const {source,target,reverse,extra} = trial;
  const slot = Number(reverse);
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    add(source,'player',4);
    if (extra) add(chaser,'player',4,1);
    add(target,'opponent',4,slot,4);
    add(supply,'opponent',8,slot);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,slot),true);
    const expected = [...(source===nova?[nova]:[]),...(extra?[chaser]:[]),supply,target];
    const hand = game.opponentHand.length;
    const solved = all(M.CHAIN_SOLVED).map(m=>m.chain_size);
    const passed = String(links())===String(expected) && hand===2 && game.playerHand.length===Number(source===nova)
      && game.opponentLP===8000-Number(extra)*500 && !game.opponentMonsters[slot]
      && String(solved)===String(expected.map((_,i)=>expected.length-i))
      && all(M.DAMAGE_STEP_END).length===1 && all(M.BATTLE).length===1;
    return {trial,links:links(),solved,hand,lp:game.opponentLP,passed};
  },(p,request)=>{
    if (p.type===inputs.coreModule.OcgMessageType.SELECT_CHAIN && p.forced) {
      const i=p.selects.findIndex(r=>r.code===nova);
      if (i>=0) return i;
    }
  });
}

async function attacking(inputs,core,trial) {
  const {source,target,reverse} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    add(source,'opponent',4,Number(reverse));
    add(target,'player',4,0,4);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const draw=all(M.DRAW).filter(m=>m.player===game.controllerForSide('opponent')).length;
    const solved=all(M.CHAIN_SOLVED).map(m=>m.chain_size);
    const passed=String(links())===String([target,source]) && String(solved)==='2,1'
      && draw===1 && !game.playerMonsters[0] && game.opponentLP===(target===ant?7000:8000)
      && game.playerHand.length===Number(target!==ant) && all(M.DAMAGE_STEP_END).length===1;
    return {trial,links:links(),solved,draw,lp:game.opponentLP,passed};
  });
}

async function reserve(inputs,core,trial) {
  const {ai,first,alternate,reverse} = trial;
  const foe=1-ai, answer=alternate?14558128:ash;
  const draw=[jar,upstart].includes(first);
  const cards=[[blue,ai,4,0],[answer,ai,2],[thunder,foe,2],[first,foe,8,2],
    [draw?judgment:jammer,ai,8,Number(reverse)],[bribe,ai,8,1-Number(reverse)]];
  for (const card of [blue,celtic,thunder,thunder,alex,mokey]) cards.push([card,foe,1]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if (!ai) await end();
    await activate(first);
    const flags=runtime.constants.OcgQueryFlags.CODE;
    const retained=runtime.queryLocation({controller:ai,location:2,flags}).some(r=>r?.code===answer);
    const before=runtime.queryCount(foe,2);
    await end();
    await end();
    await activate(thunder);
    const links=messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const after=runtime.queryCount(foe,2);
    const disabled=messages.filter(m=>m.type===M.CHAIN_DISABLED).length;
    const saved=runtime.queryCount(ai,4)===1;
    const lp=runtime.queryField().players[ai].lp;
    const passed=retained && saved && disabled===1 && after===before-1 && lp===(first===upstart?9000:8000)
      && runtime.queryCount(ai,8)===(draw?2:1) && runtime.queryCount(ai,2)===0
      && String(links)===String([first,...(draw?[]:[bribe]),thunder,answer]);
    return {trial,links,before,after,retained,disabled,saved,lp,passed};
  });
}

export async function auditNativeSixAttacks() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    const turn = {difficulty,reverse};
    for (const source of sweepers) for (const replay of [false,true])
      await add(offense,{...turn,source,family:replay?'replay':'sixth',lp:20000,replay});
    for (const source of [blue,nova]) for (const target of [mathematician,phoenix,virgil]) for (const extra of [false,true])
      await add(defending,{...turn,source,target,extra,family:'defending',defending:true});
    for (const source of [22093873,43413875]) for (const target of [blizzed,mimic,ant])
      await add(attacking,{...turn,source,target,family:'attacking'});
  }
  for (const ai of [0,1]) for (const first of [jar,upstart,hole,raigeki])
    for (const alternate of [false,true]) for (const reverse of [false,true])
      await add(reserve,{family:'reserve',ai,first,alternate,reverse});
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeSixAttacks();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
