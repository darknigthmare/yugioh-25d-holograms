import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/sealed/Products.js';
import { createPackaging, PACKAGING_OPEN_MS } from '../src/sealed/Packaging.js';

class Element {
  className = '';
  dataset = {};
  textContent = '';
  children = [];
  events = new Map();
  style = new Map();
  classList = {
    add: name => { this.className += ' ' + name; },
    contains: name => this.className.split(' ').includes(name)
  };
  constructor() {
    this.style.setProperty = this.style.set;
    this.style.removeProperty = this.style.delete;
  }
  set innerHTML(_) { assert.fail('An edition label must never be parsed as HTML'); }
  setAttribute(key, value) { this[key] = value; }
  append(...nodes) { this.children.push(...nodes); }
  addEventListener(type, callback) { this.events.set(type, callback); }
  getBoundingClientRect() { return { left: 10, top: 20, width: 300, height: 400 }; }
  layers(name) {
    const nested = this.children.flatMap(child => child.layers(name));
    return this.classList.contains('pkg-' + name) ? [this, ...nested] : nested;
  }
}

const product = id => PRODUCTS.find(p => p.id === id);
const paint = (id, options) => createPackaging(product(id), options);

test.beforeEach(t => {
  const {document, matchMedia} = globalThis;
  globalThis.document = { createElement: () => new Element() };
  globalThis.matchMedia = () => ({ matches: false });
  t.after(() => {
    if (document === undefined) delete globalThis.document;
    else globalThis.document = document;
    if (matchMedia === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = matchMedia;
  });
});

test('all editions print their art, code, card count and title on the right package', () => {
  const shapes = new Set(), stocks = new Set();
  for (const product of PRODUCTS) {
    const pack = createPackaging(product);
    shapes.add(pack.dataset.shape);
    if (product.kind === 'booster') stocks.add(pack.dataset.stock);
    assert.equal(pack.dataset.shape, product.kind);
    assert.equal(pack.style.get('--pkg-art'), 'url("/sealed/' + product.theme + '.webp")');
    assert.equal(pack.style.get('--pkg-duration'), PACKAGING_OPEN_MS + 'ms');
    assert.equal(pack.layers('type')[0].textContent, product.format);
    assert.equal(pack.layers('title')[0].textContent, product.name);
    assert.equal(pack.layers('code')[0].textContent, product.code);
    assert.equal(pack.layers('count')[0].textContent, product.count + (product.count > 1 ? ' cartes' : ' carte'));
    assert.equal(pack.layers('cards').length, 1);
    assert.equal(pack['aria-hidden'], 'true');
  }
  assert.equal(shapes.size, 8);
  assert.equal(stocks.size, 7);
});

test('folds, blister counts, display quantities, calendar doors and printing seals fit the contents', () => {
  for (const p of PRODUCTS) {
    const face = createPackaging(p);
    const isCarton = !['booster','blister'].includes(p.kind);
    assert.equal(face.layers('lid').length, Number(isCarton));
    assert.equal(face.layers('spine').length, Number(isCarton));
    assert.equal(face.layers('window').length, Number(p.kind === 'deck'));
    assert.equal(face.layers('tear').length, Number(p.kind === 'booster'));
    if (p.kind === 'blister') assert.equal(face.layers('insert').length, p.packs);
    if (p.kind === 'display') assert.equal(face.layers('quantity')[0].textContent, '×' + p.packs);
    if (p.kind === 'calendar') {
      assert.deepEqual(face.layers('door').map(d => Number(d.textContent)), Array.from({length: 24}, (_, i) => i + 1));
    }
  }
  assert.equal(paint('gold-series').dataset.volume, 'large');
  assert.equal(paint('promo').dataset.volume, 'mini');
  assert.equal(paint('anniversary').layers('stamp')[0].textContent, '25');
});

test('transparent Deck windows use only a bundled, guaranteed cover print', () => {
  for (const p of PRODUCTS.filter(p => p.kind === 'deck')) {
    const preview = createPackaging(p).layers('window')[0];
    assert.equal(preview.style.get('--pkg-cover'), 'url("/cards/small/' + p.coverCard + '.jpg")');
  }
  const fake = {...product('starter'), coverCard: '1);url(https://example.org/impossible)'};
  assert.equal(createPackaging(fake).layers('window')[0].style.has('--pkg-cover'), false);
});

test('thumbnails have neither input listeners nor animation-only parts', () => {
  for (const product of PRODUCTS) {
    const preview = createPackaging(product, { small: true });
    assert.equal(preview.classList.contains('pkg-small'), true);
    assert.equal(preview.events.size, 0);
    for (const layer of ['cards','sheen','tear','door','title']) assert.equal(preview.layers(layer).length, 0);
  }
});

test('untrusted labels cannot inject HTML or URL values into the artwork', () => {
  const unsafe = '"><script src="/evil.js"></script>';
  const pack = createPackaging({...product('classic'), kind: unsafe, name: unsafe, code: unsafe, theme: unsafe});
  assert.equal(pack.dataset.shape, 'booster');
  assert.equal(pack.layers('title')[0].textContent, unsafe);
  assert.equal(pack.layers('code')[0].textContent, unsafe);
  assert.equal(pack.style.get('--pkg-art'), 'url("/sealed/0.webp")');
});

test('tilt stays bounded, releases off the surface, and stops during opening or reduced motion', () => {
  const pack = paint('starter');
  const move = () => pack.events.get('pointermove')({clientX: 560, clientY: -10});
  move();
  assert.equal(pack.style.get('--pkg-x'), '5.5deg');
  assert.equal(pack.style.get('--pkg-y'), '11.5deg');
  assert.equal(pack.style.get('--pkg-light'), '125%');
  pack.events.get('pointerleave')();
  assert.equal(pack.style.has('--pkg-y'), false);
  globalThis.matchMedia = () => ({matches: true});
  move();
  assert.equal(pack.style.has('--pkg-x'), false);
  globalThis.matchMedia = () => ({matches: false});
  pack.classList.add('is-opening');
  move();
  assert.equal(pack.style.has('--pkg-light'), false);
});
