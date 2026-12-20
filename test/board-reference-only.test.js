import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { createCardDOM, createMonsterHologramDOM } from '../src/board.js';
import { createPublicFieldHolograms } from '../src/ui/PublicDuelVisuals.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import identities from '../src/ui/CardIdentity.json' with { type: 'json' };
import crops from '../src/ui/BundledArtwork.json' with { type: 'json' };

class Node {
  style = {};
  dataset = {};
  children = [];
  listeners = {};
  constructor(tagName) { this.tagName = tagName; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  appendChild(child) { this.children.push(child); }
  append(...children) { this.children.push(...children); }
  remove() { this.removed = true; }
  querySelector(selector) {
    if (selector === '.holo-sprite-container' && this.innerHTML.includes('holo-sprite-container')) {
      this.sprite ??= new Node('div');
      return this.sprite;
    }
    return null;
  }
}

function setup(t) {
  const priorDocument = globalThis.document;
  const priorStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (priorDocument) globalThis.document = priorDocument;
    else delete globalThis.document;
    if (priorStorage) Object.defineProperty(globalThis, 'localStorage', priorStorage);
    else delete globalThis.localStorage;
  });
  globalThis.document = { createElement: tag => new Node(tag) };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => '/custom-card-back.png' }
  });
}

function artwork(node) {
  if (node.src) return [node.src];
  const bg = node.style.backgroundImage;
  return [...(bg ? [bg.slice(5, -2)] : []), ...node.children.flatMap(artwork)];
}

function checkPath(path, id) {
  assert.ok(path.startsWith('/'), path);
  assert.match(path, /\.jpg$/);
  assert.ok(path.endsWith('/' + id + '.jpg'), path);
  assert.ok(existsSync(new URL('../public' + path, import.meta.url)), path);
}

test('board uses exact local references for 14,356 entries and never substitutes another monster', async t => {
  setup(t);
  const { resources } = await loadNativeAuditInputs();
  const totals = { fronts: 0, crops: 0, records: 0, monstersWithImage: 0, monstersWithStatsOnly: 0 };
  for (const id of Object.keys(identities)) {
    const card = createNativeCardTemplate(resources, id);
    const face = createCardDOM(card);
    const paths = artwork(face);
    assert.ok(paths.length <= 1, id);
    if (paths.length) {
      checkPath(paths[0], id);
      if (crops[id]) {
        assert.equal(paths[0], crops[id]);
        totals.crops++;
      } else totals.fronts++;
    } else totals.records++;
    if (card.card_type !== 'monster') continue;
    const upright = createMonsterHologramDOM(card);
    const images = artwork(upright.sprite);
    assert.doesNotMatch(upright.innerHTML, /<img|url\(/);
    assert.equal(images.length, paths.length, id);
    if (images.length) {
      checkPath(images[0], id);
      assert.equal(upright.dataset.visual, 'reference');
      totals.monstersWithImage++;
    } else {
      assert.equal(upright.dataset.visual, 'stats');
      assert.match(upright.innerHTML, /holo-stat-atkdef/);
      totals.monstersWithStatsOnly++;
    }
  }
  assert.deepEqual(totals, {
    fronts: 406, crops: 92, records: 13858, monstersWithImage: 105, monstersWithStatsOnly: 9270
  });
});

test('each of the 240 duel Tokens projects its own reference or only its stats', t => {
  setup(t);
  let illustrated = 0;
  let records = 0;
  for (const token of TOKEN_MONSTER_PROFILES) {
    const card = { id: token.cardId, name: token.name, isToken: true, card_type: 'monster',
      get image_url_cropped() { assert.fail('caller art read'); } };
    const upright = createMonsterHologramDOM(card, true);
    const images = artwork(upright.sprite);
    if (['token', 'printed-token'].includes(token.referenceKind)) {
      assert.deepEqual(images, [token.referenceArtPath]);
      assert.ok(existsSync(new URL('../public' + images[0], import.meta.url)));
      illustrated++;
    } else {
      assert.deepEqual(images, []);
      assert.equal(upright.dataset.visual, 'stats');
      records++;
    }
  }
  assert.deepEqual([illustrated, records], [143, 97]);
});

test('a failed image or a forged URL leaves a playable label without a substitute', t => {
  setup(t);
  const card = { id: '89631139', name: 'Dragon Blanc aux Yeux Bleus', card_type: 'monster',
    get image_url() { assert.fail('caller front read'); },
    get image_url_cropped() { assert.fail('caller artwork read'); } };
  const face = createCardDOM(card);
  assert.deepEqual(artwork(face), ['/cards/small/89631139.jpg']);
  const upright = createMonsterHologramDOM(card);
  const image = upright.sprite.children[0];
  image.listeners.error();
  assert.equal(image.removed, true);
  assert.equal(upright.dataset.visual, 'stats');
  assert.match(upright.innerHTML, /Dragon Blanc aux Yeux Bleus/);
  assert.match(upright.innerHTML, /holo-stat-atkdef/);
});

test('concealed battle positions never request a face, an identity, stats or a reference', t => {
  setup(t);
  for (const field of ['isSetFaceDown', 'faceDown', 'private', 'isHidden', 'hidden']) {
    const card = { [field]: true, position: 'defense' };
    for (const key of ['id', 'uid', 'name', 'attribute', 'type', 'image_url', 'image_url_cropped',
      'getAtk', 'getDef', 'atk', 'def', 'isToken']) {
      Object.defineProperty(card, key, { get() { assert.fail('hidden value read ' + key); } });
    }
    const face = createCardDOM(card, true);
    assert.deepEqual(artwork(face), []);
    const upright = createMonsterHologramDOM(card, true);
    assert.equal(upright.dataset.concealed, 'true');
    assert.equal(upright.dataset.visual, undefined);
    assert.equal(upright.sprite, undefined);
    assert.deepEqual(createPublicFieldHolograms({ opponentMonsters: [card] }), []);
  }
});
