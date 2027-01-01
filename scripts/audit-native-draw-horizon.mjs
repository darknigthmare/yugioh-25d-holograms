import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';

const penalty=967928,seal=35316708,tools=3819470,treasure=17052477,lights=48356796;
const swallow=10505300,morganite=19403423,reckless=37576645,supply=17626381;
const dust=60082869,order=61740673,wiretap=34507039;
const profiles=[
  [[],[1,1,1]], [[treasure],[2,2,2]], [[lights,lights],[2,2,2]], [[swallow],[2,1,1]],
  [[morganite],[2,2,2]], [[seal],[0,1,1]], [[seal,treasure],[0,2,2]],
  [[seal,swallow],[0,1,1]], [[seal,morganite],[0,2,2]], [[reckless],[0,0,1]],
  [[penalty],[0,1,1]], [[penalty,seal],[0,1,1]], [[penalty,treasure],[0,2,2]],
  [[penalty,seal,treasure],[0,2,2]], [[penalty,tools],[1,1,1]],
  [[penalty,tools,treasure],[2,2,2]], [[penalty,tools,seal],[0,1,1]]
];

// Only public changes that have already happened can affect a decision.
// Run one or two AI turns first, then change which continuous effects apply
// before the battle trigger. The old rate must no longer govern the choice.
const changes=[
  [[treasure],dust,2,1], [[lights,lights],dust,2,1], [[treasure,treasure],dust,2,2],
  [[treasure],order,2,1], [[lights,lights],order,2,1], [[treasure],wiretap,2,2]
];

// Measure three actual AI Draw Phases (or their absence), including the
// optional battle draw and any compulsory draw already on its Chain.
async function battle(inputs,core,trial) {
  const {cards,target,forced,expected,accept,change,wait,oldRate,probe}=trial;
  const {OcgMessageType:M}=inputs.coreModule;
  return duel(inputs,core,trial,async ({game,add,all,links})=>{
    const ai=game.controllerForSide('opponent');
    const draws=()=>all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
    add(forced ? 1945387 : 89631139,'player',4);
    add(target,'opponent',4,0,4);
    if (probe) add(probe,'opponent',4,1,4);
    if (forced) add(supply,'opponent',8,4);
    if (cards.includes(penalty)) for (let i=0;i<4;i++) add(89631139,'opponent',2,i,8);
    for (const [i,card] of cards.entries()) {
      if (card===swallow) add(card,'opponent',4,1);
      else if ([penalty,seal,tools].includes(card)) add(card,'player',8,i,8);
      else add(card,'opponent',8,i,[reckless,morganite].includes(card)?8:1);
    }
    if (change) {
      add(change===wiretap?dust:change,'player',8,3,8);
      if (change===wiretap) add(wiretap,'player',8,4,8);
    }
    assert.ok(await game.start(),game.nativeError);
    let firstDraw=0;
    if (probe) {
      assert.ok(await game.changePhase('battle'));
      assert.ok(await game.executeAttack(0,1));
      firstDraw=draws();
    }
    if (change) {
      for (let i=0;i<wait;i++) assert.ok(await game.changePhase('end'),game.nativeError);
      assert.equal(draws()-firstDraw,wait*oldRate);
      assert.ok(await game.activateSetSpellTrap(3),game.nativeError);
    }
    for (const [i,card] of cards.entries()) {
      if (card===penalty || card===seal) assert.ok(await game.activateSetSpellTrap(i));
    }
    assert.ok(await game.changePhase('battle'));
    const initial=draws();
    assert.ok(await game.executeAttack(0,0));
    const prior=draws()-initial;
    const future=[];
    for (let i=0;i<3 && !all(M.WIN).length;i++) {
      const start=draws();
      assert.ok(await game.changePhase('end'),game.nativeError);
      future.push(draws()-start);
    }
    const deckOut=all(M.WIN).some(m=>m.reason===2 && m.player!==ai);
    const chosen=links().includes(target);
    const passed=!all(M.WIN).length && firstDraw===0 && chosen===accept && prior===Number(accept)+forced
      && cards.filter(c=>![treasure,lights].includes(c)).every(c=>links().includes(c))
      && future.length===3 && future.every((n,i)=>n===expected[i])
      && (!change || links().includes(change)) && all(M.CHAIN_NEGATED).length===Number(cards.includes(tools)||change===wiretap);
    return {trial,links:links(),firstDraw,prior,future,deckOut,passed};
  },(p,r,messages,game)=>{
    if (p.type===M.SELECT_OPTION) return r.choices[0].value;
    if (p.type===M.SELECT_CHAIN && game.chain.links.length===1) {
      const index=p.selects.findIndex(r=>r.code===tools || r.code===wiretap);
      if (index!==-1) return index;
    }
  });
}

// Replacement effects use the real number of draws *now* as a cap.
// The forecast affects whether to conserve cards, never that cap.
async function replace(inputs,core,trial) {
  const {cards,drawPerTurn,deckSize}=trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    const ai=game.controllerForSide('opponent');
    cards.forEach((card,i)=>add(card,'opponent',16,i));
    assert.ok(await game.start(),game.nativeError);
    assert.ok(await game.changePhase('end'),game.nativeError);
    const chosen=links().filter(code=>cards.includes(code));
    const draws=all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
    const returns=all(M.MOVE).filter(m=>m.from.controller===ai && m.from.location===16 && m.to.location===2);
    const count=deckSize<=3*drawPerTurn ? Math.min(cards.length,drawPerTurn) : 0;
    const passed=!all(M.WIN).length && chosen.length===count && returns.length===count
      && returns.every((m,i)=>m.card===chosen[count-1-i]) && draws===(count?0:drawPerTurn);
    return {trial,chosen,draws,passed};
  });
}

export async function auditDrawHorizon() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const [cards,expected] of profiles) for(const target of [3370104,41386308,601193]) {
    for(const forced of [0,1]) for(const accept of [false,true]) {
      const deckSize=expected[0]+expected[1]+expected[2]+Number(accept)+forced+(cards.includes(reckless)?2:0);
      const trial={cards,target,expected,accept,forced,deckSize,difficulty:'hard',drawPerTurn:1,defending:true};
      try { rows.push(await battle(inputs,core,trial)); } catch(error) { console.error(trial); throw error; }
    }
  }
  for (const [cards,change,oldRate,rate] of changes) for (const wait of [1,2]) {
    for (const target of [3370104,41386308,601193]) for (const accept of [false,true]) {
      const expected=[rate,rate,rate];
      const deckSize=wait*oldRate+3*rate+Number(accept);
      const trial={cards,change,wait,oldRate,target,expected,accept,forced:0,deckSize,difficulty:'hard',drawPerTurn:1,defending:true};
      try { rows.push(await battle(inputs,core,trial)); } catch(error) { console.error(trial); throw error; }
    }
  }
  // Same duel, same attack. With two cards per turn a deck of six cannot
  // afford the first optional draw. After the continuous effect disappears,
  // four cards are enough for one optional draw and three normal draws.
  for (const change of [dust,order]) for (const cards of [[treasure],[lights,lights]]) {
    for (const [probe,target] of [[3370104,41386308],[41386308,601193],[601193,3370104]]) {
      for (const accept of [false,true]) {
        const trial={cards,change,wait:1,oldRate:2,probe,target,expected:[1,1,1],accept,forced:0,
          deckSize:5+Number(accept),difficulty:'hard',drawPerTurn:1,defending:true};
        try { rows.push(await battle(inputs,core,trial)); } catch(error) { console.error(trial); throw error; }
      }
    }
  }
  for (const defending of [false,true]) for (const drawPerTurn of [1,2]) {
    for (const cards of [[91819979],[91819979,56856951],[91819979,56856951,50418970]]) {
      for (const deckSize of [drawPerTurn,2*drawPerTurn,3*drawPerTurn,3*drawPerTurn+1]) {
        rows.push(await replace(inputs,core,{cards,deckSize,drawPerTurn,difficulty:'hard',defending}));
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditDrawHorizon();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
