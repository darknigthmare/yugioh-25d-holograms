import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { PerspectiveCamera, Scene } from 'three';
import { endTurn, makeSession, perform, reachIdle } from '../scripts/native-field-audit-harness.mjs';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';
import { RealDuelView } from '../src/ui/RealDuelView.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { DuelViewController } from '../src/ui/DuelViewController.js';
import { publicBoardEffect } from '../src/ui/PublicBoardEffect.js';
import { resolveDuelSoundCue } from '../src/ui/DuelSoundCues.js';

const card = { id: '89631139', name: 'Dragon', race: 'Dragon', attribute: 'LIGHT' };
const monster = (controller, sequence = 0, position = 1) => ({ controller, location: 4, sequence, position });
const source = monster(0);
const defender = monster(1);
const empty = { controller: 0, location: 0, sequence: 0, position: 0 };
const calculate = (target = defender) => ({ type: 111, card: source, target });

function protocol() {
  const context = createNativeVisualContext({ getCardAt: loc => {
    assert.equal(loc.position & 10, 0, 'no concealed participant read');
    return card;
  } });
  const translate = msg => translateNativeVisualEvents(msg, context);
  const project = msg => translate(msg).events;
  const declare = (target = defender) => project({ type: 110, card: source, target })[0];
  const impact = target => project(calculate(target)).find(event => event.type === 'attack-impact');
  project({ type: 10 });
  return { translate, project, declare, impact };
}

function sceneFixture(t) {
  const documentRef = { hidden: false };
  const windowRef = { performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  const scene = new RealDuelScene3D({ documentRef, windowRef });
  scene.scene = new Scene();
  scene.camera = new PerspectiveCamera();
  scene.renderer = { render() {} };
  scene.active = true;
  scene.setDuelistAvatars({ playerAvatarId: 'yugi', opponentAvatarId: 'kaiba' });
  const view = new RealDuelView({ documentRef, windowRef, enable3D: false });
  view.active = true;
  view.gameState = { playerMonsters: [card], opponentMonsters: [card, card] };
  view.scene3D = scene;
  view._publicZonePosition = ref => [ref.zoneIndex, .5, ref.owner === 'player' ? 4 : -4];
  t.after(() => view.dispose());
  return { scene, view, ...protocol() };
}

test('a long Chain can outlive the entire 3D charge without a projectile, hit, recoil or stranded gesture', t => {
  const { view, scene, declare, project } = sceneFixture(t);
  assert.equal(view.playAnimation(declare()), true);
  const [charge] = scene._combatEffects;
  assert.equal(charge.profile.shape, 'charge');
  assert.ok(charge.group.getObjectByName('charge-core'));
  assert.equal(charge.group.getObjectByName('impact-wave'), undefined);
  assert.equal(charge.group.getObjectByName('blue-eyes-white-core'), undefined);
  const victim = scene._fieldHolograms.get('opponent:main:0').object;
  for (const frame of [100, 480, 720, 900]) {
    scene._onFrame(frame);
    assert.equal(scene._monsterPoses.has(victim), false);
    const sparks = charge.group.getObjectByName('energy-sparks');
    assert.ok(sparks.geometry.attributes.position.array.every(n => Number.isFinite(n) && Math.abs(n) < 2));
  }
  scene._onFrame(30000);
  assert.equal(scene._combatEffects.length, 0);
  assert.equal(scene._duelistAvatars.get('player').getGestureState().kind, 'attack');
  view.playAnimation(project({ type: 112 })[0]);
  assert.equal(scene._duelistAvatars.get('player').getGestureState(), null);
  assert.equal(scene._combatEffects[0].profile.shape, 'broken-seal');
  assert.equal(scene._monsterPoses.has(victim), false);
});

test('an accepted replay retires the original charge and hits only the final calculated target once', t => {
  const { view, scene, declare, project, impact } = sceneFixture(t);
  const first = declare();
  view.playAnimation(first);
  const [charge] = scene._combatEffects;
  assert.equal(view.playAnimation(project({ type: 13, description: 30n })[0]), true);
  assert.equal(charge.group.parent, null);
  const replay = declare(monster(1, 1));
  assert.equal(replay.nativeAttackId, first.nativeAttackId);
  view.playAnimation(replay);
  const gesture = scene._duelistAvatars.get('player').getGestureState().gestureId;
  project({ type: 113 });
  const result = impact(monster(1, 1));
  assert.equal(result.replayCount, 1);
  assert.equal(view.playAnimation(result), true);
  assert.equal(view.playAnimation({ ...result }), false);
  assert.equal(impact(monster(1, 1)), undefined, 'duplicate BATTLE has no remaining declaration');
  assert.equal(scene._duelistAvatars.get('player').getGestureState().gestureId, gesture);
  assert.equal(scene._combatEffects.length, 1);
  const [flight] = scene._combatEffects;
  assert.equal(flight.profile.shape, 'blue-eyes-stream');
  assert.equal(scene._monsterPoses.has(scene._fieldHolograms.get('opponent:main:0').object), false);
  assert.equal(scene._monsterPoses.get(scene._fieldHolograms.get('opponent:main:1').object).animation.kind, 'recoil');
  scene._onFrame(flight.duration * .65);
  assert.equal(flight.group.getObjectByName('impact-wave').visible, true);
});

test('the calculation can redirect to Extra or direct without looking up any hidden card or replacing the attacker', () => {
  for (const target of [empty, monster(1, 5, 8)]) {
    const { project, declare, impact } = protocol();
    declare(monster(1, 4, 8));
    project({ type: 113 });
    const result = impact(target);
    assert.equal('targetCard' in result, false);
    const visual = createPublicCombatVisual(result, { getMonsterEntries: () => assert.fail('No lookup in a later batch') });
    assert.equal(visual.card.id, card.id);
    assert.equal(visual.attackStage, 'impact');
    assert.deepEqual(visual.target, target === empty ? { owner: 'opponent', direct: true }
      : { owner: 'opponent', zoneType: 'extra', zoneIndex: 1 });
  }
});

test('an invalid location, returned priority, cancelled declaration or skipped calculation creates no impact', () => {
  for (const boundary of [{ type: 112 }, { type: 10 }, { type: 11 }, { type: 114 }, { type: 40 },
    { type: 41, phase: 256 }, { type: 5, player: 1, reason: 1 }]) {
    const { declare, project, impact } = protocol();
    declare();
    project(boundary);
    project({ type: 113 });
    assert.equal(impact(), undefined);
  }
  for (const target of [undefined, monster(1, 7), { ...defender, location: 16 }, source]) {
    const { declare, project } = protocol();
    declare();
    project({ type: 113 });
    const events = project({ ...calculate(), target });
    assert.equal(events.some(event => event.type === 'attack-impact'), false);
  }
  const { declare, impact } = protocol();
  declare();
  assert.equal(impact(), undefined, 'no Damage Step');
});

test('stale destruction marks and replacement moves do not destroy an unrelated card', () => {
  for (const mode of ['replaced', 'next-action']) {
    const { project } = protocol();
    project(calculate({ ...defender, destroyed: true }));
    if (mode === 'next-action') project({ type: 114 });
    const events = project({ type: 50, card: 89631139, from: defender, to: { ...defender, location: 16 },
      ...(mode === 'replaced' ? { reason: 64 } : {}) });
    assert.equal(events.some(event => event.type === 'destroy'), false);
  }
});

test('pile effects use public pile positions, while a hand effect uses the console without ordinal', () => {
  const view = new RealDuelView({ enable3D: false });
  const selectors = [];
  view.boardElement = { offsetWidth: 200, offsetHeight: 200, querySelector(selector) {
    selectors.push(selector);
    return { offsetLeft: 89, offsetTop: 91, offsetWidth: 20, offsetHeight: 20, offsetParent: this };
  } };
  view.dom3DAdapter = { boardObject: { localToWorld: value => value } };
  const visual = zoneType => createPublicCombatVisual({ type: 'activate', target: 'opponent', nativeChain: true,
    card, zoneType, zoneIndex: 3 }, {}, ref => {
    assert.equal('zoneIndex' in ref, false);
    return view._publicZonePosition(ref);
  });
  for (const zoneType of ['banished', 'deck', 'graveyard', 'extra-deck']) {
    assert.deepEqual(visual(zoneType).source, [-1, -1, 0]);
  }
  assert.deepEqual(visual('hand').source, { owner: 'opponent', direct: true });
  assert.deepEqual(selectors, ['#opponent-banished-zone', '#opponent-deck-zone',
    '#opponent-graveyard-zone', '#opponent-extra-zone']);
});

test('actual native Typhoon and Book of Moon resolve at the selected slot only, never on a Solemn Judgment', async t => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
  for (const [spell, victim, location, sequence, zoneType, motif] of [
    [5318639, 80921533, 8, 5, 'field', 'typhoon-spiral-0'],
    [14087893, 89631139, 4, 4, 'main', 'moon-veil']
  ]) {
    for (const negate of [false, true]) {
      const session = await makeSession(inputs, core, 'targeted spell');
      try {
        session.add(spell, 0, 2).add(victim, 1, location, sequence);
        if (negate) session.add(41420027, 1, 8, 2, 8);
        session.baseDecks().start();
        perform(session, 'activate', spell, { codes: [victim], chainCodes: negate ? [41420027] : [] });
        assert.equal(session.messages.some(m => m.type === session.C.OcgMessageType.CHAIN_NEGATED), negate);
        const ctx = createNativeVisualContext({ getCardMetadata: code => inputs.resources.metadata.get(code) });
        const events = session.messages.flatMap(m => translateNativeVisualEvents(m, ctx).events);
        const declaration = events.find(e => e.type === 'activate' && Number(e.card.id) === spell);
        const { view, scene } = sceneFixture(t);
        assert.equal(view.playAnimation(declaration), true);
        assert.equal(scene._combatEffects.at(-1).profile.id, 'spell-rune');
        const results = events.filter(e => e.type === 'native-spell-result');
        assert.equal(results.length, negate ? 0 : 1);
        if (negate) continue;
        const [result] = results;
        assert.equal('targetCard' in result, false);
        const visual = createPublicCombatVisual(result, {});
        assert.deepEqual(visual.source, { owner: 'player', zoneType: 'spell', zoneIndex: 0 });
        const zoneIndex = zoneType === 'field' ? 0 : sequence;
        assert.deepEqual(visual.target, { owner: 'opponent', zoneType, zoneIndex });
        assert.equal(view.playAnimation(result), true);
        const group = scene._combatEffects.at(-1).group;
        const mesh = group.getObjectByName(motif);
        assert.equal(mesh.position.x + group.position.x, zoneIndex);
        assert.equal(mesh.position.z + group.position.z, -4);
      } finally { session.duel.close(); }
    }
  }
});

test('a different slot changing or a target disappearing before resolution never confirms Book of Moon', () => {
  const { project } = protocol();
  project({ type: 70, code: 14087893, controller: 0, location: 8, sequence: 1, position: 1, chain_size: 1 });
  project({ type: 83, cards: [defender] });
  project({ type: 71, chain_size: 1 });
  const conceal = sequence => ({ type: 53, ...monster(1, sequence, 8), prev_position: 1,
    get code() { assert.fail('concealed identity'); } });
  project(conceal(0));
  project({ type: 72, chain_size: 1 });
  project(conceal(1));
  const events = project({ type: 73, chain_size: 1 });
  assert.equal(events.some(e => e.type === 'native-spell-result'), false);
});

// Exercise the shipped DOM router, with no renderer or live engine replaced
// inside the app. An accidental lookup or mutation of a wrong card fails.
const sourceText = readFileSync(new URL('../main.js', import.meta.url), 'utf8');
const handler = sourceText.match(/function handleGameAnimations\(event\) \{[^]*?\n\}/)[0];
const projectileType = vm.runInNewContext('(' + sourceText.match(/function getAttackProjType\([^]*?\n\}/)[0] + ')');
function router({ rendered3D = false, native = true, querySelector = () => null, attackProfile,
  duelHUD = { handle() {} }, playDuelCue = () => {} } = {}) {
  const trace = [], strikes = [];
  const zone = name => ({ name, querySelector });
  const board = { querySelector: selector => zone(selector), appendChild() {}, clientHeight: 900 };
  const route = vm.runInNewContext('(' + handler + ')', {
    game: native ? { activateNativeAction() {} } : {},
    document: { getElementById: id => id === 'duel-board' ? board : zone(id),
      createElement: () => ({ style: {}, name: 'console', remove() {} }) },
    getMotionDuration: n => n,
    publicCardConfirmation: { handle: () => false }, campaignTracker: null,
    duelViewController: { playAnimation: () => rendered3D, attackProfile },
    findMonsterZoneElement: (_, owner, ref) => zone(owner + '-' + ref.zoneType + '-' + ref.zoneIndex),
    getZonePan: () => 0, getLocalCoords: el => ({ x: el.name, y: 0 }),
    playAttack: (_, __, id) => trace.push(id ?? 'sound'), playClick() {}, playSummon() {}, playExplosion() {},
    animateAttack: async (_, src, dst, color, type) => trace.push(attackProfile ? [color, type] : [src.name, dst.name]),
    createExplosion: (_, x) => trace.push(x), getAttackProjType: projectileType, getAttributeColor: () => '',
    duelHUD, playDuelCue, scoreStrike: event => strikes.push(event.nativeAttackId),
    playLpLoss: () => trace.push('damage'), triggerLPLossAnimation() {}
  });
  return { trace, route, strikes };
}

test('actual hand adjustment, a Shiranui send cost and a Sandbox discard use the correct public pile signals', async () => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  for (const adjustment of [true,false]) {
    const session = await makeSession(inputs,core,'hand to graveyard');
    try {
      const { HAND, GRAVE } = session.C.OcgLocation;
      if (adjustment) {
        for (const id of [89631139,46986414,89631139,46986414,89631139,15025844,97590747,97590747]) {
          session.add(id,0,HAND);
        }
        session.baseDecks().start();
        endTurn(session);
      } else {
        session.add(40005099,0,HAND).add(89631139,0,HAND).add(36630403,0,GRAVE).baseDecks().start();
        perform(session,'activate',40005099);
        perform(session,'activate',40005099,{ codes:[89631139,36630403], option:0 });
      }
      const ctx = createNativeVisualContext({ getCardMetadata: code => inputs.resources.metadata.get(code) });
      const events = session.messages.flatMap(m => translateNativeVisualEvents(m,ctx).events);
      const arrivals = events.filter(e => e.type === 'move' && e.from?.zoneType === 'hand' && e.to?.zoneType === 'graveyard');
      assert.equal(arrivals.length,adjustment ? 2 : 1);
      const kind = adjustment ? 'discard' : 'graveyard';
      const anchor = { owner:'player', zoneType:'graveyard' };
      for (const rendered3D of [false,true]) {
        const markers = [], tones = [];
        const options = { rendered3D, duelHUD:{ handle(e, shown) {
          assert.equal(shown,rendered3D);
          markers.push(publicBoardEffect(e));
        } },
          playDuelCue:e => tones.push(resolveDuelSoundCue(e).id) };
        const { route } = router(options);
        arrivals.forEach(route);
        assert.deepEqual(markers,arrivals.map(() => ({ kind, anchor })));
        assert.deepEqual(tones,arrivals.map(() => kind));
        const sandbox = router({ ...options, native:false });
        sandbox.route({ type:'discard', target:'player' });
        sandbox.route({ type:'discard', target:'player', publicDiscard:true, private:true });
        sandbox.route({ type:'discard', target:'player', publicDiscard:true });
        assert.equal(markers.length,arrivals.length+1);
        assert.equal(tones.length,markers.length);
        assert.deepEqual(markers.at(-1),{ kind:'discard', anchor });
        assert.equal(tones.at(-1),'discard');
      }
    } finally { session.duel.close(); }
  }
});

test('actual public transfers and Deck actions drive one scene marker per destination and the matching motif', async t => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  for (const [spell, kind, count, sound = kind] of [[63394872,'relocate',1], [4031928,'control',1], [31036355,'swap',1],
    [66059345,'reveal',6], [32807846,'shuffle',1], [73988674,'shuffle',2,'shuffle-extra']]) {
    const session = await makeSession(inputs, core, 'board signal ' + kind);
    try {
      const { HAND, MZONE, SZONE, EXTRA, DECK } = session.C.OcgLocation;
      if (spell === 73988674) {
        // Tri-and-Guess privately confirms each Extra Deck, then publicly shuffles both.
        session.add(spell,0,SZONE,0,session.C.OcgPosition.FACEDOWN_DEFENSE);
        for (let i=0;i<2;i++) session.add(23995346,0,EXTRA).add(84013237,1,EXTRA);
      } else session.add(spell,0,HAND);
      session.add(97590747,0,MZONE).add(89631139,1,MZONE);
      if (sound === 'reveal' || sound === 'shuffle') {
        for (const code of [46986414,89631139,97590747,83764718,55144522,91152256]) session.add(code,0,DECK);
      }
      session.baseDecks().start();
      perform(session,'activate',spell);
      if (kind === 'relocate') perform(session,'activate',spell);
      const context = createNativeVisualContext({ getCardMetadata: code => inputs.resources.metadata.get(code) });
      const events = session.messages.flatMap(m => translateNativeVisualEvents(m,context).events);
      if (spell === 73988674) {
        const inspections = events.filter(e => e.type === 'inspect');
        assert.ok(inspections.length > 0);
        assert.ok(inspections.every(e => !publicBoardEffect(e) && !resolveDuelSoundCue(e)));
      }
      const actions = events.filter(e => publicBoardEffect(e)?.kind === kind);
      assert.equal(actions.length,count,kind);
      const { view,scene } = sceneFixture(t);
      view._publicZonePosition = ref => [ref.zoneIndex ?? 7, .5, ref.owner === 'player' ? 4 : -4];
      for (const e of actions) {
        assert.equal(resolveDuelSoundCue(e)?.id,sound);
        assert.equal(view.playAnimation(e),true);
        assert.equal(view.playAnimation(e),false);
      }
      assert.deepEqual(scene._combatEffects.map(fx => fx.boardKind),spell === 73988674 ? [kind,kind] : [kind]);
      const marker = scene._combatEffects[0];
      assert.equal(Boolean(marker.group.getObjectByName('departure')),!!publicBoardEffect(actions[0]).source);
      scene._onFrame(marker.duration+5);
      assert.equal(scene._combatEffects.length,0);
    } finally { session.duel.close(); }
  }
});

test('live changes of position and Xyz materials signal the public monster once without duplicating a summon or destruction', async t => {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  for (const attach of [false,true]) {
    const session = await makeSession(inputs, core, attach ? 'Bug Matrix' : 'Gagaga Cowboy');
    try {
      const { HAND, MZONE, EXTRA } = session.C.OcgLocation;
      const { FACEUP_DEFENSE } = session.C.OcgPosition;
      if (attach) {
        session.add(86643777,0,HAND).add(12615446,0,MZONE).add(94344242,0,HAND).baseDecks().start();
        perform(session,'activate',86643777);
        perform(session,'activate',86643777,{ codes:[94344242,12615446] });
      } else {
        session.add(12014404,0,EXTRA).add(53129443,0,HAND).add(91152256,0,MZONE)
          .add(91152256,0,MZONE,1,FACEUP_DEFENSE).add(89631139,1,MZONE).baseDecks().start();
        reachIdle(session);
        for (let i=0;i<2;i++) {
          session.respond({ type:session.C.OcgResponseType.SELECT_IDLECMD,
            action:session.C.SelectIdleCMDAction.SELECT_POS_CHANGE, index:0 });
          reachIdle(session);
        }
        perform(session,'special',12014404,{ respond:(prompt,C) => prompt.type === C.OcgMessageType.SELECT_POSITION
          ? { type:C.OcgResponseType.SELECT_POSITION, position:FACEUP_DEFENSE } : null });
        perform(session,'activate',12014404);
        // The second material goes with the destroyed host, not as another detach.
        perform(session,'activate',53129443);
      }
      const context = createNativeVisualContext({ getCardMetadata: code => inputs.resources.metadata.get(code) });
      const events = session.messages.flatMap(m => translateNativeVisualEvents(m,context).events);
      const actions = events.filter(e => e.nativeStanceChange || e.nativeMaterial);
      const kinds = attach ? ['xyz-attach'] : ['stance-defense','stance-attack','xyz-detach'];
      assert.deepEqual(actions.map(e => publicBoardEffect(e)?.kind),kinds);
      assert.deepEqual(actions.map(e => resolveDuelSoundCue(e)?.id),kinds);
      const { view, scene } = sceneFixture(t);
      view._publicZonePosition = ref => [ref.zoneIndex, .5, ref.owner === 'player' ? 4 : -4];
      for (const action of actions) {
        const { anchor, kind } = publicBoardEffect(action);
        assert.deepEqual(anchor,{ owner:'player',zoneType:'main',zoneIndex:kind === 'stance-attack' ? 1 : 0 });
        assert.equal(view.playAnimation(action),true);
        assert.equal(view.playAnimation(action),false);
        assert.deepEqual(scene._combatEffects.map(fx => fx.boardKind),[kind]);
        scene._onFrame(2000);
        assert.equal(scene._combatEffects.length,0);
      }
    } finally { session.duel.close(); }
  }
});

test('confirmed attacks use the same public profile for the sound, projectile shape and color', async () => {
  const view = new DuelViewController();
  view.update({});
  await view._profiles;
  const attackProfile = card => view.attackProfile(card);
  for (const [id, sound, shape] of [
    ['23771716', 'water', 'wave'], ['15808381', 'dragon-flame', 'flame'],
    ['71625222', 'time-magic', 'rune'], ['52265835', 'spark-bolt', 'bolt']
  ]) {
    const { trace, route, strikes } = router({ attackProfile });
    const hit = { type: 'attack-impact', nativeAttackId: 7, direct: false, card: { id },
      attackerSide: 'player', atkZoneIndex: 2, defZoneIndex: 1 };
    route(hit);
    route({ ...hit, private: true, nativeBattleConfirmed: true });
    assert.deepEqual(trace, []);
    assert.deepEqual(strikes, []);
    route({ ...hit, nativeBattleConfirmed: true });
    assert.deepEqual(strikes, [7]);
    assert.deepEqual(trace, [sound, [attackProfile(hit.card).color, shape]]);
    const real = router({ attackProfile, rendered3D: true });
    real.route({ ...hit, nativeBattleConfirmed: true, direct: true, target: 'opponent' });
    assert.deepEqual(real.trace, [sound]);
    assert.deepEqual(real.strikes, [7]);
  }
  for (const flag of ['private', 'isFaceDown', 'faceDown']) {
    assert.equal(attackProfile({ [flag]: true, get id() { assert.fail('hidden card read'); } }), null);
  }
  view.dispose();
  assert.equal(attackProfile(card), null);
});

test('DOM attack waits through declaration, replay and negation, then routes only a fresh calculated direct hit', () => {
  const { route, trace } = router();
  const { declare, project, impact } = protocol();
  route(declare());
  route(project({ type: 112 })[0]);
  project({ type: 10 });
  route(declare());
  route(project({ type: 13, description: 30n })[0]);
  route(declare(null));
  assert.deepEqual(trace, []);
  project({ type: 113 });
  route(impact(empty));
  assert.deepEqual(trace, ['sound', ['player-main-0', 'console']]);
});

test('a 3D strike retains its sound without duplicating the projectile, and Sandbox still plays at contact', () => {
  const real = router({ rendered3D: true });
  const { declare, project, impact } = protocol();
  real.route(declare());
  project({ type: 113 });
  real.route(impact());
  assert.deepEqual(real.trace, ['sound']);
  const sandbox = router({ native: false });
  sandbox.route({ type: 'attack-monster', attackerSide: 'player', atkZoneIndex: 2,
    defZoneType: 'extra', defZoneIndex: 1, card });
  assert.deepEqual(sandbox.trace, ['sound', ['player-main-2', 'opponent-extra-1']]);
});

test('Field and Spell destruction never erase a same-index monster or a synchronized replacement', () => {
  for (const native of [true, false]) {
    const { route, trace } = router({ native, querySelector() {
      assert.equal(native, false, 'native destruction may not mutate a synchronized replacement');
      return null;
    } });
    for (const zoneType of ['field', 'spell', 'extra', 'main']) {
      route({ type: 'destroy', target: 'opponent', zoneType, zoneIndex: 0 });
    }
    route({ type: 'clear-spell', target: 'opponent', zoneType: 'field', zoneIndex: 0 });
    assert.deepEqual(trace, ['opponent-field-zone', '.card-zone.opponent-s-zone[data-index="0"]',
      'opponent-extra-0', 'opponent-main-0']);
  }
});

test('native Set summons and out-of-zone activations preserve public DOM, costs do not play damage', () => {
  const { route, trace } = router();
  route({ type: 'summon', nativeSummonConfirmed: true, hidden: true, faceDown: true, card: null });
  route({ type: 'activate', nativeChain: true, target: 'opponent', zoneType: 'graveyard', zoneIndex: 0, card });
  const { translate } = protocol();
  for (const [type, matcher] of [[100, /paie/], [92, /récupère/], [91, /dégâts/]]) {
    const projected = translate({ type, player: 0, amount: 500 });
    assert.match(projected.logs[0].message, matcher);
    if (type !== 91) projected.events.forEach(route);
  }
  route({ type: 'lp-loss', damage: 0, target: 'opponent' });
  assert.deepEqual(trace, []);
});
