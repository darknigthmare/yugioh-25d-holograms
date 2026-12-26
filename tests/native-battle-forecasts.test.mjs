import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeBattleForecasts } from '../scripts/audit-native-battle-forecasts.mjs';
import { continueNativeAttack, damageProtectionIndex } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Native TCG four-attack plans, fresh replay targets, stacked protections and counter costs', async () => {
  const rows = await auditNativeBattleForecasts();
  assert.deepEqual(rows.filter(row=>!row.passed),[]);
  const group = name => rows.filter(row=>row.trial.family===name);
  assert.equal(group('fourth').length,56);
  assert.equal(group('fourthReplay').length,16);
  assert.equal(group('allies').length,16);
  assert.equal(group('replay').length,20);
  assert.equal(group('damage').length,36);
  assert.equal(group('chains').length,24);
  assert.equal(group('chains').reduce((n,row)=>n+row.negated,0),80);
});

const face = {nativeStatus:0x400,position:'attack',controllerId:'player'};
const trap = {controller:1,location:8,position:10,client_mode:0,description:0n};
const secret = {isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('Sanctuary applies to either side. Disabling or removing its source restores piercing', () => {
  const attacker = {...face,nativeCode:55410871,currentAtk:4000};
  const fairy = {...face,nativeCode:31305911,currentRace:'Fairy',position:'defense',currentDef:500,controllerId:'opponent'};
  const sanctuary = {...face,nativeCode:56433456};
  const replay = (target,rows) => continueNativeAttack(attacker,[target],false,'normal',false,{rows});
  assert.equal(replay(fairy,[secret,sanctuary]),false);
  assert.equal(replay(fairy,[{...sanctuary,controllerId:'opponent'}]),false);
  assert.equal(replay(fairy,[{...sanctuary,effectNegated:true}]),true);
  assert.equal(replay({...fairy,currentRace:'Zombie'},[sanctuary]),true);
  assert.equal(replay(fairy,[]),true);
});

test('Effect damage prevention checks the actual recipient after removals, negation and control changes', () => {
  const other = {...face,nativeCode:55410871,currentAtk:4000};
  const own = {...face,currentDef:1200,position:'defense',controllerId:'opponent'};
  const wombat = {...face,nativeCode:9637706};
  const pick = monsters => damageProtectionIndex({player:1,selects:[{...trap,code:20735371}]},
    {chain:[],lifePoints:5000,battle:{own,other,opposingLP:8000,board:{monsters}}});
  assert.equal(pick([secret,wombat]),null);
  assert.equal(pick([{...wombat,effectNegated:true}]),0);
  assert.equal(pick([{...wombat,controllerId:'opponent'}]),0);
  assert.equal(pick([{...wombat,controllerId:'opponent',nativeCode:12298909}]),null);
  assert.equal(pick([]),0);
});

const spell = {controller:0,triggering_controller:0,triggering_location:8,location:8,
  position:5,description:0n,code:12580477,sequence:3,triggering_sequence:3};

test('Iron Thunder checks the mirrored column, including the Extra Monster Zone, without reading identities', () => {
  const code = 12682213;
  const pick = (monsters,spells,sequence=0,source=spell) => counterActivationIndex({player:1,
    selects:[{...trap,code,description:BigInt(code)<<20n,sequence}]},
  {chain:[source],lifePoints:8000,ownZones:{monsters,spells}});
  assert.equal(pick([],[]),0);
  assert.equal(pick([null,secret],[]),null);
  assert.equal(pick({5:secret},[]),null);
  assert.equal(pick([], [null,secret]),null);
  assert.equal(pick([], [null,secret],1),0);
  assert.equal(pick([],[],0,{...spell,sequence:4}),null);
  assert.equal(pick([],[],0,{...spell,position:8}),null);
});

test("Vanity's Call only defends a counter on an opposing opening, never our own first link", () => {
  const middle = {...spell,controller:1,triggering_controller:1,code:77414722};
  const top = {...spell,code:34507039};
  const pick = chain => counterActivationIndex({player:1,selects:[{...trap,code:24838456}]},{chain,lifePoints:4001});
  assert.equal(pick([spell,middle,top]),0);
  assert.equal(pick([middle,middle,top]),null);
  assert.equal(pick([spell,{...middle,location:4},top]),null);
  assert.equal(pick([spell,middle]),null);
  assert.equal(pick([spell,middle,top,top]),null);
});
