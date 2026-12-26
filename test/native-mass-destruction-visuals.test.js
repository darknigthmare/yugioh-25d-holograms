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
