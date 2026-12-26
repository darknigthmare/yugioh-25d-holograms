import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeBattleSequences } from '../scripts/audit-native-battle-sequences.mjs';
import { chooseBattleCommand, damageProtectionIndex, useNativeBattleBoost } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Three declarations, extra attacks, one-battle protection and three separate chains in the TCG core', async () => {
  const rows = await auditNativeBattleSequences();
  assert.deepEqual(rows.filter(row=>!row.passed),[]);
  assert.equal(rows.filter(row=>row.family==='triple').length,24);
  assert.equal(rows.filter(row=>row.family==='double').length,24);
  assert.equal(rows.filter(row=>row.family==='damage').length,40);
  assert.equal(rows.filter(row=>row.family==='damage' && row.secondAttack && row.hits===2).length,8);
  assert.equal(rows.filter(row=>row.family==='chains').length,384);
  assert.equal(rows.filter(row=>row.family==='chains' && row.extra).length,192);
});

const face = {nativeStatus:0x400,position:'attack',controllerId:'player'};
const own = {...face,currentAtk:2500,controllerId:'opponent'};
const other = {...face,currentAtk:3000};
const trap = {controller:1,location:8,position:10,client_mode:0,description:0n};
const secret = {isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('Only an enabled extra attack that has not been used can support a direct finish', () => {
  const blockers = [2500,2450].map(currentDef=>({...face,position:'defense',currentDef}));
  const pick = patch => {
    const attacks = [{...own,currentAtk:2800,nativeCode:74157028,...patch},{...own,currentAtk:3000}];
    return chooseBattleCommand({attacks,to_m2:true},card=>card,blockers,'normal',3000);
  };
  assert.equal(pick({}),0);
  assert.equal(pick({hasAttacked:true}),1);
  assert.equal(pick({attacksDeclaredThisTurn:1}),1);
  assert.equal(pick({effectNegated:true}),1);
  assert.equal(pick({nativeStatus:0}),1);
});

test('A direct lethal attack keeps priority over a three-attack plan and concealed targets remain private', () => {
  const attacks = [own,{...own,can_direct:true,currentAtk:500},{...own,currentAtk:3000}];
  const pick = cards => chooseBattleCommand({attacks,to_ep:true},card=>card,cards,'hard',500);
  assert.equal(pick([secret]),1);
  assert.equal(pick([{...face,currentAtk:2000}]),1);
});

test('Bye Bye Damage must be offered, useful, affordable in LP and not negated', () => {
  const reply = (battle,patch={},lifePoints=8000,chain=[]) =>
    damageProtectionIndex({player:1,selects:[{...trap,code:20735371,...patch}]},
      {battle:{own,other,attacking:false,...battle},chain,lifePoints});
  assert.equal(reply({}),0);
  assert.equal(reply({own:{...own,currentAtk:3000}}),0);
  assert.equal(reply({own:{...own,position:'defense',currentDef:3000}}),null);
  assert.equal(reply({attacking:true}),null);
  assert.equal(reply({other:secret}),null);
  assert.equal(reply({own:secret}),null);
  assert.equal(reply({},{},500),null);
  assert.equal(reply({},{},501),0);
  assert.equal(reply({},{},8000,[{}]),null);
  for (const patch of [{code:12607053},{description:1n},{controller:0},{location:2},{position:1},{client_mode:1}])
    assert.equal(reply({},patch),null);
  const decree = {...face,nativeCode:51452091};
  assert.equal(reply({board:{rows:[secret,decree]}}),null);
  assert.equal(reply({board:{rows:[secret,{...decree,effectNegated:true}]}}),0);
});

test('Damage Step checks the affected monster, including an attack-only immunity and a disabled source', () => {
  const star = {...other,nativeCode:41517789};
  const boost = (code,battle) => useNativeBattleBoost(code,(BigInt(code)<<20n)+1n,
    {own,other:star,attacking:false,opposingLP:8000,...battle});
  assert.equal(boost(26914168,{}),false);
  assert.equal(boost(26914168,{other:{...star,effectNegated:true}}),true);
  assert.equal(boost(26914168,{attacking:true}),true);
  assert.equal(boost(37742478,{own:{...own,isEffectMonster:false},board:{rows:[{...face,nativeCode:39730727}]}}),false);
});

test('A small public burn saves the counter, but lethal damage, mixed chains and an unknown effect do not', () => {
  const spell = {controller:0,triggering_controller:0,location:8,triggering_location:8,
    position:5,description:0n,code:19523799};
  const pick = (lifePoints,chain=[spell]) =>
    counterActivationIndex({player:1,selects:[{...trap,code:41420027}]},{chain,lifePoints});
  assert.equal(pick(8000),null);
  assert.equal(pick(800),0);
  assert.equal(pick(8000,[spell,spell]),0);
  assert.equal(pick(8000,[{...spell,description:1n}]),0);
  assert.equal(pick(8000,[{...spell,position:8,get code(){assert.fail('Hidden identity');}}]),0);
});
