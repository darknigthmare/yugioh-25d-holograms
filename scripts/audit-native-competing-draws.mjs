import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';

const blast=91819979,flare=56856951,tiger=66499018,legacy=88851326,gear=27979109,flame=99899504,burning=26293219;
const astral=45950291,elf=91152256,equip=69243953,force=6186304,plasma=83965310,treasure=17052477;
const order=61740673,skull=67750322,belle=73642296,penalty=967928,tools=3819470;
const draws=(all,M,ai)=>all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
const deckOut=(all,M,ai)=>all(M.WIN).some(m=>m.reason===2 && m.player!==ai);
const same=(a,b)=>a.length===b.length && a.every((value,i)=>value===b[i]);

// Each line gives the starting cards, useful recoveries in order and the
// number of regular draws under the continuous effects. The native scripts
// offer the replacements and perform all negations, movement and summons.
const cases=[
  [[legacy,elf,blast,flare],[blast,flare]],
  [[gear,equip,blast,flare],[blast,flare]],
  [[legacy,elf,blast,flare,order],[blast,flare]],
  [[gear,equip,blast,flare,order],[blast,flare]],
  [[legacy,elf,blast,flare,treasure],[blast,flare],2],
  [[legacy,elf,blast,flare,force,plasma],[blast,flare],0],
  [[legacy,elf,blast,flare,force,plasma,order],[blast,flare]],
  [[gear,equip,tiger,order],[tiger]],
  [[legacy,elf,order],[]],
  [[gear,equip,order],[]],
  [[flame,burning],[flame]],
  [[flame,burning,force,plasma],[],0],
  [[tiger],[tiger]],
  [[tiger,blast],[tiger,blast]],
  [[blast,tiger],[tiger,blast]],
  [[tiger,astral],[tiger]],
  [[astral,tiger],[tiger]],
  [[astral,blast,flare],[blast,flare]]
];

async function compete(inputs,core,trial) {
  const {cards,orderLinks,count,deckSize,response}=trial;
  const {OcgMessageType:M}=inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    const ai=game.controllerForSide('opponent');
    let grave=0,monsters=0,spells=0;
    for (const code of cards) {
      if ([force,legacy,gear,treasure].includes(code)) add(code,'opponent',8,spells++);
      else if (code===order) add(code,'player',8);
      else if ([plasma,flame].includes(code)) add(code,'opponent',4,monsters++,4);
      else add(code,'opponent',16,grave++);
    }
    if (response) add(response,'player',2,0,8);
    assert.ok(await game.start(),game.nativeError);
    const opening=links().length;
    assert.ok(await game.changePhase('end'),game.nativeError);
    const selected=links().filter(code=>cards.includes(code));
    const moves=all(M.MOVE).filter(m=>m.from.controller===ai && m.from.location===16 && [2,4].includes(m.to.location))
      .map(m=>[m.card,m.to.location]);
    const drawn=draws(all,M,ai);
    const chosen=deckSize<=count ? orderLinks.slice(0,count) : [];
    const negated=all(response===belle?M.CHAIN_NEGATED:M.CHAIN_DISABLED).map(m=>m.chain_size);
    const returned=[...chosen].reverse().slice(Number(!!response))
      .map(code=>[code===flame?burning:code,code===tiger?4:2]);
    const passed=!opening && !all(M.WIN).length && same(selected,chosen)
      && drawn===(chosen.length ? 0 : count)
      && (!response || (links().includes(response) && same(negated,[chosen.length])))
      && moves.length===returned.length && moves.every((move,i)=>same(move,returned[i]));
    return {trial,selected,moves,drawn,negated,deckOut:deckOut(all,M,ai),passed};
  },(p,r,messages,game)=>{
    if (p.type===M.SELECT_CHAIN && response
      && game.runtime.queryField().chain.at(-1)?.triggering_controller===game.controllerForSide('opponent')) {
      const index=p.selects.findIndex(r=>r.code===response);
      if (index!==-1) return index;
    }
  });
}

// Penalty Game! blocks a draw without skipping the phase. The alternative
// mode or a negated activation must leave the ordinary draw budget intact.
async function penaltyGame(inputs,core,trial) {
  const {target,option,counter,count,deckSize}=trial;
  const {OcgMessageType:M}=inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    const ai=game.controllerForSide('opponent');
    add(69140098,'player',2,0,8);
    add(target,'opponent',4,0,4);
    add(penalty,'player',8,0,8);
    if (counter) add(tools,'player',8,1,8);
    if (count===2) add(treasure,'opponent',8);
    for (let i=0;i<4;i++) add(89631139,'opponent',2,i,8);
    assert.ok(await game.start(),game.nativeError);
    assert.ok(await game.activateSetSpellTrap(0));
    assert.ok(await game.summonMonster(game.playerHand[0].uid,0));
    assert.ok(await game.changePhase('battle'));
    assert.ok(await game.executeAttack(0,0));
    const prior=draws(all,M,ai);
    const phases=all(M.NEW_PHASE).filter(m=>m.phase===1).length;
    assert.ok(await game.changePhase('end'));
    const next=draws(all,M,ai)-prior;
    const required=option===0 && !counter ? 0 : count;
    const accept=deckSize>required;
    const passed=!all(M.WIN).length && prior===Number(accept) && links().includes(target)===accept
      && links()[0]===penalty && links().includes(tools)===counter
      && same(all(M.CHAIN_NEGATED).map(m=>m.chain_size),counter?[1]:[])
      && next===required && all(M.NEW_PHASE).filter(m=>m.phase===1).length===phases+2;
    return {trial,links:links(),prior,next,deckOut:deckOut(all,M,ai),passed};
  },(p,r,messages,game)=>{
    if (p.type===M.SELECT_OPTION) return r.choices[option].value;
    if (p.type===M.SELECT_CHAIN && counter && game.chain.links.length===1) {
      const index=p.selects.findIndex(r=>r.code===tools);
      if (index!==-1) return index;
    }
  });
}

export async function auditCompetingDraws() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for (const defending of [false,true]) {
    for (const [cards,orderLinks,fixed] of cases) {
      for (const drawPerTurn of fixed==null?[1,2]:[1]) {
        const count=fixed??drawPerTurn;
        // A disabled Spell without any other recovery cannot rescue an
        // undersized deck. Exercise the pass at the boundary instead.
        for (const deckSize of count===0?[1]:count===2 && orderLinks.length?[1,2,3]:[count,count+1]) {
          rows.push(await compete(inputs,core,{family:'competition',cards,orderLinks,count,deckSize,drawPerTurn,defending}));
        }
      }
    }
    for (const response of [skull,belle]) for (const [cards,orderLinks] of cases.slice(0,5)) {
      for (const deckSize of [1,2]) rows.push(await compete(inputs,core,{family:'interrupt',cards,orderLinks,
        count:2,deckSize,drawPerTurn:cards.includes(treasure)?1:2,defending,response}));
    }
  }
  for (const target of [3370104,41386308,601193]) for (const count of [1,2]) {
    for (const option of [0,1]) for (const counter of [false,true]) for (const deckSize of [count,count+1]) {
      rows.push(await penaltyGame(inputs,core,{family:'penalty',target,count,option,counter,deckSize,drawPerTurn:1,defending:true}));
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditCompetingDraws();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
