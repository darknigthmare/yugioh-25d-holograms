import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeCombatResponses } from '../scripts/audit-native-combat-responses.mjs';
import { chooseBattleCommand, chooseBattleTarget, continueNativeAttack, nativeAttackDefenses,
  optionalXyzBattleEffect, primeDetachTarget } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Native TCG duels exercise real Xyz costs, competing immunities and successive counter traps', async () => {
  const rows = await auditNativeCombatResponses();
  assert.deepEqual(rows.filter(row => !row.passed), []);
  const xyz = rows.filter(row => row.family === 'xyz');
  assert.equal(xyz.length, 76);
  assert.equal(new Set(xyz.map(row => row.xyz)).size, 5);
  assert.equal(rows.filter(row => row.family === 'immunity').length, 64);
  const counters = rows.filter(row => row.family === 'counter');
  assert.equal(counters.length, 72);
  assert.equal(counters.filter(row => row.follow).length, 24);
  assert.deepEqual([...new Set(counters.map(row => row.links.length - (row.follow ? 2 : 0)))].sort(), [3,5,7,9]);
});

const mist = 55727845, prime = 31801517, galaxy = 93717133;
const visible = {position:'attack',nativeStatus:0x400,currentAtk:3000};
const xyz = { ...visible, nativeCode:mist, currentAtk:100, xyzMaterials:[{nativeCode:15401633}],
  nativeRef:{sequence:2,controller:1} };
const hidden = {position:'defense',isSetFaceDown:true,get nativeCode() {assert.fail('Private identity');},
  get currentAtk() {assert.fail('Private ATK');},get currentDef() {assert.fail('Private DEF');}};

test('Only an active host with materials may spend them on a public, effective activation', () => {
  const ref = {controller:1,location:4,sequence:2,code:mist,position:1,description:BigInt(mist) << 20n};
  function use(change={}, own=xyz, other=visible, protectedByWaboku=false) {
    return optionalXyzBattleEffect({...ref,...change},1,
      {attack:{protectedByWaboku,duel:{own,other,attacking:true,opposingLP:8000}}});
  }
  assert.equal(use(),true);
  for (const change of [{sequence:1},{location:16},{controller:0},{overlay_sequence:0},{position:8},{description:0n}]) {
    assert.equal(use(change),null);
  }
  assert.equal(use({},xyz,hidden),false);
  assert.equal(use({},xyz,visible,true),false);
  assert.equal(use({},xyz,{...visible,nativeCode:86221741}),false);
  assert.equal(use({},{...xyz,xyzMaterials:[]}),false);
  assert.equal(use({},{...xyz,effectNegated:true}),false);
});

test('When an alternate material is legal, keep Galaxy-Eyes under Prime Photon Dragon', () => {
  const ref = {controller:1,location:4,sequence:2,position:1};
  const link = {...ref,code:prime,triggering_controller:1,description:BigInt(prime) << 20n};
  const options = {chain:[link],selectionHint:519n};
  const selects = [{...ref,overlay_sequence:0,code:galaxy},{...ref,overlay_sequence:1,code:89631139}];
  const prompt = {selects,player:1,min:1,max:1};
  assert.deepEqual(primeDetachTarget(prompt,options),[1]);
  assert.deepEqual(primeDetachTarget({...prompt,selects:selects.toReversed()},options),[0]);
  assert.equal(primeDetachTarget(prompt,{...options,selectionHint:503n}),null);
  assert.equal(primeDetachTarget(prompt,{...options,chain:[{...link,code:mist}]}),null);
  assert.equal(primeDetachTarget({...prompt,max:2},options),null);
  for (const change of [{controller:0},{sequence:3},{overlay_sequence:null}]) {
    assert.equal(primeDetachTarget({...prompt,selects:[selects[0],{...selects[1],...change}]},options),null);
  }
});

test('A replay reevaluates active protections, position and remaining materials', () => {
  const board = {rows:[hidden,{nativeCode:39730727,nativeStatus:0x400}]};
  const normal = {...visible,isEffectMonster:false};
  const monster = {...visible,isEffectMonster:true};
  assert.equal(continueNativeAttack(xyz,[normal],false,'hard',false,board),false);
  assert.equal(continueNativeAttack(xyz,[monster],false,'hard',false,board),true);
  const attacks = {attacks:[{}],to_ep:true};
  assert.equal(chooseBattleCommand(attacks,()=>xyz,[normal],'normal',8000,false,board),null);
  assert.equal(chooseBattleCommand(attacks,()=>xyz,[monster],'normal',8000,false,board),0);
  const targets = {selects:[{position:8},{position:1,sequence:0},{position:1,sequence:1}]};
  const resolve = ref => {
    assert.notEqual(ref.position,8);
    return [normal,monster][ref.sequence];
  };
  assert.equal(chooseBattleTarget(targets,xyz,resolve,'hard',8000,false,board),2);
});

test('Continuous protection applies by name, side, level and current status only', () => {
  const soul = {nativeCode:48680970,nativeStatus:0x400,controllerId:'player'};
  const mound = {nativeCode:269012,nativeStatus:0x400};
  const monster = {...visible,currentNameCode:46986414,controllerId:'player',currentLevel:10};
  const protect = (...rows) => nativeAttackDefenses(monster,[hidden,...rows],1024);
  assert.equal(protect(soul,mound).indestructible,true);
  assert.equal(protect(soul,mound).trapsIneffective,true);
  assert.equal(protect({...soul,controllerId:'opponent'}).trapsIneffective,false);
  assert.equal(protect({...soul,effectNegated:true}).trapsIneffective,false);
  assert.equal(protect({...mound,nativeStatus:0x4000400}).indestructible,false);
  assert.equal(nativeAttackDefenses({...monster,currentLevel:9},[mound],1024).indestructible,false);
});

test('Trap Jammer is preferred only when the engine offers it. Ineligible or negated counters are conserved', () => {
  const ref = {controller:1,client_mode:0,location:8,position:10,description:0n};
  const cards = [3819470,77538567,34507039,19252988].map(code=>({...ref,code}));
  const pick = (selects,attack={}) => counterActivationIndex({player:1,selects},{lifePoints:8000,attack});
  assert.equal(pick(cards),3);
  assert.equal(pick(cards.slice(0,3)),2);
  assert.equal(pick(cards.slice(0,2)),1);
  assert.equal(pick(cards,{decree:true}),null);
  for (const change of [{controller:0},{description:1n},{location:2},{client_mode:1},{overlay_sequence:0},{position:1}]) {
    assert.equal(pick([{...cards[3],...change}]),null);
  }
});
