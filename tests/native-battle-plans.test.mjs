import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeBattlePlans } from '../scripts/audit-native-battle-plans.mjs';
import { chooseBattleTarget, continueNativeAttack, optionalXyzBattleEffect } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('TCG multi-attack material budgets, changing protections and successive chains', async () => {
  const rows = await auditNativeBattlePlans();
  assert.deepEqual(rows.filter(row=>!row.passed),[]);
  assert.equal(rows.filter(row=>row.family==='allocation').length,32);
  assert.equal(rows.filter(row=>row.family==='protection').length,40);
  assert.equal(rows.filter(row=>row.family==='transfer' && row.replay===1 && row.transfers===2).length,8);
  assert.equal(rows.filter(row=>row.family==='reserve').length,96);
});

const face = {nativeStatus:0x400,position:'attack',controllerId:'player'};
const attacker = {...face,controllerId:'opponent',nativeCode:71218746,currentAtk:1600};
const defender = {...face,currentLevel:4,position:'defense',currentDef:2000};
const secret = {isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('Only current visible protection sources on the correct side affect the attack replay', () => {
  const replay = (source,target=defender) =>
    continueNativeAttack(attacker,[target],false,'hard',true,{monsters:[secret,source]});
  const mira = {...face,nativeCode:60181553};
  assert.equal(replay(mira),false);
  assert.equal(replay({...mira,controllerId:'opponent'}),true);
  assert.equal(replay({...mira,effectNegated:true}),true);
  assert.equal(replay({...mira,isSetFaceDown:true}),true);
  assert.equal(replay(mira,{...defender,currentLevel:0}),true);
  const skull = {...face,nativeCode:59969392};
  assert.equal(replay(skull,{...defender,currentRace:'Zombie'}),false);
  assert.equal(replay(skull,{...defender,currentRace:'Spellcaster'}),true);
  const buio = {...face,nativeCode:19000848};
  assert.equal(replay(buio,{...defender,nativeRef:{sequence:0}}),false);
  assert.equal(replay(buio,{...defender,nativeRef:{sequence:2}}),true);
});

test('Spider Shark saves the cost on an already winning ally and pays on a losing one', () => {
  const code = 37279508;
  const ref = {controller:1,location:4,sequence:2,code,position:1,description:221n};
  const shark = {...attacker,nativeCode:code,nativeRef:{sequence:2},xyzMaterials:[{}]};
  const pay = (other,locked=false) => optionalXyzBattleEffect(ref,1,{
    attack:{protectedByWaboku:locked,duel:{attacking:true,own:attacker,other,opposingLP:8000,board:{monsters:[shark]}}}
  },true);
  assert.equal(pay({...face,currentAtk:1400}),false);
  assert.equal(pay({...face,currentAtk:2000}),true);
  assert.equal(pay({...face,currentAtk:3000}),false);
  assert.equal(pay({...face,currentAtk:2000},true),false);
  assert.equal(pay({...face,currentAtk:2000,nativeCode:86221741}),false);
  assert.equal(pay(secret),false);
});

test('A two-attack estimate only ranks exposed, offered choices', () => {
  const host = {...attacker,nativeCode:56832966,currentAtk:2500,xyzMaterials:[{nativeCode:84013237},{}]};
  const board = {followers:[{...attacker,currentAtk:3000}]};
  const cards = [{...face,currentAtk:2900},{...face,currentAtk:1400}];
  const prompt = {selects:[{position:1,sequence:0},{position:1,sequence:1}]};
  const pick = p => chooseBattleTarget(p,host,ref=>cards[ref.sequence],'hard',8000,false,board);
  assert.equal(pick(prompt),1);
  assert.equal(pick({selects:[prompt.selects[0]]}),0);
  assert.equal(pick({selects:[prompt.selects[0],{position:8,get sequence(){assert.fail('Private card');}}]}),0);
});

test('A one-card draw only saves the costly counter as the sole public opposing link', () => {
  const jar = {controller:0,triggering_controller:0,triggering_location:8,location:8,
    position:5,code:83968380,description:0n};
  const answer = {controller:1,code:41420027,client_mode:0,position:10,location:8,description:0n};
  const pick = chain => counterActivationIndex({player:1,selects:[answer]},{chain,lifePoints:8000});
  assert.equal(pick([jar]),null);
  assert.equal(pick([{...jar,code:70368879}]),null);
  assert.equal(pick([{...jar,code:12580477}]),0);
  assert.equal(pick([jar,jar]),0);
  assert.equal(pick([{...jar,position:8,get code(){assert.fail('Hidden identity');}}]),0);
});
