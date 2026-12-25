import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';
import { nativeLocationToCardRef, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { OcgLocation, OcgMessageType, OcgPosition } from '../src/core/native/vendor/ocgcore/index.js';
import { hasResolvedFieldSpellActivation } from '../src/core/FieldSpellRules.js';
import { createCampaignDuelTracker } from '../src/content/CampaignDuelTracker.js';
import { resolveFieldEnvironmentSelection } from '../src/ui/FieldEnvironmentRegistry.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';

const resources = loadNativeCardResources({
  fetch: async path => new Response(await readFile(new URL(`../public${path}`, import.meta.url)))
});
const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
const ZOMBIE_WORLD = 4064256, UMI = 22702055, MAUSOLEUM = 80921533;
const METAVERSE = 89208725, MST = 5318639, JUDGMENT = 41420027, DEFLECTOR = 96474800;
const DARK_MAGICIAN = 46986414, BLUE_EYES = 89631139;
const selection = game => resolveFieldEnvironmentSelection(game).sourceCardId;
const resolved = event => event.type === 'field-source-change' && event.resolved === true;
const successful = event => resolved(event) && event.active;

async function fixture(t, startingPlayer = 'player') {
  const states = [], events = [], messages = [];
  const tracker = createCampaignDuelTracker('field-resolution');
  const controls = { nextChain: null, targetSide: null };
  const game = new NativeDuelGame({
    onStateChange: current => {
      tracker.observeState(current);
      states.push({ source: selection(current), player: current.playerFieldSpell,
        opponent: current.opponentFieldSpell, prompt: current.pendingNativeDecision?.type });
    },
    onAnimation: event => events.push(event),
    onDecision: request => {
      const prompt = game.pendingNativeDecision;
      if (request.nativeKind === 'SELECT_CHAIN') {
        const index = prompt.selects.findIndex(card => card.code === controls.nextChain);
        if (index < 0) return null;
        controls.nextChain = null;
        return index;
      }
      if (request.nativeKind === 'SELECT_OPTION') return request.choices.at(-1).value;
      if (request.nativeKind === 'SELECT_CARD' && controls.targetSide) {
        const target = request.candidates.find(c => c.boardRef?.zoneType === 'field'
          && c.boardRef.side === controls.targetSide);
        assert.ok(target);
        controls.targetSide = null;
        return [target.uid];
      }
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(card => card.uid);
      return request.choices[0].value;
    }
  }, {
    rulesMode: 'native', nativeResources: await resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: [team, team], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { onMessages: batch => messages.push(...batch) }
  });
  const base = { id: DARK_MAGICIAN };
  assert.equal(await game.initDecks([base], [base], [], [], { startingPlayer }), true);
  const { OcgLocation: L, OcgMessageType: M, OcgPosition: P } = game.runtime.constants;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
    } finally { game.dispose(); }
  });
  const add = (code, location, sequence = 0, position = P.FACEUP_ATTACK, side = 'player') => {
    game.runtime.addCard({ code, location, sequence, position, controller: game.controllerForSide(side) });
  };
  const setTrap = code => add(code, L.SZONE, 0, P.FACEDOWN_DEFENSE);
  const uid = code => game.playerHand.find(card => card.id === code).uid;
  return { game, L, M, P, states, events, messages, controls, tracker, add, setTrap, uid };
}

test('a hand Field and its Set replacement receive one resolution each, after the response window', async t => {
  const { game, L, states, events, tracker, add, uid } = await fixture(t);
  for (const code of [ZOMBIE_WORLD, UMI, MST]) add(code, L.HAND);
  assert.equal(await game.start(), true);
  assert.equal(await game.activateFieldSpellFromHand(uid(ZOMBIE_WORLD)), true);
  assert.equal(game.playerFieldSpell.fieldActivationSequence, 1);
  assert.equal(selection(game), String(ZOMBIE_WORLD));
  assert.equal(await game.setFieldSpellFaceDownFromHand(uid(UMI)), true);
  assert.ok(game.playerGraveyard.some(card => card.id === ZOMBIE_WORLD));
  assert.equal(game.playerFieldSpell.fieldActivationState, 'set');
  assert.equal(selection(game), null);
  assert.equal(await game.activateSetFieldSpell(), true);
  const pending = states.filter(state => state.player?.fieldActivationState === 'pending');
  assert.deepEqual(new Set(pending.map(state => state.player.id)), new Set([ZOMBIE_WORLD, UMI]));
  assert.ok(pending.every(state => state.source === null && state.player.fieldActivationSequence === 0));
  assert.equal(selection(game), String(UMI));
  assert.equal(game.playerFieldSpell.fieldActivationSequence, 2);
  assert.equal(tracker.snapshot(game).fieldSpellActivations, 2);
  assert.deepEqual(events.filter(successful).map(e => +e.card.id), [ZOMBIE_WORLD, UMI]);
});

for (const startingPlayer of ['player', 'opponent']) {
  test(`Metaverse → Mausoleum ignition keeps the scenery and mission count (first: ${startingPlayer})`, async t => {
    const { game, L, M, states, events, messages, tracker, add, setTrap } = await fixture(t, startingPlayer);
    setTrap(METAVERSE);
    add(MAUSOLEUM, L.DECK);
    add(DARK_MAGICIAN, L.HAND);
    add(MST, L.HAND);
    assert.equal(await game.start(), true);
    assert.equal(await game.activateSetSpellTrap(0), true);
    assert.deepEqual(messages.filter(m => m.type === M.CHAINING).map(m => m.code), [METAVERSE]);
    const fields = events.filter(successful);
    assert.equal(fields.length, 1);
    assert.equal(+fields[0].card.id, MAUSOLEUM);
    assert.equal(fields[0].target, 'player');
    assert.equal(createPublicCombatVisual(fields[0], {}).kind, 'activate');
    assert.doesNotMatch(JSON.stringify(fields[0]), /nativeRef|nativeQuery|runtimeInstance|native_\d/);
    const before = game.playerFieldSpell;
    const action = game.getAvailableActions().nativeActions.find(a => a.kind === 'SELECT_ACTIVATE'
      && a.cardUid === before.uid);
    assert.ok(action);
    states.length = 0;
    assert.equal(await game.activateNativeAction(action.id), true);
    assert.equal(game.playerLP, 6000);
    assert.ok(game.playerMonsters.some(c => c?.id === DARK_MAGICIAN));
    assert.ok(states.some(state => state.prompt === M.SELECT_POSITION));
    assert.ok(states.every(state => state.source === String(MAUSOLEUM)
      && state.player.fieldActivationSequence === 1 && state.player.uid === before.uid));
    assert.equal(tracker.snapshot(game).fieldSpellActivations, 1);
  });
}

test('a second copy replacing the pending original in link 2 gets the only active resolution', async t => {
  const { game, L, M, messages, events, controls, tracker, add, setTrap, uid } = await fixture(t);
  setTrap(METAVERSE);
  add(ZOMBIE_WORLD, L.HAND);
  add(ZOMBIE_WORLD, L.DECK);
  add(BLUE_EYES, L.MZONE);
  assert.equal(await game.start(), true);
  const original = uid(ZOMBIE_WORLD);
  controls.nextChain = METAVERSE;
  assert.equal(await game.activateFieldSpellFromHand(original), true);
  assert.deepEqual(messages.filter(m => m.type === M.CHAIN_SOLVED).map(m => m.chain_size), [2, 1]);
  assert.equal(game.playerGraveyard.find(c => c.id === ZOMBIE_WORLD).uid, original);
  assert.notEqual(game.playerFieldSpell.uid, original);
  assert.equal(game.playerFieldSpell.fieldActivationSequence, 1);
  assert.equal(selection(game), String(ZOMBIE_WORLD));
  assert.equal(game.playerMonsters[0].currentRace, 'Zombie');
  assert.deepEqual(events.filter(resolved).map(e => e.active), [true, false]);
  assert.equal(tracker.snapshot(game).fieldSpellActivations, 1);
});

for (const response of [JUDGMENT, MST]) {
  test(`${response === JUDGMENT ? 'Negating' : 'Destroying'} a pending Field never publishes its scenery or spends a resolution number`, async t => {
    const { game, L, M, states, events, messages, controls, tracker, add, setTrap, uid } = await fixture(t);
    setTrap(response);
    add(ZOMBIE_WORLD, L.HAND);
    add(UMI, L.HAND);
    add(BLUE_EYES, L.MZONE);
    assert.equal(await game.start(), true);
    controls.nextChain = response;
    assert.equal(await game.activateFieldSpellFromHand(uid(ZOMBIE_WORLD)), true);
    assert.equal(game.playerLP, response === JUDGMENT ? 4000 : 8000);
    assert.equal(messages.some(m => m.type === M.CHAIN_NEGATED), response === JUDGMENT);
    assert.equal(game.playerFieldSpell, null);
    assert.equal(game.playerMonsters[0].currentRace, 'Dragon');
    assert.equal(tracker.snapshot(game).fieldSpellActivations, 0);
    assert.ok(states.every(state => state.source === null));
    assert.equal(events.filter(successful).length, 0);
    const cancelled = events.find(resolved);
    assert.equal(cancelled.negated, response === JUDGMENT);
    assert.equal(createPublicCombatVisual(cancelled, {}), null);
    assert.equal(await game.activateFieldSpellFromHand(uid(UMI)), true);
    assert.equal(game.playerFieldSpell.fieldActivationSequence, 1);
  });
}

for (const duringActivation of [true, false]) {
  test(`Magic Deflector ${duringActivation ? 'chained to' : 'after'} Zombie World suspends the scenery until the core restores its effect`, async t => {
    const { game, L, M, messages, controls, tracker, add, setTrap, uid } = await fixture(t);
    setTrap(DEFLECTOR);
    add(ZOMBIE_WORLD, L.HAND);
    add(BLUE_EYES, L.MZONE);
    assert.equal(await game.start(), true);
    if (duringActivation) controls.nextChain = DEFLECTOR;
    assert.equal(await game.activateFieldSpellFromHand(uid(ZOMBIE_WORLD)), true);
    if (!duringActivation) {
      assert.equal(game.playerMonsters[0].currentRace, 'Zombie');
      assert.equal(selection(game), String(ZOMBIE_WORLD));
      assert.equal(await game.activateSetSpellTrap(0), true);
    }
    const disabled = game.playerFieldSpell;
    assert.equal(messages.some(m => m.type === M.CHAIN_DISABLED), duringActivation);
    assert.equal(messages.some(m => m.type === M.CHAIN_NEGATED), false);
    assert.equal(hasResolvedFieldSpellActivation(disabled), true);
    assert.equal(disabled.effectNegated, true);
    assert.equal(game.playerMonsters[0].currentRace, 'Dragon');
    assert.equal(selection(game), null);
    assert.equal(await game.changePhase('end'), true);
    assert.equal(game.playerFieldSpell.uid, disabled.uid);
    assert.equal(game.playerFieldSpell.effectNegated, false);
    assert.equal(game.playerMonsters[0].currentRace, 'Zombie');
    assert.equal(game.playerFieldSpell.fieldActivationSequence, 1);
    assert.equal(selection(game), String(ZOMBIE_WORLD));
    assert.equal(tracker.snapshot(game).fieldSpellActivations, 1);
  });
}

test('Land Flipping keeps both placements pending across a native decision and restores the survivor', async t => {
  const { game, L, M, P, states, events, controls, add, uid } = await fixture(t);
  const LAND_FLIPPING = 61264008;
  for (const code of [MAUSOLEUM, LAND_FLIPPING, MST]) add(code, L.HAND);
  add(UMI, L.GRAVE, 0, P.FACEUP_ATTACK, 'opponent');
  assert.equal(await game.start(), true);
  assert.equal(await game.activateFieldSpellFromHand(uid(MAUSOLEUM)), true);
  const original = game.playerFieldSpell;
  assert.equal(await game.playSpellTrap(uid(LAND_FLIPPING), 2), true);
  const window = states.find(s => s.prompt === M.SELECT_YESNO && s.opponent?.id === MAUSOLEUM);
  assert.ok(window, 'the core asks whether to place the second Field');
  assert.equal(window.source, null);
  assert.equal(window.opponent.fieldActivationState, 'pending');
  assert.equal(window.opponent.fieldActivationSequence, 0);
  assert.equal(game.opponentFieldSpell.uid, original.uid);
  assert.equal(game.opponentFieldSpell.fieldActivationSequence, 2);
  assert.equal(game.playerFieldSpell.fieldActivationSequence, 3);
  assert.equal(selection(game), String(UMI));
  assert.deepEqual(events.filter(successful).map(e => [e.target, +e.card.id]),
    [['player', MAUSOLEUM], ['opponent', MAUSOLEUM], ['player', UMI]]);
  controls.targetSide = 'player';
  assert.equal(await game.playSpellTrap(uid(MST), 2), true);
  assert.equal(game.playerFieldSpell, null);
  assert.equal(selection(game), String(MAUSOLEUM));
  assert.equal(game.opponentFieldSpell.fieldActivationSequence, 2);
});

test('Set Rotation cannot produce a public Field event from either face-down placement', async t => {
  const { game, L, events, add, uid } = await fixture(t);
  const ROTATION = 73468603;
  add(ROTATION, L.HAND);
  add(ZOMBIE_WORLD, L.DECK);
  add(UMI, L.DECK);
  assert.equal(await game.start(), true);
  assert.equal(await game.playSpellTrap(uid(ROTATION), 2), true);
  assert.equal(game.playerFieldSpell.fieldActivationState, 'set');
  assert.equal(game.opponentFieldSpell.fieldActivationState, 'set');
  assert.equal(selection(game), null);
  const fieldEvents = events.filter(event => event.type === 'field-source-change');
  assert.equal(fieldEvents.length, 2);
  assert.ok(fieldEvents.every(e => !e.card && e.hidden && !e.resolved));
  assert.ok(fieldEvents.every(e => e.from.zoneType === 'deck' && !Object.hasOwn(e.from, 'zoneIndex')));
  assert.doesNotMatch(JSON.stringify(fieldEvents), /4064256|22702055|Zombie World|Umi/);
  assert.equal(await game.activateSetFieldSpell(), true);
  assert.equal(selection(game), String(game.playerFieldSpell.id));
  assert.equal(game.playerFieldSpell.fieldActivationSequence, 1);
  assert.equal(game.opponentFieldSpell.fieldActivationState, 'set');
  assert.deepEqual(events.filter(successful).map(e => e.target), ['player']);
});

test('Field shortcuts reject ordinary Spells and stale references in a reused Field Zone', async t => {
  const { game, L, add, uid } = await fixture(t);
  for (const code of [ZOMBIE_WORLD, MAUSOLEUM, MST, DARK_MAGICIAN]) add(code, L.HAND);
  assert.equal(game.canStartFieldSpellAction('player'), false);
  assert.equal(await game.start(), true);
  assert.equal(game.canStartFieldSpellAction('player'), true);
  assert.equal(await game.activateFieldSpellFromHand(uid(ZOMBIE_WORLD)), true);
  const original = game.playerFieldSpell;
  const prompt = game.pendingNativeDecision;
  const typhoon = game.playerHand.find(card => card.id === MST);
  assert.equal(game.canSetSpell(typhoon), true);
  assert.equal(game.canActivateSpell(typhoon), true);
  assert.equal(await game.activateFieldSpellFromHand(typhoon.uid), false);
  assert.equal(await game.setFieldSpellFaceDownFromHand(typhoon.uid), false);
  assert.equal(game.pendingNativeDecision, prompt);
  assert.equal(game.playerFieldSpell, original);
  assert.equal(await game.activateFieldSpellFromHand(uid(MAUSOLEUM)), true);
  assert.equal(game.canActivateSpell(game.playerFieldSpell), true);
  assert.equal(game.canActivateSpell(original), false);
  assert.equal(selection(game), String(MAUSOLEUM));
  assert.equal(game.playerLP, 8000);
});

test('public effects never expose private pile positions or the opponent’s hand ordinal', () => {
  const L = OcgLocation, M = OcgMessageType, P = OcgPosition;
  for (const playerController of [0, 1]) {
    const opponent = 1 - playerController;
    const placed = { controller: opponent, location: L.SZONE, sequence: 5, position: P.FACEDOWN };
    for (const [location, controller, zoneType] of [[L.DECK, playerController, 'deck'],
      [L.DECK, opponent, 'deck'], [L.HAND, opponent, 'hand'],
      [L.EXTRA, opponent, 'extra-deck'], [L.REMOVED, opponent, 'banished']]) {
      const from = { controller, location, position: P.FACEDOWN, sequence: 43 };
      const expected = { owner: controller === playerController ? 'player' : 'opponent', zoneType };
      assert.deepEqual(nativeLocationToCardRef({ ...from, get sequence() {
        assert.fail('decorative mapping should not request a hidden ordinal');
      } }, playerController), expected);
      const hidden = { playerController, queryCard: () => assert.fail('hidden query'),
        getCardMetadata: () => assert.fail('hidden metadata') };
      const { events } = translateNativeVisualEvents({ type: M.MOVE, from, to: placed,
        get card() { assert.fail('hidden passcode'); } }, hidden);
      assert.ok(events.length > 0);
      for (const event of events) {
        assert.deepEqual(event.from, expected);
        assert.equal(event.to.zoneIndex, 0);
        assert.equal(event.card, null);
      }
      const back = translateNativeVisualEvents({ type: M.MOVE, from: placed, to: from,
        get card() { assert.fail('hidden passcode'); } }, hidden).events[0];
      assert.deepEqual(back.to, expected);
      assert.equal(Object.hasOwn(back, 'zoneIndex'), false);
    }
    assert.equal(nativeLocationToCardRef({ controller: playerController, location: L.HAND, sequence: 2 },
      playerController).zoneIndex, 2);
  }
});
