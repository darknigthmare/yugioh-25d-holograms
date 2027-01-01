import assert from 'node:assert/strict';
import test from 'node:test';
import { auditNativeDoubleReplay } from '../scripts/audit-native-double-replay.mjs';
import { continueNativeAttack, chooseBattleTarget } from '../src/core/native/NativeBattleStrategy.js';
import { battleDrawChoice, chooseNativeAIResponse } from '../src/core/native/NativeDuelDecisions.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Successive native replays, optional draws before a real Draw Phase, and two answers in one turn',async()=>{
  const rows=await auditNativeDoubleReplay();
  assert.deepEqual(rows.filter(r=>!r.passed),[]);
  const group=family=>rows.filter(r=>r.trial.family===family);
  const replay=group('doubleReplay');
  assert.equal(replay.length,104);
  assert.ok(replay.every(r=>r.replays===2 && r.battles===Number(r.trial.negated)));
  assert.equal(replay.filter(r=>r.links.some(code=>[97077563,59919307].includes(code))).length,24);
  assert.equal(group('defending').length,72);
  assert.equal(group('attacking').length,16);
  const draws=rows.filter(r=>r.trial.drawPerTurn===1);
  assert.ok(draws.every(r=>!r.deckOut && r.beforeDraw===(r.trial.difficulty==='hard'?3:1)));
  assert.equal(draws.filter(r=>r.chosen).length,44);
  assert.equal(group('interruptions').length,48);
  assert.ok(group('interruptions').every(r=>r.kept && r.negated===1 && r.disabled===1));
});

const attack={controllerId:'opponent',nativeCode:89631139,position:'attack',nativeStatus:0x400,currentAtk:3000};
const wall={controllerId:'player',nativeCode:36931229,position:'defense',nativeStatus:0x400,currentAtk:0,currentDef:2400};
const hidden={isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('A protected defender can still take piercing damage or be removed before damage calculation',()=>{
  const pick=(target,card=attack)=>continueNativeAttack(card,[target],false,'hard');
  assert.equal(pick(wall),false);
  assert.equal(pick({...wall,effectNegated:true}),true);
  assert.equal(pick(wall,{...attack,nativeCode:55410871}),true);
  assert.equal(pick(wall,{...attack,nativeCode:71218746,currentAtk:1600}),true);
  assert.equal(pick({...wall,nativeCode:78371393,position:'attack'}),false);
  assert.equal(pick({...wall,nativeCode:90829280},{...attack,nativeCode:55410871}),false);
  assert.equal(pick({...wall,nativeCode:79491903,position:'attack'}),true);
  assert.equal(pick(hidden),true);
  assert.equal(chooseBattleTarget({selects:[{position:4},{position:8}]},attack,
    ref=>ref.position===4?wall:assert.fail('Private target'),'normal',8000),1);
});

test('Own pending draws and the actual next turn draw count are reserved independently',()=>{
  const ref={code:41386308,controller:1,location:16,position:5,description:221n};
  const link={code:17626381,controller:1,triggering_controller:1,location:8,position:5};
  const secret={...link,position:8,get code(){assert.fail('Private source');}};
  const pick=(ownDeckSize,nextDraw,chain=[])=>battleDrawChoice(ref,1,{ownDeckSize,nextDraw,chain},true);
  assert.equal(pick(1,0),true);
  assert.equal(pick(1,1),false);
  assert.equal(pick(2,2),false);
  assert.equal(pick(3,2,[link]),false);
  assert.equal(pick(4,2,[link]),true);
  assert.equal(pick(2,1,[secret,{...link,triggering_controller:0}]),true);
});

const spell={controller:0,triggering_controller:0,location:8,triggering_location:8,
  position:5,code:81439173,description:81439173n<<20n};
const trap={controller:1,location:8,sequence:0,position:8,client_mode:0,description:0n};
test('Saving Ash excludes risky payment, an unavailable counter, a hidden source or a mixed Chain',()=>{
  const pick=(code,hand,opposing=1,chain=[spell],attack={})=>counterActivationIndex(
    {player:1,selects:[{...trap,code}]},
    {chain,preserveAsh:true,attack,ownZones:{hand_size:hand},opposingZones:{hand_size:opposing},lifePoints:8000});
  assert.equal(pick(77414722,1),null);
  assert.equal(pick(77414722,2),0);
  assert.equal(pick(59344077,1),null);
  assert.equal(pick(59344077,1,0),0);
  assert.equal(pick(41420027,1),null);
  assert.equal(pick(77538567,1),0);
  assert.equal(pick(77538567,1,1,[spell,spell]),null);
  assert.equal(pick(77538567,1,1,[{...spell,position:8,get code(){assert.fail('Private source');}}]),null);
  assert.equal(pick(77538567,1,1,[spell],{decree:true}),null);
});

test('The pending discard retains Ash over the other hand response in either order',()=>{
  for (const order of [[14558127,24508238],[24508238,14558127]]) {
    const prompt={type:15,player:1,min:1,max:1,selects:order.map((code,sequence)=>({code,controller:1,location:2,sequence}))};
    const answer=chooseNativeAIResponse(prompt,{selectionHint:501n});
    assert.deepEqual(answer.indicies,[order.indexOf(24508238)]);
  }
});
