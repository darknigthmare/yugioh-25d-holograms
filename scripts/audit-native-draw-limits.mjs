import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';

const treasure=17052477,lights=48356796,force=6186304,plasma=83965310,necro=47355498,order=61740673;
const blast=91819979,burner=50418970,flare=56856951,iron=36623431,astral=45950291;
const skull=67750322,belle=73642296,called=24224830,legacy=88851326,gear=27979109;
const elf=91152256,equip=69243953;
const continuousCases=[
  [[treasure],2], [[treasure,order],1], [[force],1], [[plasma,force],0],
  [[plasma,force,order],1], [[lights,lights],2], [[lights],1]
];
function setup(add,continuous) {
  for (const [i,code] of continuous.entries()) {
    if (code===plasma) add(code,'opponent',4,1,4);
    else if (code===order) add(code,'player',8);
    else if (code===necro) add(code,'player',8,5);
    else add(code,'opponent',8,i);
  }
}
function draws(all,M,player) {
  return all(M.DRAW).filter(m=>m.player===player).reduce((n,m)=>n+m.drawn.length,0);
}
function deckOut(all,M,player) {
  return all(M.WIN).some(m=>m.reason===2 && m.player!==player);
}

async function battle(inputs,core,trial) {
  const {continuous,target,deckSize,count}=trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    const ai=game.controllerForSide('opponent');
    // Keep the attacker in hand until our turn to avoid Plasma's ignition.
    add(69140098,'player',2,0,8);
    add(target,'opponent',4,0,4);
    setup(add,continuous);
    assert.ok(await game.start(),game.nativeError);
    assert.ok(await game.summonMonster(game.playerHand[0].uid,0));
    assert.ok(await game.changePhase('battle'));
    assert.ok(await game.executeAttack(0,0));
    const prior=draws(all,M,ai);
    assert.ok(await game.changePhase('end'),game.nativeError);
    const next=draws(all,M,ai)-prior;
    const accept=deckSize>count;
    const passed=prior===Number(accept) && links().includes(target)===accept
      && next===count && !all(M.WIN).length;
    return {trial,links:links(),prior,next,deckOut:deckOut(all,M,ai),passed};
  });
}

async function replace(inputs,core,trial) {
  const {cards,continuous,deckSize,count,response,shield}=trial;
  const {OcgMessageType:M}=inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    const ai=game.controllerForSide('opponent');
    setup(add,continuous);
    cards.forEach((code,i)=>add(code,'opponent',16,i));
    if (response) add(response,'player',2,0,8);
    if (shield) add(called,'opponent',8,3,8);
    assert.ok(await game.start(),game.nativeError);
    assert.ok(await game.changePhase('end'),game.nativeError);
    const next=draws(all,M,ai);
    const moves=all(M.MOVE);
    const returned=moves.filter(m=>m.from.controller===ai && m.from.location===16 && m.to.location===2).map(m=>m.card);
    const selected=links().filter(code=>cards.includes(code) || [legacy,gear].includes(code));
    const used=deckSize<=count;
    const spell=continuous.find(code=>[legacy,gear].includes(code));
    const expected=used ? (spell?[spell]:cards.slice(0,count)) : [];
    const negated=all(M.CHAIN_NEGATED).map(m=>m.chain_size);
    const disabled=all(M.CHAIN_DISABLED).map(m=>m.chain_size);
    const blocked=continuous.includes(necro);
    const lost=!!response && !shield;
    // The pinned graveyard scripts set the draw count at activation. A
    // negation stops the recovery but cannot restore that draw. Legacy
    // and Gearbreed change it at resolution only.
    const expectedDraw=used && !(spell && lost) ? 0 : count;
    const reversed=blocked ? [] : [...(spell && used ? cards : expected)].reverse().slice(Number(lost));
    const same=(a,b)=>a.length===b.length && a.every((v,i)=>v===b[i]);
    const passed=!all(M.WIN).length && next===expectedDraw && same(selected,expected)
      && same(returned,reversed) && (!response || links().includes(response))
      && links().includes(called)===!!shield
      && same(negated,lost && response===belle?[expected.length]:[])
      && same(disabled,shield?[expected.length+1]:lost && response===skull?[expected.length]:blocked && used?[1]:[])
      && (!shield || moves.some(m=>m.to.location===32 && m.card===response));
    return {trial,selected,links:links(),returned,negated,disabled,next,deckOut:deckOut(all,M,ai),passed};
  },(p,r,messages,game)=>{
    if (p.type===M.SELECT_CHAIN) {
      const index=p.selects.findIndex(c=>c.code===response);
      if (index!==-1 && game.runtime.queryField().chain.at(-1)?.triggering_controller===game.controllerForSide('opponent')) return index;
      return null;
    }
    if (p.type===M.SELECT_CARD) {
      const index=p.selects.findIndex(c=>c.code===cards.at(-1));
      assert.ok(index>=0);
      return [r.candidates[index].uid];
    }
  });
}

async function defend(inputs,core,trial) {
  const {card,defending,response}=trial;
  const {OcgMessageType:M}=inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    // Reversing the seats tests the AI as the responder to a human recovery.
    add(elf,'player',16);
    add(card,'player',16,1);
    add(response,'opponent',2,0,8);
    assert.ok(await game.start(),game.nativeError);
    if (!defending) assert.ok(await game.changePhase('end'),game.nativeError);
    const stopped=all(response===belle?M.CHAIN_NEGATED:M.CHAIN_DISABLED).map(m=>m.chain_size);
    const passed=links().length===2 && links()[0]===card && links()[1]===response
      && stopped.length===1 && stopped[0]===1 && !all(M.DRAW).length && !all(M.WIN).length
      && !all(M.MOVE).some(m=>m.from.location===16 && m.to.location===2);
    return {trial,links:links(),stopped,passed};
  },(p,r,messages,game)=>{
    if (p.type===M.SELECT_EFFECTYN) return p.code===card && game.turnCount>1;
  });
}

export async function auditDrawLimits() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const [continuous,count] of continuousCases) {
    for(const target of [3370104,41386308,601193]) for(const deckSize of count ? [count,count+1]:[1]) {
      rows.push(await battle(inputs,core,{family:'battle',target,continuous,count,deckSize,drawPerTurn:1,defending:true}));
    }
    for(const deckSize of [1,2,3]) for(const cards of [[blast],[blast,flare]]) {
      rows.push(await replace(inputs,core,{family:'field',cards,continuous,count,deckSize,drawPerTurn:1}));
    }
  }
  for(const defending of [false,true]) {
    for(const [continuous,card] of [[[legacy],elf],[[gear],equip],[[],astral],[[necro],burner]]) {
      for (const deckSize of [1,2]) rows.push(await replace(inputs,core,
        {family:'alternate',cards:[card],continuous,deckSize,count:1,drawPerTurn:1,defending}));
    }
    for(const response of [skull,belle]) for(const shield of [true,false]) {
      for(const cards of [[blast],[burner],[iron],[flare],[astral],[blast,flare],[iron,burner]]) {
        const count=cards.length;
        rows.push(await replace(inputs,core,{family:'interrupt',cards,continuous:[],deckSize:count,
          count,drawPerTurn:count,defending,response,shield}));
      }
    }
    for(const [continuous,card] of [[[legacy],elf],[[gear],equip]]) for(const shield of [true,false]) {
      rows.push(await replace(inputs,core,{family:'interrupt',cards:[card],continuous,deckSize:1,
        count:1,drawPerTurn:1,defending,response:belle,shield}));
    }
    for(const card of [blast,burner,iron,flare,astral]) for(const response of [belle,skull]) {
      rows.push(await defend(inputs,core,{family:'defend',card,response,playerDrawPerTurn:1,defending}));
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditDrawLimits();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
