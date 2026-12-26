import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeFiveAttacks } from '../scripts/audit-native-five-attacks.mjs';
import { calculationResponse, chooseBattleCommand } from '../src/core/native/NativeBattleStrategy.js';
import { counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';

test('Five native attacks, Damage Step changes and four separate Chains with paid responses', async () => {
  const rows = await auditNativeFiveAttacks();
  assert.deepEqual(rows.filter(r=>!r.passed),[]);
  const group = name => rows.filter(r=>r.trial.family===name);
  assert.equal(group('fifth').length,40);
  assert.equal(group('allies').length,12);
  assert.equal(group('damage').length,68);
  assert.equal(group('damage').filter(row=>row.links.length>1).length,12);
  assert.equal(group('chains').length,32);
  assert.equal(group('chains').reduce((n,r)=>n+r.negated,0),128);
});

const face = {nativeStatus:0x400,position:'attack',controllerId:'player'};
const trap = {controller:1,location:8,position:10,client_mode:0,description:0n};
const secret = {isSetFaceDown:true,get nativeCode(){assert.fail('Private code');}};

test('Five-ply plans ignore concealed identities, re-evaluate stats and never mutate live projections', () => {
  const cards=[89631139,23995346,91152256,46986414,38999506,11321183];
  const attackers=cards.map((nativeCode,i)=>Object.freeze({...face,nativeCode,
    currentAtk:[3000,4500,1400,2500,2900,1800][i],controllerId:'opponent'}));
  const targets=Array.from({length:6},()=>Object.freeze({...face,currentAtk:1900,nativeCode:14898066}));
  const prompt={attacks:attackers,to_ep:true};
  const pick = (targets,lp) => chooseBattleCommand(prompt,r=>r,targets,'hard',lp);
  assert.equal(pick(targets,20000),3);
  assert.equal(pick(targets,2600),1);
  assert.equal(pick([secret,...targets],20000),3);
  assert.equal(pick(targets.map(c=>({...c,currentAtk:3500,nativeCode:24550676})),20000),1);
});

test('Calculation boosts require the current battler, a legal offer and enough LP to survive', () => {
  const code=79575620;
  const ref = {controller:1,location:4,sequence:1,position:1,client_mode:0,code,description:BigInt(code)<<20n};
  const own = {...face,nativeCode:code,nativeRef:ref,currentAtk:400,controllerId:'opponent'};
  const other = {...face,nativeCode:89631139,currentAtk:3000};
  const pick = (lifePoints,patch={},card=own,chain=[]) => calculationResponse({player:1,selects:[{...ref,...patch}]},
    {chain,lifePoints,battle:{own:card,other,opposingLP:8000,attacking:false}});
  assert.equal(pick(2000),null);
  assert.equal(pick(2001),0);
  assert.equal(pick(8000,{sequence:0}),null);
  assert.equal(pick(8000,{overlay_sequence:0}),null);
  assert.equal(pick(8000,{description:0n}),null);
  assert.equal(pick(8000,{},secret),null);
  assert.equal(pick(8000,{},own,[{...ref,code:52339733,triggering_controller:1,triggering_sequence:1}]),null);
});

test('Prefer an affordable counter over a tribute, keep the tribute when spending LP is risky', () => {
  const source = {controller:0,triggering_controller:0,triggering_location:8,location:8,
    position:5,description:0n,code:12580477};
  const pick = (lifePoints,code=source.code) => counterActivationIndex({
    player:1,selects:[{...trap,code:91078716},{...trap,code:41420027}]
  },{chain:[{...source,code}],lifePoints});
  assert.equal(pick(8000),1);
  assert.equal(pick(2000),0);
  assert.equal(pick(2000,70368879),null);
});
