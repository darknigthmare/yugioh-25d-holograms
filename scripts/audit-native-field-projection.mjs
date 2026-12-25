/**
 * Exercise every catalogue backdrop through a real resolving Land Flipping.
 * This checks the WASM → game → public event → scene selection path. Placing
 * these cards by effect does not exercise all their own effects or draw pixels.
 * Run with node scripts/audit-native-field-projection.mjs.
 */
import assert from 'node:assert/strict';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { resolveFieldEnvironmentSelection } from '../src/ui/FieldEnvironmentRegistry.js';
import { FIELD_SPELL_ENVIRONMENT_CATALOG } from '../src/ui/FieldSpellEnvironmentCatalog.js';
import { Scene } from 'three';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { RealDuelView } from '../src/ui/RealDuelView.js';

const { resources, coreModule, initializer } = await loadNativeAuditInputs();
const core = await coreModule.default({ ...initializer, sync: true });
const { OcgLocation: L, OcgPosition: P, OcgMessageType: M } = coreModule;
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const base = { id: 46986414 };
const LAND_FLIPPING = 61264008, MAUSOLEUM = 80921533, ZOMBIE_WORLD = 4064256;
const cards = [];

// Simulate the two DOM anchor positions and clock only. Use the real public
// event boundary, scene manager, animations and disposal, without a browser.
function verifyScene(events, game) {
  const windowRef = {
    performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}
  };
  const documentRef = { hidden: false };
  const scene = new RealDuelScene3D({ documentRef, windowRef });
  scene.scene = new Scene();
  scene.active = true;
  const view = new RealDuelView({ documentRef, windowRef });
  view.scene3D = scene;
  view.active = true;
  view.gameState = game;
  const anchors = { player: [-7, .5, 4], opponent: [7, .5, -4] };
  view._publicZonePosition = ref => ref.zoneType === 'field' ? anchors[ref.owner] : undefined;
  try {
    for (const event of events) {
      assert.equal(view.playAnimation(event), true);
      assert.equal(view.playAnimation(event), false);
      const effect = scene._combatEffects.at(-1);
      assert.equal(effect.profile.sourceCardId, event.card.id);
      assert.ok(effect.profile.shape.startsWith('field-'));
      assert.equal(effect.group.parent, scene.scene);
      assert.deepEqual(effect.group.position.toArray(), anchors[event.target]);
      assert.ok(effect.group.children.some(mesh => mesh.name.startsWith(effect.profile.shape + '-')));
      assert.ok(effect.group.children.length <= 14);
      effect.update(.5);
      effect.group.updateMatrixWorld(true);
      effect.group.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
    }
    assert.equal(scene._combatEffects.length, 2);
    return scene._combatEffects.at(-1).profile;
  } finally {
    scene.clearCombatEffects();
    scene.pause();
    assert.equal(scene.scene.children.length, 0);
  }
}

for (const { cardId, name, environmentId } of FIELD_SPELL_ENVIRONMENT_CATALOG) {
  // The source and second placement must have different original names.
  const code = Number(cardId), initial = code === MAUSOLEUM ? ZOMBIE_WORLD : MAUSOLEUM;
  const sourceCode = resources.canonicalCodeToSource.get(code) ?? code;
  const events = [], messages = [];
  let pendingObserved = false;
  const game = new NativeDuelGame({
    onDecision(request) {
      if (request.nativeKind === 'SELECT_CHAIN') return null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(card => card.uid);
      return request.choices[0].value;
    },
    onStateChange(state) {
      if (state.pendingNativeDecision?.type !== M.SELECT_YESNO || state.opponentFieldSpell?.id !== initial) return;
      assert.equal(state.opponentFieldSpell.fieldActivationState, 'pending');
      assert.equal(resolveFieldEnvironmentSelection(state).sourceCardId, null);
      pendingObserved = true;
    },
    onAnimation(event) {
      if (event.type === 'field-source-change' && event.resolved && event.active) events.push(event);
    }
  }, {
    rulesMode: 'native', nativeResources: resources, seed: [1n, 2n, 3n, 4n], teams: [team, team], aiDelay: 0,
    validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { coreModule, createCore: () => core, onMessages: batch => messages.push(...batch) }
  });
  try {
    assert.equal(await game.initDecks([base], [base]), true);
    assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
    for (const id of [initial, LAND_FLIPPING]) game.runtime.addCard({ code: id, controller: 0, location: L.HAND });
    game.runtime.addCard({ code, controller: 1, location: L.GRAVE, position: P.FACEUP_ATTACK });
    assert.equal(await game.start(), true);
    const uid = id => game.playerHand.find(card => card.id === id).uid;
    assert.equal(await game.activateFieldSpellFromHand(uid(initial)), true);
    // Field Power Bonus may have already placed itself in the Standby Phase.
    const previous = game.playerFieldSpell.fieldActivationSequence;
    const start = messages.length;
    events.length = 0;
    assert.equal(await game.playSpellTrap(uid(LAND_FLIPPING), 2), true);
    assert.equal(game.nativeError, null);
    assert.deepEqual(game.runtime.errors, []);
    assert.equal(messages.some(m => m.type === M.RETRY), false);
    const chain = messages.slice(start);
    assert.ok(chain.some(m => m.type === M.CHAINING && m.code === LAND_FLIPPING));
    assert.ok(chain.some(m => m.type === M.CHAIN_SOLVED));
    assert.ok(chain.some(m => m.type === M.MOVE && m.card === sourceCode && m.from.location === L.GRAVE
      && m.to.controller === 0 && m.to.location === L.SZONE && m.to.sequence === 5));
    assert.ok(pendingObserved);
    assert.equal(game.opponentFieldSpell.fieldActivationSequence, previous + 1);
    assert.equal(game.playerFieldSpell.fieldActivationSequence, previous + 2);
    assert.equal(game.playerFieldSpell.nativeCode, sourceCode);
    const selection = resolveFieldEnvironmentSelection(game);
    assert.equal(selection.sourceCardId, cardId);
    assert.equal(selection.environmentId, environmentId);
    assert.equal(selection.environment.fieldSpellCardId, cardId);
    assert.equal(selection.isFallback, false);
    assert.deepEqual(events.map(e => [e.target, e.card.id]), [['opponent', String(initial)], ['player', cardId]]);
    const profile = verifyScene(events, game);
    assert.equal(profile.sourceCardId, cardId);
    cards.push({ cardId, sourceCode, name, environmentId, backdrop: selection.environment.backdropUrl,
      effect: profile.id, shape: profile.shape });
  } catch (error) {
    throw new Error(`${name} (${cardId}) — ${game.nativeError?.message ?? error.message}`, { cause: error });
  } finally { game.dispose(); }
}

const distinct = field => new Set(cards.map(row => row[field])).size;
assert.equal(cards.length, 339);
for (const field of ['cardId', 'backdrop', 'effect']) assert.equal(distinct(field), cards.length);
console.log(JSON.stringify({ scenario: 'Land Flipping', checks: 'native projection, public VFX and Three.js scene with simulated anchors',
  passed: cards.length, distinctBackdrops: distinct('backdrop'), distinctProfiles: distinct('effect'),
  distinctShapes: distinct('shape'), canonicalBindings: cards.filter(c => String(c.sourceCode) !== c.cardId).length,
  cards }, null, 2));
