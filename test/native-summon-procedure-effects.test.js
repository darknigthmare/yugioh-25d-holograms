import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { chooseNativeAIResponse, nativeSelectablePlaces } from '../src/core/native/NativeDuelDecisions.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';
import { createCombatVisualEffect } from '../src/ui/CombatVisualEffects.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';

const inputs = await loadNativeAuditInputs();
const procedures = [
  ['tribute', 89631139, [97590747,76812113], 'tribute-pillars', { tributes:2 }],
  ['ritual', 5405694, [89631139], 'ritual-offerings', { offerings:1 }],
  ['special', 73915051, [], 'token-assembly', { token:true }],
  ['fusion', 23995346, [89631139, 89631139, 89631139], 'fusion-material-ribbons', { strands: 3 }],
  ['synchro', 44508094, [63977008, 70095154], 'synchro-level-stars', { level: 8 }],
  ['xyz', 84013237, [97590747, 76812113], 'xyz-rank-corona', { rank: 4 }],
  ['link', 98978921, [97590747], 'link-marker-arrows', { markers: 2 }],
  ['link', 77637979, [97590747, 76812113], 'link-marker-arrows', { markers: 5 }],
  ['pendulum', 16178681, [97590747], 'pendulum-filament-0', { group: 1 }]
];

// Use the production facade to obtain material reasons, public queries,
// Pendulum group membership and native success messages in the same batch.
async function exercise(method, code, materials) {
  const events = [], messages = [];
  const teams = [0, 1].map(() => ({ startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 }));
  const game = new NativeDuelGame({ onAnimation: event => events.push(event),
    onDecision: request => {
      const prompt = game.pendingNativeDecision;
      const response = chooseNativeAIResponse(prompt, { constants: game.runtime.constants,
        metadata: inputs.resources.metadata, cardReader: game.runtime.options.cardReader });
      if ('indicies' in response) return response.indicies?.map(String) ?? null;
      if ('places' in response) return response.places.map(place => String(nativeSelectablePlaces(prompt)
        .findIndex(p => p.player === place.player && p.location === place.location && p.sequence === place.sequence)));
      for (const name of ['yes', 'position', 'index', 'value']) if (name in response) return response[name];
      return request.choices?.[0]?.value;
    }
  }, { rulesMode: 'native', nativeResources: inputs.resources, seed: [1n, 2n, 3n, 4n], teams, aiDelay: 0,
    validateDeck: () => ({ valid: true, issues: [] }), runtimeOptions: { onMessages: batch => messages.push(...batch) } });
  try {
    assert.equal(await game.initDecks([{ id: 46986414 }], [{ id: 46986414 }], [], []), true);
    const L = game.runtime.constants.OcgLocation;
    const add = (id, location, sequence = 0) => game.runtime.addCard({ controller: game.playerController,
      code: id, location, sequence, position: location === L.MZONE ? 1 : 8 });
    const hand = id => game.playerHand.find(c => c.id === id).uid;
    if (method === 'special') {
      add(73915051,L.HAND);
      assert.equal(await game.start(),true);
      assert.equal(await game.playSpellTrap(hand(73915051),0),true);
    } else if (method === 'tribute') {
      materials.forEach((id,i)=>add(id,L.MZONE,i));
      add(code,L.HAND);
      assert.equal(await game.start(),true);
      assert.equal(await game.summonMonster(hand(code),3),true);
    } else if (method === 'ritual') {
      for (const id of [55761792,code,...materials]) add(id,L.HAND);
      assert.equal(await game.start(),true);
      assert.equal(await game.playSpellTrap(hand(55761792),0),true);
    } else if (method === 'pendulum') {
      for (const id of [code, 20409757, ...materials, 5318639, 94415058]) add(id, L.HAND);
      assert.equal(await game.start(), true);
      assert.equal(await game.activatePendulumScale(hand(code), 0), true);
      assert.equal(await game.activatePendulumScale(hand(20409757), 4), true);
      assert.equal(await game.playSpellTrap(hand(5318639), 2), true);
      assert.equal(await game.activatePendulumScale(hand(94415058), 0), true);
      assert.equal(await game.performPendulumSummon('player',
        [hand(materials[0]), game.playerFaceUpExtraDeck[0].uid]), true);
    } else {
      if (method === 'fusion') add(24094653, L.HAND);
      materials.forEach((id, i) => add(id, method === 'fusion' ? L.HAND : L.MZONE, i));
      add(code, L.EXTRA);
      assert.equal(await game.start(), true);
      if (method === 'fusion') assert.equal(await game.playSpellTrap(hand(24094653), 0), true);
      else assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
    }
    assert.deepEqual(game.runtime.errors, []);
    assert.equal(messages.filter(m => m.type === (method === 'tribute' ? 61 : 63)).length, 1);
    assert.equal(messages.some(m => m.type === 1), false);
    return events.filter(e => e.type === 'summon');
  } finally { game.dispose(); }
}

for (const [method, code, materials, motif, detail] of procedures) {
  test('native ' + method + ' ' + code + ' projects only its confirmed data and releases the animated geometry', async () => {
    const events = await exercise(method, code, materials);
    assert.equal(events.length, method === 'pendulum' ? 2 : method === 'special' ? 4 : 1);
    for (const event of events) {
      assert.equal(event.summonType, method);
      const visual = createPublicCombatVisual(event, {}, () => [0, .62, 0]);
      assert.deepEqual(visual.summonDetail, detail);
      assert.equal(Object.isFrozen(visual.summonDetail), true);
      assert.doesNotMatch(JSON.stringify(visual), /nativeStats|runtimeInstanceId|private|uid|overlay|xyzMaterials/);
      const effect = createCombatVisualEffect(visual);
      const layer = effect.group.getObjectByName(motif);
      assert.ok(layer);
      assert.ok(effect.group.children.length <= 11);
      const buffers = new Set();
      effect.group.traverse(o => {
        if (o.geometry) buffers.add(o.geometry);
        if (o.isInstancedMesh) buffers.add(o);
        if (o.material) {
          assert.equal(o.material.map, null);
          buffers.add(o.material);
        }
      });
      const disposed = new Set();
      for (const obj of buffers) obj.addEventListener('dispose', () => {
        assert.equal(disposed.has(obj), false);
        disposed.add(obj);
      });
      effect.update(.34);
      if (method === 'tribute' || method === 'ritual') assert.equal(layer.count,materials.length);
      if (method === 'fusion') assert.equal(layer.count, 3);
      if (method === 'synchro') assert.equal(layer.count, 8);
      if (method === 'xyz') assert.equal(layer.count, 4, 'Rank, not the two materials');
      if (method === 'link') {
        assert.equal(layer.count, materials.length);
        const matrix = new Matrix4();
        const mirrored = createCombatVisualEffect(createPublicCombatVisual({ ...event, target: 'opponent' }, {}, () => [0, .62, 0]));
        mirrored.update(.34);
        for (let i = 0; i < layer.count; i++) {
          layer.getMatrixAt(i, matrix);
          const direction = new Vector3(0, 1, 0).transformDirection(matrix);
          assert.ok(direction.z > .6);
          assert.equal(Math.sign(direction.x), materials.length === 1 ? 0 : i ? 1 : -1);
          mirrored.group.getObjectByName(motif).getMatrixAt(i, matrix);
          assert.ok(direction.add(new Vector3(0, 1, 0).transformDirection(matrix)).length() < .00001);
        }
        mirrored.dispose();
      }
      for (const t of [0, .22, .49, .65, .91, 1]) {
        effect.update(t);
        effect.group.updateMatrixWorld(true);
        effect.group.traverse(o => {
          assert.ok(o.matrixWorld.elements.every(Number.isFinite));
          if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite));
        });
      }
      assert.equal(effect.dispose(), true);
      assert.equal(effect.dispose(), false);
      assert.equal(disposed.size, buffers.size);
    }
  });
}

test('one Pendulum success synchronizes both clocks and gives one duelist gesture, motion stops on interruption', async t => {
  const events = await exercise('pendulum', 16178681, [97590747]);
  let now = 10, reduced = false;
  const scene = new RealDuelScene3D({ documentRef: { hidden: false }, windowRef: { performance: { now: () => now },
    matchMedia: () => ({ matches: reduced }), requestAnimationFrame: () => 1, cancelAnimationFrame() {} } });
  t.after(() => scene.dispose());
  scene.renderer = { render() {} };
  scene.camera = new PerspectiveCamera();
  scene.scene = new Scene();
  scene.active = true;
  scene.setDuelistAvatars({});
  const gesture = () => scene._duelistAvatars.get('player').getGestureState();
  const play = event => scene.playCombatEffect(createPublicCombatVisual(event, {}), { kind: 'summon', owner: 'player' });
  assert.equal(play(events[0]), true);
  const firstId = gesture().gestureId;
  now += 117;
  assert.equal(play(events[1]), true);
  assert.equal(gesture().gestureId, firstId);
  const [extra, main] = scene._combatEffects;
  assert.equal(extra.startedAt, main.startedAt);
  scene._onFrame(390);
  const bob = effect => effect.group.getObjectByName('pendulum-swinging-energy-0').position.toArray();
  assert.deepEqual(bob(extra), bob(main));
  assert.notDeepEqual(extra.group.position.toArray(), main.group.position.toArray());
  scene.clearCombatEffects();
  assert.equal(extra.group.parent, null);
  assert.equal(main.group.parent, null);
  assert.equal(gesture(), null);
  reduced = true;
  assert.equal(play(events[0]), false);
  assert.equal(scene._combatEffects.length, 0);
});

test('a concealed or interrupted attempt never reads a passcode or contaminates a later success', () => {
  const ctx = createNativeVisualContext();
  const send = message => translateNativeVisualEvents(message, ctx).events;
  const zone = { controller: 1, location: 4, sequence: 2, position: 8 };
  assert.deepEqual(send({ type: 62, ...zone, get code() { assert.fail('concealed'); } }), []);
  send({ type: 11 });
  assert.deepEqual(send({ type: 63 }), []);
  const event = { type: 'summon', target: 'opponent', zoneType: 'extra', zoneIndex: 1, summonType: 'link',
    nativeSummonConfirmed: true, card: { id: '98978921', nativeStats: { linkMarkers: 16 } } };
  assert.equal(createPublicCombatVisual(event, {}).summonDetail, undefined);
  for (const field of [{ negated: true }, { private: true }, { hidden: true }, { nativeSummonConfirmed: false }]) {
    assert.equal(createPublicCombatVisual({ ...event, ...field, get card() { assert.fail('no identity'); } }, {}), null);
  }
  const revived = { ...event, summonType: 'special', nativeRevivalConfirmed: true, revivalFrom: { zoneType: 'graveyard' } };
  assert.equal(createPublicCombatVisual(revived, {}).summonDetail, undefined);
  assert.equal(createPublicCombatVisual(revived, {}).profile, 'revival');
});
