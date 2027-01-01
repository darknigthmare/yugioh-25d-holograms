import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel, xyzMaterials } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue = 89631139, ultimate = 23995346, queen = 38999506, celtic = 91152256;
const shark = 37279508, lightning = 56832966, splash = 96864105, prime = 31801517;
const drill = 71218746, waboku = 12607053, mira = 60181553, buio = 19000848, cehrmba = 12163590;
const jar = 83968380, upstart = 70368879, hole = 53129443, raigeki = 12580477;
const judgment = 41420027, bribe = 77538567, jammer = 77414722, tools = 3819470;

async function payments(inputs,core,trial) {
  const {xyz,ally,target,reverse,cost} = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    const materials = xyzMaterials.get(xyz);
    materials.forEach((card,index)=>add(card,'opponent',4,index));
    add(ally,'opponent',4,materials.length);
    add(target,'player',4,Number(reverse));
    add(celtic,'player',4,Number(!reverse));
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const host = game.opponentMonsters.find(card=>card?.nativeCode === xyz);
    const spent = host && (xyz===lightning?3:materials.length) - host.xyzMaterials.length;
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence]);
    const cleared = game.playerMonsters.every(card=>!card);
    const passed = cleared && attacks.length === 2 && spent === cost && game.opponentLP === 8000
      && links().filter(code=>code===xyz).length === Number(cost>0);
    return {family:'allocation',...trial,attacks,cleared,spent,links:links(),passed};
  });
}

async function protection(inputs,core,trial) {
  const {source,target,reverse,alone,protectedSlot} = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    const slot = reverse ? 4 : 0;
    add(drill,'opponent',4);
    if (!alone) add(drill,'opponent',4,1);
    add(waboku,'player',8,0,8);
    add(source,'player',4,2,4);
    add(target,'player',4,protectedSlot?slot:1,4);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => m.target?.sequence);
    const removed = all(M.MOVE).filter(m=>m.from.controller===game.playerController && m.from.location===4
      && m.to.location===16 && (m.reason & 0x40)).map(m=>m.card);
    const expected = alone ? [source] : [source,target];
    const passed = String(expected)===String(removed) && attacks.length===expected.length
      && links()[0]===waboku && game.opponentLP===8000 && game.playerLP===8000;
    return {family:'protection',...trial,attacks,removed,expected,passed};
  });
}

// Enemy Controller changes Mira’s side on the second declaration.
// The replay must reassess the new protection before the Damage Step.
async function transfer(inputs,core,trial) {
  const {source,target,reverse} = trial;
  const {OcgMessageType:M} = inputs.coreModule;
  const enemy = 98045062, tribute = 27288416;
  const moved = m => m.type===M.MOVE && m.card===source && m.from.location===4 && m.to.location===4
    && m.from.controller!==m.to.controller;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    add(drill,'opponent',4);
    add(drill,'opponent',4,1);
    add(source,'opponent',4,2);
    add(waboku,'player',8,0,8);
    add(enemy,'player',8,1,8);
    add(ultimate,'player',4,Number(reverse),4);
    add(target,'player',4,Number(!reverse),4);
    add(tribute,'player',4,2,4);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => m.target?.sequence);
    const transfers = all(M.MOVE).filter(moved).length;
    const replay = all(M.SELECT_YESNO).filter(m=>m.description===30n).length;
    const passed = transfers===2 && replay===1 && String(attacks)===String([Number(reverse),Number(!reverse)])
      && String(links())===String([waboku,drill,enemy])
      && game.playerMonsters[Number(!reverse)]?.nativeCode===target;
    return {family:'transfer',...trial,attacks,transfers,replay,links:links(),passed};
  }, (p,request,messages) => {
    if (p.type===M.SELECT_CHAIN && messages.some(m=>m.type===M.MOVE && m.card===ultimate && m.to.location===16)) {
      const index = p.selects.findIndex(r=>r.code===enemy);
      if (index>=0) return index;
    }
    if (p.type===M.SELECT_OPTION) return 1;
    if (p.type===M.SELECT_UNSELECT_CARD) return p.can_finish ? null : p.select_cards.findIndex(r=>r.code===tribute);
    if (p.type===M.SELECT_PLACE) return [request.candidates[0].uid];
    if (p.type===M.SELECT_CARD) {
      const index = p.selects.findIndex(r=>r.code===tribute || r.code===source);
      if (index>=0) return [request.candidates[index].uid];
    }
    return undefined;
  });
}

// The opponent first activates a one-card draw, then a board wipe.
// No counter can be borrowed from another turn or from a hidden zone.
async function reserves(inputs,core,trial) {
  const {ai,first,second,counter,extra,reverse} = trial;
  const foe = 1-ai;
  const cards = [[blue,ai,4],[first,foe,8,0],[second,foe,8,1],[counter,ai,8,Number(reverse)]];
  if (extra) cards.push([extra,ai,8,Number(!reverse)]);
  if (counter===jammer) cards.push([celtic,ai,2]);
  for (const controller of [0,1]) for (const card of [blue,queen,celtic]) cards.push([card,controller,1]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if (!ai) await end();
    await activate(first);
    await activate(second);
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const expected = [first,second,counter];
    const saved = runtime.queryCount(ai,4)===1;
    const lp = runtime.queryField().players[ai].lp;
    const expectedLP = (8000+(first===upstart?1000:0)) / (counter===judgment?2:1);
    const passed = String(expected)===String(links) && saved && lp===expectedLP
      && messages.filter(m=>m.type===M.CHAIN_NEGATED).length===1 && runtime.queryCount(ai,8)===Number(!!extra);
    return {family:'reserve',...trial,links,expected,lp,expectedLP,saved,passed};
  });
}

export async function auditNativeBattlePlans() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    for (const target of [43096270,11091375]) {
      await add(transfer,{difficulty,reverse,source:mira,target,waboku:true});
    }
    for (const [xyz,ally,target,cost] of [
      [shark,blue,queen,0],[lightning,blue,queen,0],[splash,ultimate,blue,0],[prime,99267150,ultimate,0],
      [shark,queen,blue,1],[lightning,queen,blue,2],[splash,blue,ultimate,1],[prime,blue,ultimate,1]
    ]) await add(payments,{difficulty,reverse,xyz,ally,target,cost});
    for (const [source,target] of [[mira,43096270],[mira,11091375],[buio,blue],[buio,queen],[cehrmba,ultimate]]) {
      for (const alone of [false,true]) await add(protection,{difficulty,reverse,source,target,alone,protectedSlot:true,waboku:true});
    }
  }
  for (const ai of [0,1]) for (const first of [jar,upstart]) for (const second of [hole,raigeki]) {
    for (const counter of [judgment,bribe,jammer]) for (const reverse of [false,true]) {
      await add(reserves,{ai,first,second,counter,reverse});
      const extra = counter===judgment ? tools : judgment;
      await add(reserves,{ai,first,second,counter,reverse,extra});
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeBattlePlans();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
