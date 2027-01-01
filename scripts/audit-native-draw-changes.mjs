import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';

const seal=35316708, reckless=37576645, morganite=19403423, swallow=10505300;
const blue=89631139, nova=1945387, supply=17626381, wind=22093873, blizzed=60161788;
const recoveries=[91819979,36623431,50418970,56856951];

async function battle(inputs,core,trial) {
  const {effect,target,forced,defending,accept,deckSize}=trial;
  // Keep the attacker and Swallow on the field. A drawn Blue-Eyes
  // would otherwise consume both for a perfectly legal Tribute Summon.
  const smallDraw=!defending && effect===swallow;
  const setup=smallDraw ? {...trial,deckSize:deckSize-1} : trial;
  return duel(inputs,core,setup,async ({game,add,all,links,M})=>{
    if (smallDraw) add(18161786,'opponent',1);
    const ai=game.controllerForSide('opponent');
    const card=defending?target:wind;
    add(defending ? (forced?nova:blue) : wind,defending?'player':'opponent',4);
    add(target,defending?'opponent':'player',4,0,4);
    if (effect===seal) add(seal,'player',8,0,8);
    else if (effect===swallow) add(swallow,'opponent',4,1);
    else add(effect,'opponent',8,2,8);
    for(let i=0;i<forced;i++) add(supply,'opponent',8,i);
    assert.ok(await game.start());
    if (effect===seal) assert.ok(await game.activateSetSpellTrap(0));
    if (defending) {
      assert.ok(await game.changePhase('battle'));
      assert.ok(await game.executeAttack(0,0));
    } else assert.ok(await game.changePhase('end'));
    const before=game.opponentDeck.length;
    const draws=()=>all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
    const prior=draws();
    const turns=all(M.NEW_TURN).length;
    const phases=all(M.NEW_PHASE).filter(m=>m.phase===1).length;
    assert.ok(await game.changePhase('end'));
    const next=draws()-prior;
    // The human also starts one turn here, even when the AI skips its own DP.
    const skipped=all(M.NEW_TURN).length===turns+2 && all(M.NEW_PHASE).filter(m=>m.phase===1).length===phases+1;
    const deckOut=all(M.WIN).some(m=>m.reason===2 && m.player!==ai);
    const skip=effect===seal || effect===reckless;
    const chosen=links().includes(card);
    const passed=!all(M.WIN).length && links().includes(effect) && chosen===accept && skipped===skip
      && links().filter(code=>code===supply).length===forced && next===(skip?0:2)
      && before===deckSize-prior && game.opponentDeck.length===before-next;
    return {trial,links:links(),before,chosen,skipped,next,deckOut,passed};
  });
}

async function replace(inputs,core,trial) {
  const {cards,drawPerTurn,deckSize,defending}=trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    const ai=game.controllerForSide('opponent');
    cards.forEach((code,i)=>add(code,'opponent',16,i));
    assert.ok(await game.start());
    const opening=links().length;
    assert.ok(await game.changePhase('end'));
    const selected=links().filter(code=>cards.includes(code));
    const draws=all(M.DRAW).filter(m=>m.player===ai).reduce((n,m)=>n+m.drawn.length,0);
    const deckOut=all(M.WIN).some(m=>m.reason===2 && m.player!==ai);
    const returned=all(M.MOVE).filter(m=>m.from.controller===ai && m.from.location===16 && m.to.location===2);
    const use=deckSize<=drawPerTurn;
    const count=use ? Math.min(cards.length,drawPerTurn) : 0;
    const passed=!all(M.WIN).length && !opening && selected.length===count
      && returned.length===count && returned.every((m,i)=>m.card===selected[count-1-i])
      && draws===(use?0:drawPerTurn) && game.opponentDeck.length===deckSize-draws
      && all(M.NEW_TURN).length===(defending ? 4 : 3);
    return {trial,opening,selected,draws,deckOut,passed};
  });
}

export async function auditDrawChanges() {
  const inputs=await loadNativeAuditInputs();
  const core=await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows=[];
  for(const target of [3370104,41386308,601193]) for (const forced of [0,1]) {
    for(const effect of [seal,reckless,swallow,morganite]) {
      const skip=effect===seal || effect===reckless;
      for(const accept of skip?[true]:[false,true]) {
        rows.push(await battle(inputs,core,{family:'battle',target,forced,effect,accept,
          defending:true,drawPerTurn:1,deckSize:forced+Number(accept)+(skip?0:2)+(effect===reckless?2:0)}));
      }
    }
  }
  for(const effect of [reckless,swallow,morganite]) {
    const skip=effect===reckless;
    for(const accept of skip?[true]:[false,true]) {
      rows.push(await battle(inputs,core,{family:'battle',target:blizzed,forced:0,effect,accept,
        defending:false,drawPerTurn:1,deckSize:3+Number(accept)}));
    }
  }
  for (const [i,code] of recoveries.entries()) {
    for (const cards of [[code],[code,recoveries[(i+1)%recoveries.length]]]) {
      for (const defending of [false,true]) {
        for (const [drawPerTurn,deckSize] of [[1,1],[1,2],[2,1],[2,2],[2,3]]) {
          rows.push(await replace(inputs,core,{family:'replace',cards,defending,drawPerTurn,deckSize}));
        }
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const rows=await auditDrawChanges();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(row=>!row.passed)) process.exitCode=1;
}
