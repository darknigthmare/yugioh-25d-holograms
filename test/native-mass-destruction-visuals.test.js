import { resolveDuelSoundCue } from '../src/ui/DuelSoundCues.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Matrix4, PerspectiveCamera, Scene } from 'three';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { battleAttack, endTurn, enterBattle, makeSession, perform } from '../scripts/native-field-audit-harness.mjs';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { RealDuelView } from '../src/ui/RealDuelView.js';

const inputs = await loadNativeAuditInputs();
const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
const fixtures = [
  [17655904, 'burst-stream','focus-beams',['1m0','1m1','1m2','1m4','1e5']],
  [2314238, 'dark-magic-attack','focus-beams',['1s1','1f0']],
  [49702428, 'burning-attack','flame-helix',['1m0','1m1','1m4','1e5']],
  [75190122, 'burning-magic','flame-helix',['1m0','1m1','1m2','1m4','1e5','1s1','1f0']],
  [69162969, 'lightning-vortex','spiral-discharge',['1m0','1m1','1m4','1e5']],
  [18591904, 'final-destiny','falling-shards',['0m1','0s4','1m0','1m1','1m2','1m4','1e5','1s1','1f0']],
  [38411870, 'needle-ceiling','falling-shards',['0m0','1m0','1m1','1m4','1e5']],
  [1224927, 'catastrophe','spiral-discharge',['1s1','1f0']],
  [12580477, 'raigeki', 'lightning-forks', ['1m0', '1m1', '1m2', '1m4', '1e5']],
  [53129443, 'dark-hole', 'gravity-core', ['0m1', '0e5', '1m0', '1m1', '1m2', '1m4', '1e5']],
  [18144506, 'feather-duster', 'feather-sweep', ['1s1', '1f0']],
  [14532163, 'lightning-storm', 'lightning-forks', ['1m0', '1m1', '1e5'], 0],
  [14532163, 'lightning-storm', 'lightning-forks', ['1s1', '1f0'], 1],
  [19613556, 'heavy-storm', 'tornado-funnels', ['0s4', '1s1', '1f0']],
  [44095762, 'mirror-force', 'reflected-rays', ['1m0', '1m1', '1e5']],
  [53582587, 'torrential-tribute', 'water-spouts', ['0m0', '1m0', '1m1', '1m2', '1m4', '1e5']]
];

async function duel(code, option, protection) {
  const s = await makeSession(inputs, core, 'destruction ' + code);
  try {
    // Attack, Set, Defense, shared Extra, Set Spell and Field Spell coexist.
    s.add(74677422, 1, 4, 0).add(89631139, 1, 4, 1).add(46986414, 1, 4, 2, 8)
      .add(70781052, 1, 4, 4, 4).add(77637979, 1, 4, 5)
      .add(14087893, 1, 8, 1, 8).add(80921533, 1, 8, 5);
    if ([44095762,1224927].includes(code)) {
      s.add(code, 0, 8, 2, 8).baseDecks().start();
      endTurn(s); enterBattle(s);
      battleAttack(s, 89631139, null, { chainCodes: [code] });
    } else if ([38411870,53582587].includes(code)) {
      s.add(code, 1, 8, 2, 8).add(91152256, 0, 2).baseDecks().start();
      perform(s, 'summon', 91152256, { chainCodes: [code] });
    } else {
      if (![14532163, 14532164].includes(code)) s.add(89631139, 0, 4, 1).add(14087893, 0, 8, 4, 8);
      if ([2314238,75190122].includes(code)) s.add(46986414,0,4,0);
      if ([49702428,75190122].includes(code)) s.add(38033121,0,4,2);
      if (code === 69162969) s.add(91152256,0,2);
      if (code === 18591904) for (const id of [91152256,97590747,89631139,46986414,70781052]) s.add(id,0,2);
      if (code === 53129443) s.add(77637979, 0, 4, 5);
      if (protection === 30576089) s.add(protection, 1, 4, 3);
      if (protection === 6853254) s.add(protection, 1, 16);
      if (protection === 41420027) s.add(protection, 1, 8, 2, 8);
      s.add(code, 0, 2).baseDecks().start();
      perform(s, 'activate', code, { option, chainCodes: [41420027] });
    }
    assert.deepEqual(s.duel.errors, []);
    assert.ok(s.messages.some(m => m.type === 70 && m.code === code));
    return s.messages;
  } finally { s.duel.close(); }
}

function eventsFor(messages, playerController = 0) {
  const ctx = createNativeVisualContext({ playerController, getCardMetadata: id => inputs.resources.metadata.get(id) });
  return messages.flatMap(m => translateNativeVisualEvents(m, ctx).events);
}

function slotsFor(names, playerController) {
  return names.map(([controller, zone, index]) => {
    const owner = Number(controller) === playerController ? 'player' : 'opponent';
    return { owner, zoneType: { m: 'main', s: 'spell', f: 'field', e: 'extra' }[zone],
      zoneIndex: zone === 'e' ? (owner === 'player' ? 0 : 1) : Number(index) };
  });
}

function viewFixture(t) {
  const documentRef = { hidden: false };
  const windowRef = { performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  const view = new RealDuelView({ documentRef, windowRef, enable3D: false });
  const scene = new RealDuelScene3D({ documentRef, windowRef });
  scene.scene = new Scene();
  scene.camera = new PerspectiveCamera();
  scene.renderer = { render() {} };
  scene.active = true;
  view.scene3D = scene;
  view.gameState = {};
  view.active = true;
  t.after(() => view.dispose());
  return { view, scene };
}

for (const [code, id, motif, names, option] of fixtures) {
  test('WASM ' + id + (option == null ? '' : ' option ' + option) + ' emits one effect on the vacated slots only', async t => {
    const messages = await duel(code, option);
    if (code === 44095762) assert.equal(messages.some(m => m.type === 111), false, 'attack never hits');
    for (const player of [0, 1]) {
      const { view, scene } = viewFixture(t);
      const events = eventsFor(messages, player);
      const declaration = events.find(e => e.type === 'activate' && Number(e.card.id) === code);
      const results = events.filter(e => e.type === 'native-mass-destruction');
      assert.equal(results.length, 1);
      const [result] = results;
      assert.equal(resolveDuelSoundCue(result).id,'mass-'+id);
      assert.equal(result.sourceSide, declaration.target);
      assert.equal(result.sourceZoneIndex, declaration.zoneIndex);
      assert.deepEqual(result.slots, slotsFor(names, player));
      assert.ok(Object.isFrozen(result.slots) && result.slots.every(Object.isFrozen));
      assert.equal(view.playAnimation(declaration), true);
      assert.equal(scene._combatEffects[0].profile.id, [44095762, 53582587,38411870,1224927].includes(code) ? 'trap-rune' : 'spell-rune');
      for (const event of events.filter(e => e.type === 'destroy')) {
        assert.equal(view.playAnimation(event), true, 'no duplicate DOM explosion');
        assert.equal(createPublicCombatVisual(event, {}), null);
      }
      assert.equal(scene._combatEffects.length, 1);
      assert.equal(view.playAnimation(result), true);
      assert.equal(view.playAnimation({ ...result }), false);
      assert.equal(scene._combatEffects.length, 2);
      const effect = scene._combatEffects[1];
      assert.equal(effect.profile.id, id);
      assert.equal(effect.group.getObjectByName('impact-wave'), undefined, 'no stray impact on the caster');
      assert.ok(effect.group.children.length <= 6);
      const batch = effect.group.getObjectByName(motif);
      const rings = effect.group.getObjectByName('destruction-footprints');
      assert.equal(rings.count, names.length);
      effect.update(.31);
      const before = batch.instanceMatrix.array.slice();
      effect.update(.68);
      assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
      assert.notDeepEqual(batch.instanceMatrix.array, before);
      const transform = new Matrix4();
      result.slots.forEach((slot, index) => {
        rings.getMatrixAt(index, transform);
        const [x, , z] = scene._destructionEndpoint(slot);
        assert.ok(Math.abs(transform.elements[12] + effect.group.position.x - x) < 1e-5);
        assert.ok(Math.abs(transform.elements[14] + effect.group.position.z - z) < 1e-5);
      });
      let disposed = 0;
      batch.addEventListener('dispose', () => disposed++);
      scene._onFrame(1500);
      assert.equal(scene._combatEffects.length, 0);
      assert.equal(disposed, 1);
    }
  });
}

test('native alternate prints use the same resolved geometry while retaining their public source code', async () => {
  for (const [code, profile] of [[12580478, 'raigeki'], [18144507, 'feather-duster'],
    [18144508, 'feather-duster'], [14532164, 'lightning-storm']]) {
    const events = eventsFor(await duel(code, 0));
    const visual = createPublicCombatVisual(events.find(e => e.type === 'native-mass-destruction'), {});
    assert.equal(visual.profile, profile);
    assert.equal(visual.card.id, String(code));
  }
});

test('actual protection, replacement banishment and counter trap keep unaffected slots out of Raigeki', async () => {
  for (const [protection, names] of [[30576089, ['1m3']], [6853254, ['1m2', '1m4', '1e5']], [41420027, []]]) {
    const messages = await duel(12580477, undefined, protection);
    assert.equal(messages.some(m => m.type === 75), protection === 41420027);
    assert.equal(messages.some(m => m.type === 50 && m.to.location === 32), protection === 6853254);
    const results = eventsFor(messages).filter(e => e.type === 'native-mass-destruction');
    assert.equal(results.length, names.length ? 1 : 0);
    assert.deepEqual(results[0]?.slots ?? [], slotsFor(names, 0));
  }
});

test('only the matching solving link and explicit effect destruction count, not cleanup or actions outside this Chain', () => {
  const project = eventsFor([
    { type: 70, code: 12580477, controller: 0, location: 8, sequence: 2, position: 1, chain_size: 1 },
    { type: 70, code: 5318639, controller: 1, location: 8, sequence: 2, position: 1, chain_size: 2 },
    { type: 72, chain_size: 2 }, move(0, 65), { type: 73, chain_size: 2 },
    move(1, 65), { type: 72, chain_size: 1 }, move(0, 1025), move(1, 33), move(2, 64),
    move(3, 65), move(3, 65), move(4, 65 | 0x4000000), { type: 73, chain_size: 1 },
    { type: 73, chain_size: 1 }, { type: 74 }, move(2, 65)
  ]);
  function move(sequence, reason) {
    return { type: 50, card: 89631139, from: { controller: 1, location: 4, sequence, position: 1 },
      to: { controller: 1, location: 16, sequence, position: 1 }, reason };
  }
  const results = project.filter(e => e.type === 'native-mass-destruction');
  assert.equal(results.length, 1);
  assert.deepEqual(results[0].slots, slotsFor(['1m3', '1m4'], 0));
});

test('projection bounds, private getters, DOM positions, hidden tabs and reduced motion', t => {
  const { view, scene } = viewFixture(t);
  const hidden = () => assert.fail('no identity read for a vacated slot');
  const slot = { owner: 'opponent', zoneType: 'main', zoneIndex: 1, get card() { return hidden(); } };
  const event = { type: 'native-mass-destruction', resolved: true, sourceSide: 'player', sourceZoneIndex: 2,
    linkNumber: 3, card: { id: '12580477' }, slots: [slot] };
  assert.equal(createPublicCombatVisual({ ...event, private: true, get card() { return hidden(); } }, {}), null);
  const ref = { owner: 'player', zoneType: 'main', zoneIndex: 0 };
  for (const invalid of [{ negated: true }, { resolved: false },
    { slots: [] }, { slots: [slot, slot] }, { slots: [null] }, { slots: [{ ...ref, zoneIndex: -1 }] },
    { slots: [{ ...ref, zoneType: 'hand' }] }, { sourceSide: 'team' }, { card: { id: '999' } }]) {
    assert.equal(createPublicCombatVisual({ ...event, ...invalid }, {}), null);
    assert.equal(resolveDuelSoundCue({ ...event, ...invalid }), null);
  }
  const projection = createPublicCombatVisual(event, {});
  assert.deepEqual(projection.destructionSlots, [{ owner: 'opponent', zoneType: 'main', zoneIndex: 1 }]);
  view.windowRef.matchMedia = () => ({ matches: true });
  assert.equal(view.playAnimation(event), false);
  view.windowRef.matchMedia = () => ({ matches: false });
  view.documentRef.hidden = true;
  assert.equal(view.playAnimation({ ...event, linkNumber: 4 }), false);
  assert.equal(scene._combatEffects.length, 0);
  view.documentRef.hidden = false;
  view._publicZonePosition = ref => ref.owner === 'player' ? [3, .62, 6] : [-6, .62, -4];
  assert.equal(view.playAnimation({ ...event, linkNumber: 5 }), true);
  const [effect] = scene._combatEffects;
  const m = new Matrix4();
  effect.group.getObjectByName('destruction-footprints').getMatrixAt(0, m);
  assert.equal(effect.group.position.x + m.elements[12], -6);
  assert.equal(effect.group.position.z + m.elements[14], -4);
});

const groupMoves = [
  [42703248,'trunade','hand',['0s4','1s1','1f0']],
  [64697431,'hey-trunade','hand',['0s4','1s1']],
  [5650082,'storming-mirror','hand',['1m0','1m1']],
  [81665333,'retreat','hand',['0m0','0m3']],
  [20522190,'dark-mirror','banished',['1m2','1m3','1m4']],
  [18895832,'system-down','banished',['1m3','1m4']],
  [63193536,'over-capacity','banished',['0m0','0m2']],
  [15155568,'sword-flash','banished',['1m0','1m1','1m2','1m3','1m4','1e5']]
];
async function movementDuel(code) {
  const s = await makeSession(inputs, core, 'group movement '+code);
  try {
    s.add(74677422,1,4,0).add(89631139,1,4,1).add(46986414,1,4,2,8)
      .add(70095154,1,4,3,4).add(70095154,1,4,4,4).add(77637979,1,4,5)
      .add(14087893,1,8,1,8).add(80921533,1,8,5).add(14087893,0,8,4,8);
    if ([5650082,20522190].includes(code)) {
      s.add(code,0,8,2,8).baseDecks().start();
      endTurn(s); enterBattle(s);
      battleAttack(s,89631139,null,{chainCodes:[code]});
    } else if (code === 63193536) {
      s.add(code,1,8,2,8).add(83764718,0,2).add(39552864,0,16).add(39552864,0,4,2).baseDecks().start();
      perform(s,'activate',83764718,{chainCodes:[code]});
    } else if ([81665333,15155568].includes(code)) {
      s.add(code===15155568 ? 98502113 : 91152256,0,4,0).add(89631139,0,4,3)
        .add(code,0,8,2,8).baseDecks().start();
      perform(s,'activate',code);
    } else {
      s.add(code,0,2).baseDecks().start();
      perform(s,'activate',code);
    }
    assert.deepEqual(s.duel.errors,[]);
    return s.messages;
  } finally { s.duel.close(); }
}

for (const [code,id,destination,names] of groupMoves) {
  test('WASM '+id+' groups the actual departures only, from either viewpoint', async t=>{
    const messages = await movementDuel(code);
    for(const player of [0,1]) {
      const events = eventsFor(messages,player);
      const results = events.filter(event=>event.type==='native-mass-move');
      assert.equal(results.length,code===5650082?2:1);
      const result = results.find(e=>e.destination===destination);
      assert.equal(result.destination,destination);
      assert.deepEqual(result.slots,slotsFor(names,player));
      assert.equal(result.card.id,String(code));
      assert.equal(resolveDuelSoundCue(result).id,'mass-'+id);
      const moves = events.filter(e=>e.nativeMassMove && e.to.zoneType===destination);
      assert.equal(moves.length,names.length);
      assert.ok(moves.every(e=>e.to.zoneType===destination && !resolveDuelSoundCue(e)));
      const {view,scene} = viewFixture(t);
      assert.ok(view.playAnimation(result));
      assert.equal(view.playAnimation({...result}),false);
      if(code===5650082) {
        const extra = results.find(e=>e.destination==='extra-deck');
        assert.deepEqual(extra.slots,slotsFor(['1e5'],player));
        assert.equal(resolveDuelSoundCue(extra).id,'mass-extra-recall');
        assert.ok(events.some(e=>e.nativeMassMove && e.to.zoneType==='extra-deck' && !resolveDuelSoundCue(e)));
        assert.ok(view.playAnimation(extra));
        assert.equal(view.playAnimation({...extra}),false);
        assert.equal(scene._combatEffects[1].profile.id,'extra-recall');
      }
      const effect = scene._combatEffects[0];
      assert.equal(effect.profile.id,id);
      const batch = effect.group.getObjectByName(destination==='hand'?'return-echoes':'banish-portals');
      assert.equal(batch.count,names.length*(destination==='hand'?3:2));
      effect.update(.25);
      const before = batch.instanceMatrix.array.slice();
      effect.update(.64);
      assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
      assert.notDeepEqual(batch.instanceMatrix.array,before);
      let releases=0;
      batch.addEventListener('dispose',()=>releases++);
      scene._onFrame(1500);
      assert.equal(releases,1);
      assert.equal(scene._combatEffects.length,0);
    }
  });
}

test('negated, unrelated, concealed and redirected movements cannot create a group signal',()=>{
  const link={type:70,code:42703248,controller:0,location:8,sequence:1,position:1,chain_size:1};
  const move={type:50,card:14087893,reason:64,from:{controller:1,location:8,sequence:2,position:8},
    to:{controller:1,location:2,sequence:2,position:10}};
  const solving={type:72,chain_size:1}, solved={type:73,chain_size:1};
  const results = (...messages)=>eventsFor(messages).filter(e=>e.type==='native-mass-move');
  for(const messages of [[link,move,solving,solved],[link,solving,move,{type:76,chain_size:1},solved],
    [link,solving,move,{...solved,chain_size:2}],[link,solving,{...move,reason:128},solved],
    [link,solving,{...move,to:{...move.to,location:64}},solved],
    [{...link,code:20522190},solving,{...move,to:{...move.to,location:32}},solved],
    [{...link,code:18895832},solving,{...move,from:{...move.from,location:16},to:{...move.to,location:32,position:1}},solved]
  ]) assert.deepEqual(results(...messages),[]);
  const [event] = results(link,solving,move,move,solved);
  assert.deepEqual(event.slots,[{owner:'opponent',zoneType:'spell',zoneIndex:2}]);
  for(const change of [{hidden:true},{negated:true},{destination:'banished'},{card:{id:'12580477'}},
    {slots:[{owner:'player',zoneType:'hand',zoneIndex:1}]},{slots:[{...event.slots[0],hidden:true}]}]){
    assert.equal(createPublicCombatVisual({...event,...change},{}),null);
    assert.equal(resolveDuelSoundCue({...event,...change}),null);
  }
});

// A single pile has one visual anchor even when several cards move.
const pileMoves = [
  [5758500,'soul-release','banished',[],[3,2]],
  [95472621,'big-burn','banished',[],[5,3]],
  [81172176,'fiend-comedian','banished',[],[0,3]],
  [18895832,'system-down','banished',['1m3','1m4'],[0,2]],
  [47475363,'drowning-mirror','deck',['1m0','1m1'],[0,0]],
  [48216773,'escape-device','deck',['0m0','1m0'],[0,0]],
  [67169062,'pot-avarice','deck',[],[5,0]],
  [98954106,'jar-avarice','deck',[],[5,0]],
  [46652477,'transmigration','deck',[],[2,0]],
  [51790181,'benevolence','deck',[],[2,0]],
  [21840375,'hidden-spellbook','deck',[],[2,0]]
];
async function pileDuel(code,option=1) {
  const s = await makeSession(inputs, core, 'pile movement '+code);
  try {
    s.add(74677422,1,4,0).add(89631139,1,4,1).add(46986414,1,4,2,8)
      .add(70095154,1,4,3,4).add(70095154,1,4,4,4).add(77637979,1,4,5);
    for(const id of [74677422,89631139,46986414,70095154,70095154,14087893,83764718]) s.add(id,0,16);
    for(const id of [70095154,70095154,46986414]) s.add(id,1,16);
    for(let i=0;i<5;i++) s.add(14087893,0,1);
    if(code===47475363) {
      s.add(code,0,8,2,8).baseDecks().start();
      endTurn(s); enterBattle(s);
      battleAttack(s,89631139,null,{chainCodes:[code]});
    } else if(code===95472621) {
      s.add(code,1,8,2,8).add(83764718,0,2).baseDecks().start();
      perform(s,'activate',83764718,{chainCodes:[code]});
    } else {
      if(code===48216773) s.add(74677422,0,4,0);
      if([98954106,46652477,81172176,48216773,21840375].includes(code)) s.add(code,0,8,2,8);
      else s.add(code,0,2);
      s.baseDecks().start();
      perform(s,'activate',code,code===5758500 ? {codes:[70095154,46986414]} : code===81172176 ? {option} : {});
    }
    assert.deepEqual(s.duel.errors,[]);
    return s.messages;
  } finally { s.duel.close(); }
}

for(const [code,id,destination,names,counts] of pileMoves) {
  test('WASM '+id+' counts public cards by pile, renders and sounds once from either side', async t=>{
    const messages = await pileDuel(code);
    for (const player of [0,1]) {
      const events = eventsFor(messages,player);
      const results = events.filter(e=>e.type==='native-mass-move');
      assert.equal(results.length,code===47475363?2:1);
      const result = results.find(e=>e.destination===destination);
      const expected = slotsFor(names,player);
      for(const [side,count] of counts.entries()) {
        if(count) expected.push({owner:side===player?'player':'opponent',zoneType:'graveyard',count});
      }
      assert.equal(result.destination,destination);
      assert.deepEqual(result.slots,expected);
      const moves = events.filter(e=>e.nativeMassMove && e.to.zoneType===destination);
      assert.equal(moves.length,names.length+counts[0]+counts[1]);
      assert.ok(moves.every(e=>e.to.zoneType===destination && !resolveDuelSoundCue(e)));
      assert.equal(resolveDuelSoundCue(result).id,'mass-'+id);
      const {view,scene} = viewFixture(t);
      assert.ok(view.playAnimation(result));
      assert.equal(view.playAnimation({...result}),false);
      if(code===47475363) {
        const extra = results.find(e=>e.destination==='extra-deck');
        assert.deepEqual(extra.slots,slotsFor(['1e5'],player));
        assert.equal(resolveDuelSoundCue(extra).id,'mass-extra-recall');
        assert.ok(events.some(e=>e.nativeMassMove && e.to.zoneType==='extra-deck' && !resolveDuelSoundCue(e)));
        assert.ok(view.playAnimation(extra));
        assert.equal(view.playAnimation({...extra}),false);
        assert.equal(scene._combatEffects[1].profile.id,'extra-recall');
      }
      const effect = scene._combatEffects[0];
      assert.equal(effect.profile.id,id);
      const batch = effect.group.getObjectByName(destination==='deck'?'return-fan':code===18895832?'banish-portals':'soul-trails');
      assert.equal(batch.count, expected.length*(destination==='deck'?3:code===18895832?2:14));
      effect.update(.25);
      const before = batch.instanceMatrix.array.slice();
      effect.update(.64);
      assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
      assert.notDeepEqual(before,batch.instanceMatrix.array);
      scene._onFrame(1500);
      assert.equal(scene._combatEffects.length,0);
    }
  });
}

test('the other coin result, costs, wrong origins and private arrivals do not emit a pile result', async ()=>{
  assert.ok(!eventsFor(await pileDuel(81172176,0)).some(e=>e.type==='native-mass-move'));
  const chain={type:70,code:5758500,controller:0,location:8,sequence:1,position:1,chain_size:1};
  const move={type:50,card:14087893,reason:64,from:{controller:1,location:16,sequence:3,position:1},
    to:{controller:1,location:32,sequence:2,position:1}};
  for(const patch of [{reason:128},{to:{...move.to,position:8}},{from:{...move.from,location:2}},
    {from:{...move.from,location:4}},{from:{...move.from,position:8}}]){
    assert.ok(!eventsFor([chain,{type:72,chain_size:1},{...move,...patch},{type:73,chain_size:1}])
      .some(e=>e.type==='native-mass-move'));
  }
  const result=eventsFor([chain,{type:72,chain_size:1},move,{type:73,chain_size:1}]).find(e=>e.type==='native-mass-move');
  for(const change of [{zoneIndex:0},{count:0},{count:151},{count:1.2},{hidden:true}]){
    const altered={...result,slots:[{...result.slots[0],...change}]};
    assert.equal(resolveDuelSoundCue(altered),null);
    assert.equal(createPublicCombatVisual(altered,{}),null);
  }
});

const recalls = [
  [90928333,'mass-production',[46986414,89631139]],
  [96947648,'salvage',[487395,706925]],
  [81191584,'recurring-nightmare',[293542,2316186]],
  [99995595,'recycling-batteries',[63142001,47346845]],
  [29826127,'forces-darkness',[60228941,60228941],true],
  [36280194,'backup-soldier',[32864,549481,732302,756652,1184620],true],
  [16255442,'beckoning-light',[89631139,89631139],true],
  [78910579,'aquamirror-cycle',[487395,706925],true,487395],
  [32441317,'de-synchro',[],false,286392],
  [95286165,'de-fusion',[],false,23995346],
  [94192409,'extra-recall',[],true,23995346],
  [94192409,'compulsory-evacuation',[],true,89631139],
  [67169062,'extra-recall',[23995346,77637979,286392,43227,324483]],
  [67169062,'pot-avarice',[23995346,77637979,286392,46986414,89631139]]
];

async function recallDuel([code,,ids,trap,field]) {
  const s = await makeSession(inputs,core,'recall '+code);
  try {
    for (const id of ids) s.add(id,0,16);
    if (field) s.add(field,0,4,1);
    if (trap) s.add(code,0,8,2,8);
    else s.add(code,0,2);
    if (code===16255442) s.add(46986414,0,2).add(46986414,0,2);
    if (code===67169062) for (let i=0;i<4;i++) s.add(46986414,0,1);
    s.baseDecks().start();
    perform(s,'activate',code,{codes:field?[...ids,field]:ids});
    return s.messages;
  } finally { s.duel.close(); }
}

for (const fixture of recalls) {
  const [code,id,ids] = fixture;
  test('WASM '+code+' '+id+' projects only confirmed public origins on both screens', async t=>{
    const messages = await recallDuel(fixture);
    const mixed = id==='pot-avarice';
    const extra = ['extra-recall','de-fusion','de-synchro'].includes(id);
    for (const player of [0,1]) {
      const events = eventsFor(messages,player);
      const groups = events.filter(e=>e.type==='native-mass-move');
      assert.equal(groups.length,mixed?2:1);
      const { view,scene } = viewFixture(t);
      const owner = player===0?'player':'opponent';
      for (const group of groups) {
        const toExtra = group.destination==='extra-deck';
        const second = mixed && toExtra;
        assert.equal(group.destination,extra||second?'extra-deck':mixed?'deck':'hand');
        const count = mixed ? (second?3:2) : code===36280194 ? 3 : ids.length;
        assert.deepEqual(group.slots,count ? [{owner,zoneType:'graveyard',count}]
          : [{owner,zoneType:'main',zoneIndex:1}]);
        const profile = second?'extra-recall':id;
        assert.equal(resolveDuelSoundCue(group).id,'mass-'+profile);
        assert.equal(resolveDuelSoundCue({...group,destination:'banished'}),null);
        assert.equal(resolveDuelSoundCue({...group,slots:[{owner,zoneType:'hand',zoneIndex:1}]}),null);
        assert.ok(view.playAnimation(group));
        assert.equal(view.playAnimation({...group}),false);
        const effect = scene._combatEffects.at(-1);
        assert.equal(effect.profile.id,profile);
        const layer = effect.group.getObjectByName(toExtra?'extra-sheets':mixed?'return-fan':count?'recover-rise':'return-streams');
        effect.update(.25);
        const before = layer.instanceMatrix.array.slice();
        effect.update(.72);
        assert.ok(layer.instanceMatrix.array.every(Number.isFinite));
        assert.notDeepEqual(before,layer.instanceMatrix.array);
      }
      const moved = events.filter(e=>e.nativeMassMove);
      assert.equal(moved.length,code===36280194 ? 3 : ids.length || 1);
      assert.ok(moved.every(e=>!resolveDuelSoundCue(e)));
      scene._onFrame(1500);
      assert.equal(scene._combatEffects.length,0);
    }
  });
}

// Counts are indexed by native controller, never by the viewer's seat.
const recoveries = [
  [48976825,'burial-return',[89631139,46986414,23995346],{graveyard:[3,0]}],
  [48976825,'burial-return',[89631139,46986414,23995346],{graveyard:[1,2]},2],
  [6343408,'miracle-dig',[89631139,46986414,23995346,91152256,77637979],{graveyard:[3,0]}],
  [1154611,'leanchoilia',[46986414],{graveyard:[1,0]}],
  [1154611,'leanchoilia',[46986414],{graveyard:[0,1]},1],
  [24707869,'bright-future',[58453942,58453942],{graveyard:[2,0]}],
  [68663748,'fortunes-future',[34471458],{graveyard:[1,0]}],
  [23701465,'primal-seed',[46986414,91152256],{hand:[2,0]}],
  [23701465,'primal-seed',[23995346,91152256],{hand:[1,0],'extra-deck':[1,0]}],
  [76766706,'chaos-seed',[7572887],{hand:[1,0]}],
  [76766706,'chaos-seed',[84013237],{'extra-deck':[1,0]}],
  [64014615,'acquisitiveness',[46986414,89631139,91152256],{deck:[3,0]}],
  [64014615,'acquisitiveness',[46986414,89631139,91152256],{deck:[2,1]},1],
  [64014615,'acquisitiveness',[23995346,89631139,91152256],{deck:[2,0],'extra-deck':[1,0]}],
  [64014615,'acquisitiveness',[23995346,89631139,91152256],{deck:[1,1],'extra-deck':[0,1]},2],
  [64014615,'acquisitiveness',[23995346,77637979,286392],{'extra-deck':[1,2]},2],
];

async function recoveryDuel([code,,ids,,other=0],position=1) {
  const s = await makeSession(inputs,core,'return '+code);
  try {
    for (const [i,id] of ids.entries()) s.add(id,i<other?1:0,32,0,position);
    if (code===23701465) s.add(72989439,0,4,0);
    if (code===76766706) s.add(89631139,0,4,0).add(46986414,0,4,1);
    if ([1154611,24707869].includes(code)) s.add(code,0,8,2,8);
    else s.add(code,0,2);
    for (let i=0;i<4;i++) s.add(46986414,0,1).add(89631139,1,1);
    s.baseDecks().start();
    perform(s,'activate',code,{codes:ids});
    return s.messages;
  } finally { s.duel.close(); }
}

for (const [index,fixture] of recoveries.entries()) {
  const [code,id,,expected] = fixture;
  test('WASM return from banishment '+index+' '+id+' counts only confirmed moves and shuffles',async t=>{
    const messages = await recoveryDuel(fixture);
    for (const viewer of [0,1]) {
      const events = eventsFor(messages,viewer);
      const groups = events.filter(e=>e.type==='native-mass-move');
      const {view,scene} = viewFixture(t);
      const side = i=>i===viewer?'player':'opponent';
      assert.equal(groups.length,Object.keys(expected).length);
      let count = 0;
      for (const [destination,counts] of Object.entries(expected)) {
        const group = groups.find(e=>e.destination===destination);
        const slots = counts.flatMap((n,i)=>n?[{owner:side(i),zoneType:'banished',count:n}]:[]);
        assert.deepEqual(group.slots,slots);
        count += counts[0]+counts[1];
        const profile = destination==='extra-deck'?'release-extra':id;
        assert.equal(group.card.id,String(code));
        assert.equal(resolveDuelSoundCue(group)?.id,'mass-'+profile);
        const locations = [];
        const visual = createPublicCombatVisual(group,{},ref=>{locations.push(ref);});
        assert.equal(locations.filter(r=>r.zoneType==='banished').length,slots.length);
        assert.ok(locations.filter(r=>r.zoneType==='banished').every(r=>!('count' in r) && !('zoneIndex' in r)));
        assert.equal(visual.destructionSlots.length,slots.length);
        assert.ok(view.playAnimation(group));
        assert.equal(view.playAnimation({...group}),false);
        const effect = scene._combatEffects.at(-1);
        assert.equal(effect.profile.id,profile);
        const sparks = effect.group.getObjectByName('release-sparks');
        assert.equal(sparks.count,12*slots.length);
        effect.update(.26);
        const before = sparks.instanceMatrix.array.slice();
        effect.update(.64);
        assert.ok(sparks.instanceMatrix.array.every(Number.isFinite));
        assert.notDeepEqual(before,sparks.instanceMatrix.array);
      }
      const departures = events.filter(e=>e.nativeMassMove);
      assert.equal(departures.length,count);
      assert.ok(departures.every(e=>!resolveDuelSoundCue(e)));
      const shuffles = events.filter(e=>e.type==='shuffle' && e.zoneType==='deck');
      assert.deepEqual(shuffles.map(e=>e.target).sort(),(expected.deck??[]).flatMap((n,i)=>n?[side(i)]:[]).sort());
      assert.ok(shuffles.every(e=>resolveDuelSoundCue(e).id==='shuffle'));
      scene._onFrame(1500);
      assert.equal(scene._combatEffects.length,0);
    }
  });
}

test('recovery signals exclude hidden banishment, costs, unconfirmed returns and invalid destinations',async()=>{
  const hidden = await recoveryDuel(recoveries[3],8);
  assert.ok(hidden.some(m=>m.from?.location===32 && m.to?.location===16));
  for (const viewer of [0,1]) assert.ok(!eventsFor(hidden,viewer).some(e=>e.type==='native-mass-move'));
  const link={type:70,code:48976825,controller:0,location:8,sequence:1,position:1,chain_size:1};
  const move={type:50,card:46986414,reason:0x20040,from:{controller:1,location:32,sequence:2,position:1},
    to:{controller:1,location:16,sequence:2,position:5}};
  const groups = (...moves)=>eventsFor([link,{type:72,chain_size:1},...moves,{type:73,chain_size:1}])
    .filter(e=>e.type==='native-mass-move');
  for(const patch of [{reason:64},{reason:128},{reason:0x200c0},{to:{...move.to,location:1}},
    {to:{...move.to,controller:0}},{from:{...move.from,location:16}},{from:{...move.from,position:8}}]) {
    assert.deepEqual(groups({...move,...patch}),[]);
  }
  assert.deepEqual(groups(move,{type:76,chain_size:1}),[]);
  const [group] = groups(move);
  for(const patch of [{zoneIndex:0},{hidden:true},{count:0},{count:151},{zoneType:'graveyard'}]) {
    const event={...group,slots:[{...group.slots[0],...patch}]};
    assert.equal(resolveDuelSoundCue(event),null);
    assert.equal(createPublicCombatVisual(event,{}),null);
  }
});
