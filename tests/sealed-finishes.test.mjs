import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { FINISHES, createFoilCard } from '../src/sealed/Finishes.js';
import { SEALED_CARD_IDS, getSealedCard } from '../src/sealed/Products.js';

class Element {
  children = [];
  dataset = {};
  handlers = {};
  style = {
    setProperty(name, value) { this[name] = value; },
    removeProperty(name) { delete this[name]; }
  };
  constructor(tag, doc) { this.tag = tag; this.ownerDocument = doc; }
  setAttribute(name, value) { this[name] = value; }
  appendChild(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  addEventListener(name, fn) { this.handlers[name] = fn; }
  getBoundingClientRect() { return { left: 10, top: 15, width: 100, height: 146 }; }
  set innerHTML(_) { assert.fail('A card name is text, never HTML'); }
  find(cls) {
    if (this.className === cls) return this;
    for (const child of this.children) {
      const match = child.find(cls);
      if (match) return match;
    }
  }
}

const doc = { createElement(tag) { return new Element(tag, this); } };
const monster = { id: 70095154, name: 'Cyber Dragon', card_type: 'monster', type: 'Effect Monster', level: 5 };
const print = (rarity, card = monster) => createFoilCard(card, rarity, doc);

test('the 20 finish definitions are immutable and differ in the actual printed layers', () => {
  const layers = new Set();
  assert.equal(Object.keys(FINISHES).length, 20);
  assert.ok(Object.isFrozen(FINISHES));
  for (const [key, finish] of Object.entries(FINISHES)) {
    assert.ok(Object.isFrozen(finish));
    assert.ok(finish.label && finish.description && Number.isInteger(finish.level) && finish.level >= 0 && finish.level <= 5);
    const face = print(key);
    assert.equal(face.role, 'img');
    assert.equal(face['aria-label'], monster.name + ' · ' + finish.label);
    assert.equal(face.dataset.passcode, String(monster.id));
    assert.equal(face.dataset.rarity, key);
    assert.equal(Boolean(face.find('foil-film')), !['common', 'rare'].includes(key));
    assert.equal(Boolean(face.find('foil-title')), Boolean(finish.nameInk));
    assert.equal(Boolean(face.find('foil-border')), Boolean(finish.trim));
    assert.equal(Boolean(face.find('foil-relief')), ['ghost','collector','ultimate','premiumGold'].includes(key));
    assert.equal(Boolean(face.find('foil-anniversary')), key === 'quarter');
    const { coverage, ink, pattern, trim } = face.dataset;
    layers.add(JSON.stringify({ coverage, ink, pattern, trim }));
  }
  assert.equal(layers.size, 20);
});

test('all sealed print references resolve to local images, independent of user-supplied URLs', () => {
  for (const id of SEALED_CARD_IDS) {
    const card = getSealedCard(id);
    const face = print('secret', { ...card, image_url: 'https://invalid.invalid/any' });
    const { src } = face.find('foil-scan');
    assert.ok(src.startsWith('/') && src.endsWith('/' + id + '.jpg'));
    assert.ok(existsSync(new URL('../public' + src, import.meta.url)), src);
    assert.equal(face.dataset.passcode, String(id));
  }
  assert.equal(print('ultra').find('foil-scan').src, '/cards/reference/70095154.jpg');
  assert.equal(print('gold', { ...monster, id: '0089631139' }).find('foil-scan').src, '/cards/small/89631139.jpg');
});

test('secret and prismatic foil stay inside the artwork while Starlight covers the whole surface', () => {
  assert.equal(print('rare').dataset.ink, 'silver');
  assert.equal(print('super').dataset.ink, undefined);
  assert.equal(print('ultra').dataset.ink, 'gold');
  assert.equal(print('secret').dataset.pattern, 'diagonal');
  assert.equal(print('secret').dataset.coverage, 'art');
  assert.equal(print('prismatic').dataset.pattern, 'grid');
  assert.equal(print('prismatic').dataset.coverage, 'art');
  assert.equal(print('starlight').dataset.pattern, 'grid');
  assert.equal(print('starlight').dataset.coverage, 'face');
  assert.ok(print('gold').find('foil-rules'));
  assert.ok(print('premiumGold').find('foil-heading'));
  assert.equal(print('quarter').find('foil-anniversary').textContent, '25');
});

test('level, rank, pendulum, link and spell masks follow their separate print layouts', () => {
  assert.equal(print('super').find('foil-stars').style['--stars'], '5');
  assert.equal(print('secret', getSealedCard(23995346)).find('foil-stars').dataset.centered, 'true');
  const ranks = print('ghost', getSealedCard(84013237)).find('foil-stars');
  assert.equal(ranks.dataset.rank, 'true');
  assert.equal(ranks.style['--stars'], '4');
  assert.equal(print('ultra', getSealedCard(94415058)).dataset.pendulum, 'true');
  assert.equal(print('gold', getSealedCard(77637979)).find('foil-stars'), undefined);
  assert.equal(print('gold', getSealedCard(83764718)).find('foil-stars'), undefined);
  assert.equal(print('ultra', getSealedCard(95658967)).dataset.photo, 'true');
});

test('the name mask selects light and dark letter shapes without modifying the scan', () => {
  const pixels = new Uint8ClampedArray([240, 250, 255, 255, 0, 0, 0, 255, 255, 0, 255, 255]);
  const ctx = { drawImage() {}, getImageData() { return { data: pixels }; }, putImageData() {} };
  const mock = { createElement(tag) {
    if (tag === 'canvas') return { getContext: () => ctx, toDataURL: () => 'data:image/png;base64,AAAA' };
    return new Element(tag, this);
  } };
  for (const [card, expected] of [[monster, [0, 255, 0]], [getSealedCard(83764718), [255, 0, 0]]]) {
    const face = createFoilCard(card, 'ultra', mock);
    const scan = face.find('foil-scan');
    const title = face.find('foil-title');
    const src = scan.src;
    assert.ok(title.hidden);
    scan.handlers.load();
    assert.equal(title.hidden, false);
    assert.equal(scan.src, src);
    assert.deepEqual([pixels[3], pixels[7], pixels[11]], expected);
  }
});

test('missing or failed images are replaced with a local text print and no broken ink mask', () => {
  const hostile = { ...monster, name: '<script>bad()</script>', id: '../../not-a-path', image_url: 'data:text/html,hi' };
  const face = print('__proto__', hostile);
  assert.equal(face.dataset.rarity, 'common');
  assert.equal(face.find('card-print-title').textContent, hostile.name);
  assert.equal(face.find('foil-scan'), undefined);
  const broken = print('secret');
  broken.find('foil-scan').handlers.error();
  assert.equal(broken.find('foil-stamp'), undefined);
  assert.equal(broken.find('foil-scan'), undefined);
  assert.ok(broken.find('foil-film'));
  assert.equal(broken.find('card-print-title').textContent, monster.name);
});

test('the collection renderer never reads hidden or live-duel identities', () => {
  const unreadable = { get name() { assert.fail('name read'); }, get id() { assert.fail('id read'); } };
  for (const flags of [{ hidden: true }, { private: true }, { isHidden: true }, { isSetFaceDown: true }, { location: 'deck' }, { location: 'hand' }]) {
    const face = print('starlight', Object.assign(Object.create(unreadable), flags));
    assert.deepEqual(face.dataset, { concealed: 'true' });
    assert.equal(face.children.length, 0);
  }
});

test('pointer movement stays local to each card, respects secondary touches, clamps and resets', () => {
  const face = print('ghost');
  const other = print('ultra');
  const { pointermove, pointerup, pointerleave, pointercancel } = face.handlers;
  pointermove({ isPrimary: false, clientX: 10, clientY: 20 });
  assert.equal(face.dataset.lit, undefined);
  pointermove({ isPrimary: true, clientX: 60, clientY: 88 });
  assert.equal(face.style['--foil-x'], '50.0%');
  assert.equal(face.style['--foil-y'], '50.0%');
  assert.equal(face.dataset.lit, 'true');
  assert.equal(other.dataset.lit, undefined);
  pointerup({ pointerType: 'mouse' });
  assert.equal(face.dataset.lit, 'true');
  for (const reset of [pointerup, pointerleave, pointercancel]) {
    pointermove({ isPrimary: true, clientX: 150, clientY: -400 });
    assert.equal(face.style['--foil-x'], '100.0%');
    assert.equal(face.style['--foil-y'], '0.0%');
    reset({ pointerType: 'touch' });
    assert.equal(face.style['--foil-x'], undefined);
    assert.equal(face.dataset.lit, undefined);
  }
  assert.deepEqual(print('common').handlers, {});
});
