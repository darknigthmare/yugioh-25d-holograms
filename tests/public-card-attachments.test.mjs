import { tokenDisplayName } from '../src/ui/TokenNames.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { cardIdentity, cardReference } from '../src/ui/CardIdentity.js';
import { createCardPrint } from '../src/ui/CardPrint.js';
import * as attachments from '../src/ui/PublicCardAttachments.js';
import { escapeHtml } from '../src/security.js';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';
import { loadNativeCardResources } from '../src/core/native/NativeCardData.js';

const { publicCounterLabel, publicCardAttachments, publicAttachmentSummary, publicAttachmentDetails,
  findPublicBoardCard, syncPublicCardBadges } = attachments;
const main = await readFile(new URL('../main.js', import.meta.url), 'utf8');
const resources = loadNativeCardResources({ fetch: async path =>
  new Response(await readFile(new URL('../public' + path, import.meta.url))) });
const hidden = () => assert.fail('private value was read');
const host = (overrides = {}) => ({
  uid: 'host', id: 84013237, location: 'monster_zone', card_type: 'monster', name: 'Host',
  controllerId: 'player', extra_type: 'xyz', rank: 4, nativePosition: 1,
  xyzMaterials: [{ name: 'First', location: 'overlay' }, { name: 'Second', location: 'overlay' }],
  counters: { 1: 3, 3: 2 }, ...overrides
});

// Exercise the actual production input path without a browser or generated build.
function inspector(game, verifiedPlayableCard = hidden) {
  const display = { innerHTML: '' };
  const document = { querySelector: () => null, getElementById: id => id === 'inspector-display' ? display : null };
  const section = (from, to) => main.slice(main.indexOf(from), main.indexOf(to, main.indexOf(from)));
  const context = { ...attachments, tokenDisplayName, cardIdentity, cardReference, createCardPrint, escapeHtml, getInspectionImageUrl: () => '/card.png',
    game, verifiedPlayableCard, nativeCatalogueToolkit: null, nativeCatalogueResources: null, document };
  vm.runInNewContext([
    section('let inspectorRequest =', "document.addEventListener('mouseover'"),
    section('let inspectedBoardCard =', 'const sideDeckModal'),
    section('function syncBoardZones(', 'function syncZoneCard('),
    'function syncZoneCard() {}'
  ].join('\n'), context);
  const inspect = card => context.inspectVisibleCard({ closest: () => ({
    isConnected: true, dataset: { uid: card.uid, id: String(card.id), cardVisible: 'true' }
  }) });
  return { inspect, sync: state => context.syncBoardZones(state), display };
}

function board(extra = {}) {
  return {
    playerMonsters: [], opponentMonsters: [], playerSpells: [], opponentSpells: [],
    playerHand: [], playerBanished: [], extraMonsterZones: [],
    get playerDeck() { return hidden(); }, get opponentDeck() { return hidden(); },
    get opponentHand() { return hidden(); }, get opponentExtraDeck() { return hidden(); },
    ...extra
  };
}

test('the inspector follows a face-up card onto the opponent’s side, and clears on concealment, replacement or new Duel', async () => {
  const card = host();
  const state = board({ playerMonsters: [card] });
  const { display, inspect, sync } = inspector(state);
  await inspect(card);
  assert.match(display.innerHTML, /2 Matériels Xyz/);
  assert.match(display.innerHTML, /First<\/li><li>Second/);
  assert.match(display.innerHTML, /Compteur Magie × 3/);
  assert.match(display.innerHTML, /Compteur Bushido × 2/);
  state.playerMonsters = [];
  state.extraMonsterZones = [{ controllerId: 'opponent', card: host({
    controllerId: 'opponent', location: 'extra_monster_zone', nativePosition: 4,
    xyzMaterials: [card.xyzMaterials[1]], counters: { 1: 1 }
  }) }];
  sync(state);
  assert.match(display.innerHTML, /1 Matériel Xyz/);
  assert.match(display.innerHTML, /Second/);
  assert.match(display.innerHTML, /Compteur Magie × 1/);
  assert.doesNotMatch(display.innerHTML, /First|Bushido/);
  state.extraMonsterZones[0].card = { isSetFaceDown: true, get uid() { return hidden(); } };
  sync(state);
  assert.doesNotMatch(display.innerHTML, /Second|Host|Magie|Utopie|cid=9575/);
  state.extraMonsterZones = [];
  state.opponentMonsters = [host({ controllerId: 'opponent' })];
  await inspect(card);
  assert.match(display.innerHTML, /Second/);
  state.opponentMonsters = [host({ uid: 'replacement' })];
  sync(state);
  assert.doesNotMatch(display.innerHTML, /Second|Host/);
  state.opponentMonsters = [card];
  await inspect(card);
  sync(board({ playerMonsters: [card] }));
  assert.doesNotMatch(display.innerHTML, /Second|Host/);
});

test('a superseded local catalogue lookup and unavailable private piles cannot displace a recent public inspection', async () => {
  const card = host(), state = board({ playerMonsters: [card] });
  // Local verification is synchronous. Interleave a newer public inspection
  // during lookup, before the first call can replace its result.
  let newer;
  const { display, inspect } = inspector(state, id => {
    if (id === '12') newer = inspect(card);
    return { id, name: 'Previous' };
  });
  await inspect({ id: 11 });
  assert.match(display.innerHTML, /Previous/);
  await inspect({ id: 12 });
  assert.ok(newer);
  await newer;
  assert.match(display.innerHTML, /Second/);
  assert.doesNotMatch(display.innerHTML, /Previous/);
  const own = host({ location: 'banished', isSetFaceDown: true, name: 'My banished card', uid: 'own' });
  state.playerBanished = [own];
  await inspect(own);
  assert.match(display.innerHTML, /Numéro 39 : Utopie/);
  assert.match(display.innerHTML, /cid=9575/);
  assert.doesNotMatch(display.innerHTML, /My banished card/);
  assert.doesNotMatch(display.innerHTML, /public-card-attachments/);
  state.opponentBanished = [{ isSetFaceDown: true, get uid() { return hidden(); } }];
  await inspect({ uid: 'not-present', id: 12 });
  assert.match(display.innerHTML, /inspector-no-card/);
});

test('hidden hosts, concealed materials, invalid types and untrusted names stay out of public DOM', () => {
  for (const props of [{ hidden: true }, { private: true }, { faceDown: true }, { isSetFaceDown: true },
    { nativePosition: 10 }, { location: 'hand' }, { location: 'deck' }, { location: 'extra_deck' }]) {
    const card = { location: 'monster_zone', ...props,
      get counters() { return hidden(); }, get xyzMaterials() { return hidden(); } };
    assert.equal(publicCardAttachments(card), null);
  }
  const info = publicCardAttachments(host({
    xyzMaterials: [
      { name: '<span>1&2</span>', location: 'overlay', uid: 'PRIVATE' },
      { name: '2', location: 'xyz_material' },
      { location: 'hand', get name() { return hidden(); } },
      { location: 'overlay', isSetFaceDown: true, get name() { return hidden(); } }
    ], counters: { spell: 2, 4105: 1, 9: 2, 8: 0, 10: -1, 11: 65536, 12: 1.3, '<img>': 4 }
  }));
  assert.equal(info.total, 5);
  assert.equal(publicCounterLabel(0x1009), 'Compteur Venin');
  assert.equal(publicCounterLabel(9), 'Compteur n°9');
  assert.equal(publicCounterLabel(65536), 'Compteur');
  const html = publicAttachmentDetails(info);
  assert.match(html, /&lt;span&gt;1&amp;2&lt;\/span&gt;/);
  assert.equal(html.match(/Matériel masqué/g).length, 2);
  assert.doesNotMatch(html, /PRIVATE|<span>|<img>|65536/);
  assert.match(publicAttachmentSummary(info), /Compteur Magie × 2/);
});

test('a badge updates without replacing the host or its controls and retires on the last counter', () => {
  const doc = { createElement: () => ({
    ownerDocument: doc, children: [], attributes: {}, textContent: '',
    setAttribute(key, value) { this.attributes[key] = value; },
    appendChild(node) { node.parent = this; this.children.push(node); },
    querySelector(selector) { return this.children.find(node => '.' + node.className === selector); },
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
  }) };
  const zone = doc.createElement(), control = doc.createElement();
  zone.appendChild(control);
  const sync = card => syncPublicCardBadges(zone, publicCardAttachments(card));
  sync(host());
  const row = zone.querySelector('.public-card-badges');
  assert.equal(row.attributes['aria-hidden'], 'true');
  assert.equal(row.querySelector('.public-xyz-badge').textContent, 'Xyz 2');
  assert.equal(row.querySelector('.public-counter-badge').textContent, '5');
  sync(host({ xyzMaterials: [], counters: {} }));
  assert.equal(row.querySelector('.public-xyz-badge').textContent, 'Xyz 0');
  assert.equal(row.querySelector('.public-counter-badge'), undefined);
  for (const location of ['spell_zone', 'pendulum_zone', 'field_zone']) {
    sync({ location, nativePosition: 5, counters: { 1: 3 } });
    assert.equal(row.querySelector('.public-xyz-badge'), undefined);
    assert.equal(row.querySelector('.public-counter-badge').textContent, '3');
  }
  sync({ location: 'field_zone', counters: { 1: 0 } });
  assert.deepEqual(zone.children, [control]);
  sync(host()); sync(host({ isSetFaceDown: true }));
  assert.deepEqual(zone.children, [control]);
});

async function duel(t) {
  const team = { startingLP: 8000, startingDrawCount: 0, drawCountPerTurn: 0 };
  const messages = [], observations = [];
  const game = new NativeDuelGame({
    onStateChange(state) { observations.push([state.playerMonsters[0], state.opponentMonsters[0]]); },
    onDecision(request) {
      if (request.nativeKind === 'SELECT_CHAIN') return game.pendingNativeDecision.forced ? 0 : null;
      if (request.multiple) return request.candidates.slice(0, request.minimum).map(card => card.uid);
      return request.choices[0].value;
    }
  }, { rulesMode: 'native', nativeResources: await resources, seed: [1n, 2n, 3n, 4n], aiDelay: 0,
    teams: [team, team], validateDeck: () => ({ valid: true, issues: [] }),
    runtimeOptions: { onMessages: batch => messages.push(...batch) } });
  assert.equal(await game.initDecks([{ id: 46986414 }], [{ id: 46986414 }]), true);
  const { OcgLocation: L, OcgPosition: P, OcgMessageType: M } = game.runtime.constants;
  t.after(() => {
    try {
      assert.equal(game.nativeError, null);
      assert.deepEqual(game.runtime.errors, []);
      assert.equal(game.runtime.options.flags, NATIVE_TCG_DUEL_FLAGS);
      assert.equal(messages.some(m => m.type === M.RETRY), false);
    } finally { game.dispose(); }
  });
  const add = (code, location, sequence = 0, controller = 0) => game.runtime.addCard({
    code, controller, location, sequence, position: location === L.EXTRA ? P.FACEDOWN_DEFENSE : P.FACEUP_ATTACK
  });
  return { game, L, add, observations, messages, M };
}

test('native Xyz Summon and cost refresh the inspector without a second hover', async t => {
  const { game, L, add } = await duel(t);
  add(97590747, L.MZONE);
  add(76812113, L.MZONE, 1);
  add(84013237, L.EXTRA);
  assert.equal(await game.start(), true);
  assert.equal(await game.summonExtraDeck(game.playerExtraDeck[0].uid), true);
  const before = game.getMonsterEntries('player')[0].card;
  const { display, inspect, sync } = inspector(game);
  await inspect(before);
  assert.match(display.innerHTML, /2 Matériels Xyz/);
  assert.match(display.innerHTML, /La Jinn/);
  assert.match(display.innerHTML, /Harpie Lady/);
  assert.equal(await game.changePhase('end'), true);
  assert.equal(await game.changePhase('battle'), true);
  const { zoneType, zoneIndex } = game.getMonsterEntries('player')[0];
  assert.equal(await game.executeAttack({ zoneType, zoneIndex }), true);
  sync(game);
  const after = findPublicBoardCard(game, before.uid);
  assert.equal(before.xyzMaterials.length, 2);
  assert.equal(after.xyzMaterials.length, 1);
  assert.match(display.innerHTML, /1 Matériel Xyz/);
  assert.ok(display.innerHTML.includes(escapeHtml(after.xyzMaterials[0].name)));
  assert.ok(!display.innerHTML.includes(escapeHtml(game.playerGraveyard[0].name)));
});

test('native Venom Swamp updates both sides from the projected monster counters', async t => {
  const { game, L, add, observations } = await duel(t);
  add(54306223, L.HAND);
  add(89631139, L.MZONE);
  add(46986414, L.MZONE, 0, 1);
  assert.equal(await game.start(), true);
  assert.equal(await game.activateFieldSpellFromHand(game.playerHand[0].uid), true);
  const { display, inspect } = inspector(game);
  await inspect(game.opponentMonsters[0]);
  assert.doesNotMatch(display.innerHTML, /Compteur Venin/);
  assert.equal(await game.changePhase('end'), true);
  // Both monsters receive a counter before the AI can attack on its turn.
  const pair = observations.find(cards => cards.every(card => card?.counters[0x1009] === 1));
  assert.ok(pair);
  for (const card of pair) {
    assert.equal(publicCardAttachments(card).total, 1);
    assert.equal(publicAttachmentSummary(publicCardAttachments(card)), 'Compteur Venin × 1');
  }
});

test('Citadel displays a Spell Counter from the real FACEUP flag and can spend it to avoid destruction', async t => {
  const { game, L, add, messages, M } = await duel(t);
  for (const code of [39910367, 46130346, 5318639]) add(code, L.HAND);
  assert.equal(await game.start(), true);
  const uid = code => game.playerHand.find(card => card.id === code).uid;
  assert.equal(await game.activateFieldSpellFromHand(uid(39910367)), true);
  assert.equal(game.playerFieldSpell.nativePosition, game.runtime.constants.OcgPosition.FACEUP);
  const { display, inspect, sync } = inspector(game);
  await inspect(game.playerFieldSpell);
  assert.doesNotMatch(display.innerHTML, /public-counter-list/);
  assert.equal(await game.playSpellTrap(uid(46130346), 1), true);
  assert.equal(game.playerFieldSpell.counters[1], 1);
  sync(game);
  assert.match(display.innerHTML, /Compteur Magie × 1/);
  const start = messages.length;
  assert.equal(await game.playSpellTrap(uid(5318639), 1), true);
  assert.equal(game.playerFieldSpell.id, 39910367);
  // The MST activation itself earns a new Spell Counter after replacement.
  assert.deepEqual(messages.slice(start).filter(event => [M.ADD_COUNTER, M.REMOVE_COUNTER].includes(event.type))
    .map(event => [event.type, event.counter_type]), [[M.REMOVE_COUNTER, 1], [M.ADD_COUNTER, 1]]);
  sync(game);
  assert.match(display.innerHTML, /Compteur Magie × 1/);
});

test('the inspector localizes an active Token, follows a changed name and clears it on concealment', async () => {
  const card = host({ id: 73915053, isToken: true, name: 'Sheep Token', currentNameCode: 73915052,
    atk: 0, def: 0, extra_type: '', rank: undefined, level: 1, xyzMaterials: [], counters: {} });
  const state = board({ playerMonsters: [card] });
  const { display, inspect, sync } = inspector(state);
  await inspect(card);
  assert.match(display.innerHTML, /class="inspector-title">Jeton Mouton</);
  assert.match(display.innerHTML, /Sheep Token · 73915053/);
  assert.equal(card.name, 'Sheep Token');
  Object.assign(card, { name: 'Other <Name>', currentNameCode: 123 });
  sync(state);
  assert.match(display.innerHTML, /class="inspector-title">Other &lt;Name&gt;</);
  assert.doesNotMatch(display.innerHTML, /Jeton Mouton|Sheep Token/);
  state.playerMonsters = [];
  state.opponentMonsters = [{ ...card, controllerId: 'opponent', isSetFaceDown: true }];
  sync(state);
  assert.doesNotMatch(display.innerHTML, /73915053|Other|Mouton|Sheep/);
});
