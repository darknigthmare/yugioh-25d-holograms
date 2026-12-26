import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue = 89631139, ultimate = 23995346, queen = 38999506, magician = 46986414, celtic = 91152256;
const mokey = 27288416, alex = 43096270, swords = 94004268, damage = 20735371, barrier = 53239672;
const gift = 5915629, jar = 83968380, upstart = 70368879, hole = 53129443, raigeki = 12580477;
const judgment = 41420027, bribe = 77538567, jammer = 77414722, drain = 59344077;
const allCards = [2134346,10526791,11443677,12307878,13076804,15894048,18940556,
  36717258,51788412,63972571,75840616,85605684,95793022,98630720];
const conditional = [46427957,59531356,86137485,88301393,9709452,21435914,91668401,94568601];

async function multiple(inputs,core,trial) {
  const {source,family,reverse} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    const lead=Number(reverse), follow=1-lead;
    add(source,'opponent',4,lead);
    add(ultimate,'opponent',4,follow);
    add(celtic,'player',4,0,4);
    add(alex,'player',4,1,4);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence ?? null]);
    const cleared = game.playerMonsters.every(card=>!card);
    const passed = cleared && attacks.length===3 && attacks[0][0]===lead && attacks[1][0]===lead
      && attacks[2][0]===follow && attacks[2][1]==null && game.opponentLP===8000;
    return {family,...trial,attacks,cleared,lp:game.playerLP,links:links(),passed};
  });
}

async function combat(inputs,core,trial) {
  const {source,target,position,reverse,protection,expected,activate} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    const slot = Number(reverse);
    add(source,'player',4);
    add(target,'opponent',4,slot,position);
    add(damage,'opponent',8,slot,8);
    if (protection) add(protection,'opponent',8,2);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,slot),true);
    const lp = [game.playerLP,game.opponentLP];
    const activated = links().includes(damage);
    const passed = activated===activate && String(lp)===String(expected)
      && (expected[0]!==0 || game.winner==='draw') && all(M.BATTLE).length===1
      && all(M.DAMAGE_STEP_START).length===1;
    return {family:'damage',...trial,activated,actual:lp,links:links(),passed};
  });
}

async function avoid(inputs,core,trial) {
  const {source,reverse} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M})=>{
    const slot = Number(reverse);
    add(source,'opponent',4);
    add(swords,'player',4,slot);
    add(celtic,'player',4,1-slot);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => m.target?.sequence);
    const passed = attacks.length===1 && attacks[0]===1-slot && game.opponentLP===8000;
    return {family:'reflection',...trial,attacks,lp:game.opponentLP,passed};
  });
}

async function exchange(inputs,core,trial) {
  const {ai,first,second,counter,extra,reverse} = trial;
  const foe = 1-ai;
  const cards = [[blue,ai,4],[first,foe,8,0],[second,foe,8,1],[counter,ai,8,Number(reverse)],[extra,ai,8,Number(!reverse)]];
  for (const controller of [0,1]) for (const card of [raigeki,upstart,hole,raigeki]) cards.push([card,controller,1]);
  if (counter===jammer && first!==gift) cards.push([celtic,ai,2]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if (!ai) await end();
    const before = runtime.queryCount(ai,2);
    await activate(first);
    const after = runtime.queryCount(ai,2);
    const opposing = runtime.queryCount(foe,2);
    await activate(second);
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const saved = runtime.queryCount(ai,4)===1;
    const lp = runtime.queryField().players[ai].lp;
    const expectedLP=(8000+(first===upstart?1000:0))/(counter===judgment?2:1);
    const passed = saved && String(links)===String([first,second,counter]) && lp===expectedLP
      && runtime.queryCount(ai,8)===1 && runtime.queryCount(ai,2)===after-Number(counter===jammer)
      && after===before+(first===gift?2:0) && messages.filter(m=>m.type===M.CHAIN_NEGATED).length===1;
    return {family:'chains',...trial,before,after,opposing,links,lp,expectedLP,saved,passed};
  });
}

export async function auditNativeBattleOutcomes() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    const turn = {difficulty,reverse};
    for (const source of allCards) await add(multiple,{...turn,source,family:'all'});
    for (const source of conditional) await add(multiple,{...turn,source,family:'conditional'});
    for (const source of [blue,magician,queen]) await add(avoid,{...turn,source});
    for (const [source,target,position,lp,activate,expected,protection] of [
      [1546123,celtic,4,2700,false,[8000,0]],
      [1546123,celtic,4,3000,true,[2400,200]],
      [55410871,celtic,4,5000,true,[0,0]],
      [55410871,celtic,4,5000,true,[8000,5000],barrier],
      [16178681,celtic,1,1500,false,[8000,0]],
      [11765832,mokey,1,2000,false,[8000,0]],
      [31801517,celtic,1,1800,true,[5400,500]],
      [9603356,celtic,1,500,true,[6500,200]],
      [55410871,swords,4,4000,true,[3200,4000]],
      [16178681,swords,1,900,true,[7000,900]]
    ]) await add(combat,{...turn,source,target,position,lp,activate,expected,protection,defending:true});
  }
  for (const ai of [0,1]) for (const second of [hole,raigeki]) for (const reverse of [false,true]) {
    for (const first of [upstart,jar]) for (const counter of [jammer,judgment,bribe])
      await add(exchange,{ai,first,second,counter,extra:drain,reverse});
    for (const extra of [judgment,bribe]) await add(exchange,{ai,first:gift,second,counter:jammer,extra,reverse});
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeBattleOutcomes();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
