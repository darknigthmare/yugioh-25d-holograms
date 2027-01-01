import test from 'node:test';
import assert from 'node:assert/strict';
import { auditNativeSixAttacks } from '../scripts/audit-native-six-attacks.mjs';
import { battleDrawChoice, resolveNativeDuelPrompt } from '../src/core/native/NativeDuelDecisions.js';
import { minorDraw, counterActivationIndex } from '../src/core/native/NativeDisruptionStrategy.js';
import { chooseBattleCommand } from '../src/core/native/NativeBattleStrategy.js';

test('Six native battles, replays, simultaneous mandatory and optional effects and next-turn conservation', async () => {
  const rows=await auditNativeSixAttacks();
  assert.deepEqual(rows.filter(r=>!r.passed),[]);
  const group = name => rows.filter(r=>r.trial.family===name);
  assert.equal(group('sixth').length,36);
  assert.equal(group('replay').length,36);
  assert.ok(group('replay').every(r=>r.replays===1 && r.attacks.length===7 && r.attacks[0][1]!==r.attacks[1][1]));
  assert.equal(group('defending').length,48);
  assert.equal(group('defending').filter(r=>r.links.length===4).length,12);
  assert.equal(group('attacking').length,24);
  assert.equal(group('reserve').length,32);
});

const trap = {controller:1,location:8,position:10,client_mode:0,description:0n};
const publicLink = {controller:0,triggering_controller:0,triggering_location:8,
  location:8,position:5,description:0n,code:70368879};

test('The sixth attack beats the early damage line, and concealed identities stay private', () => {
  const cards=[{nativeCode:10526791,currentAtk:2600},{nativeCode:23995346,currentAtk:4500}]
    .map(c=>({...c,position:'attack',nativeStatus:0x400,controllerId:'opponent'}));
  const targets=[91152256,43096270,27288416,48202661,17238333].map((nativeCode,i)=>({
    nativeCode,controllerId:'player',nativeStatus:0x400,currentDef:[1200,100,100,100,400][i],
    currentAtk:[1400,2000,300,100,550][i],position:i===4?'attack':'defense'
  }));
  const pick = (targets,lp) => chooseBattleCommand({attacks:cards,to_ep:true},r=>r,targets,'normal',lp);
  assert.equal(pick(targets,20000),0);
  assert.equal(pick(targets,3900),1);
  assert.equal(pick([...targets,{isSetFaceDown:true,get nativeCode(){assert.fail('Private identity');}}],20000),1);
});

test('Optional battle draws reserve committed own draws and require the precise face-up offer', () => {
  const ref = {controller:1,location:16,position:5,code:41386308,description:(41386308n<<20n)+1n};
  const link={...publicLink,code:17626381,controller:1,triggering_controller:1};
  const pick = (count,chain,patch={},single=false)=>battleDrawChoice({...ref,...patch},1,
    {chain,ownDeckSize:count},single);
  assert.equal(pick(1,[link]),false);
  assert.equal(pick(2,[link]),true);
  assert.equal(pick(1,[publicLink]),true);
  assert.equal(pick(0,[],{description:221n},true),false);
  assert.equal(pick(2,[link,link]),false);
  assert.equal(pick(3,[link,link]),true);
  for (const patch of [{overlay_sequence:0},{controller:0},{position:8},{description:0n},{location:4}])
    assert.equal(pick(2,[link],patch),null);
  const hidden = {controller:0,location:2,get code(){assert.fail('Private identity');}};
  assert.equal(battleDrawChoice(hidden,1,{}),null);
});

test('The single-draw exception applies only to a lone, visible opposing activation', () => {
  assert.equal(minorDraw([publicLink],1),true);
  assert.equal(minorDraw([{...publicLink,code:83968380}],1),true);
  assert.equal(minorDraw([publicLink,publicLink],1),false);
  assert.equal(minorDraw([publicLink],0),false);
  const hidden = {...publicLink,position:8,get code(){assert.fail('Private identity');}};
  assert.equal(minorDraw([hidden],1),false);
  assert.equal(minorDraw([{...publicLink,code:55144522}],1),false);
});

test('Jammer still protects the board alone, and checks only the last card in its own hand with an alternative', async () => {
  const jammer={...trap,code:77414722,sequence:0}, bribe={...trap,code:77538567,sequence:1};
  const chain=[{...publicLink,code:12580477}];
  const prompt={type:16,player:1,selects:[jammer,bribe],forced:false};
  const calls=[];
  const runtime={pendingPrompt:prompt,constants:{OcgQueryFlags:{CODE:1}},
    queryField:()=>({chain,players:[{hand_size:3},{hand_size:1,lp:8000}]}),
    queryCard(query){calls.push(query);return {code:14558127};}};
  const result=await resolveNativeDuelPrompt({prompt,runtime,side:'opponent'});
  assert.equal(result.index,1);
  assert.deepEqual(calls,[{controller:1,location:2,sequence:0,flags:1}]);
  assert.equal(counterActivationIndex({...prompt,selects:[jammer]},{lifePoints:8000,chain,lastHandResponse:true}),0);
  assert.equal(counterActivationIndex(prompt,{lifePoints:8000,chain,lastHandResponse:false}),0);
});
