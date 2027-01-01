import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeBattleOutcomes } from '../scripts/audit-native-battle-outcomes.mjs';
import { chooseBattleCommand, continueNativeAttack, damageProtectionIndex, preserveMultipleAttacks } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Conditional and all-target attacks, piercing, damage modifiers and changes in counter costs in the native TCG core', async () => {
  const rows = await auditNativeBattleOutcomes();
  assert.deepEqual(rows.filter(row=>!row.passed),[]);
  assert.equal(rows.filter(row=>row.family==='all').length,56);
  assert.equal(rows.filter(row=>row.family==='conditional').length,32);
  assert.equal(rows.filter(row=>row.family==='damage').length,40);
  assert.equal(rows.filter(row=>row.family==='damage' && row.actual.every(lp=>lp===0)).length,4);
  assert.equal(rows.filter(row=>row.family==='reflection').length,12);
  assert.equal(rows.filter(row=>row.family==='chains').length,64);
});

const face = {nativeStatus:0x400,position:'attack',controllerId:'player'};
const attacker = {...face,currentAtk:3000,controllerId:'opponent'};
const swords = {...face,currentAtk:1500,currentDef:1600,nativeCode:94004268};
const trap = {controller:1,location:8,position:10,client_mode:0,description:0n};
const secret = {isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('Only public, active multiple attackers retain their Main Phase effect for later', () => {
  for (const [nativeCode,index] of [[18940556,0n],[63972571,1n]]) {
    const ref = {location:4,description:(BigInt(nativeCode)<<20n)+index};
    const pick = (targets,patch={})=>preserveMultipleAttacks(ref,{...attacker,nativeCode,...patch},targets);
    const target = {...face,currentAtk:2000};
    assert.equal(pick([target]),true);
    assert.equal(pick([target,secret]),false);
    assert.equal(pick([target,swords]),false);
    assert.equal(pick([target],{effectNegated:true}),false);
    assert.equal(pick([target],{position:'defense'}),false);
    assert.equal(pick([]),false);
  }
});

test('A reflected hit remains safe if no battle damage occurs, or if the effect is disabled', () => {
  const replay = (target,board) => continueNativeAttack(attacker,[target],false,'hard',false,board);
  assert.equal(replay(swords),false);
  assert.equal(replay({...swords,position:'defense'}),true);
  assert.equal(replay({...swords,effectNegated:true}),true);
  assert.equal(replay(swords,{rows:[secret,{...face,nativeCode:53239672}]}),true);
  const forced = chooseBattleCommand({attacks:[attacker]},r=>r,[swords],'hard',8000);
  assert.equal(forced,0);
});

test('A required GY arrival rules out a projected extra attack on a Token or under Macro Cosmos', () => {
  const attacks = [{...attacker,nativeCode:88301393,currentAtk:2800},attacker];
  const pick = (patch,rows=[]) => chooseBattleCommand({attacks,to_ep:true},r=>r,
    [{...face,currentAtk:500,...patch}],'normal',8000,false,{rows});
  assert.equal(pick({}),0);
  assert.equal(pick({isToken:true}),1);
  assert.equal(pick({isPendulumMonster:true}),1);
  assert.equal(pick({},[secret,{...face,nativeCode:30241314}]),1);
  assert.equal(pick({},[{...face,nativeCode:30241314,effectNegated:true}]),0);
});

test('Bye Bye Damage can secure a simultaneous draw, even when doubled piercing is lethal', () => {
  const prompt = {player:1,selects:[{...trap,code:20735371}]};
  const own = {...face,position:'defense',currentDef:1200};
  const other = {...attacker,nativeCode:55410871,currentAtk:4000};
  const pick = opposingLP => damageProtectionIndex(prompt,{lifePoints:5000,chain:[],battle:{own,other,opposingLP}});
  assert.equal(pick(11200),0);
  assert.equal(pick(11201),null);
});

test('The public hand count alone changes the risk of Magic Drain. Gift of Greed cannot deck out the AI', () => {
  const ref = code => ({...trap,code});
  const spell = {controller:0,triggering_controller:0,triggering_location:8,location:8,
    position:5,description:0n,code:12580477};
  const pick = (size,source=spell,ownDeckSize=8) => counterActivationIndex({
    player:1,selects:[ref(59344077),ref(41420027)]
  },{chain:[source],lifePoints:8000,opposingZones:{hand_size:size},ownDeckSize});
  assert.equal(pick(0),0);
  assert.equal(pick(1),1);
  assert.equal(pick(0,{...spell,code:5915629},1),0);
  assert.equal(pick(0,{...spell,code:5915629},2),null);
});
