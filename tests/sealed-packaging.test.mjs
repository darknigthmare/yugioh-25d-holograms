import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { cardIdentity } from '../src/ui/CardIdentity.js';
import { bindScanToggle } from '../src/sealed/CollectionPreview.js';
import { PRODUCTS, packagePrint, productGuide, getSealedCard } from '../src/sealed/Products.js';
import { createPackaging, PACKAGING_OPEN_MS, setPackagingLogo } from '../src/sealed/Packaging.js';

class Element {
  className = '';
  dataset = {};
  textContent = '';
  children = [];
  events = new Map();
  style = new Map();
  classList = {
    add: name => { this.className += ' ' + name; },
    contains: name => this.className.split(' ').includes(name),
    toggle: (name,on) => { this.className = on ? name : ''; }
  };
  constructor() {
    this.style.setProperty = this.style.set;
    this.style.getPropertyValue = this.style.get;
    this.style.removeProperty = this.style.delete;
  }
  set innerHTML(_) { assert.fail('An edition label must never be parsed as HTML'); }
  setAttribute(key, value) { this[key] = value; }
  getAttribute(key) { return this[key]; }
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
  globalThis.document = { documentElement: new Element(), createElement: () => new Element() };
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
    assert.equal(pack.style.get('--pkg-art'), 'url("/cards/cropped/' + product.artworkId + '.jpg")');
    assert.equal(pack.style.get('--pkg-duration'), PACKAGING_OPEN_MS + 'ms');
    assert.equal(pack.layers('type')[0].textContent, product.format);
    assert.equal(pack.layers('title')[0].textContent, product.name);
    assert.equal(pack.layers('code')[0].textContent, cardIdentity(product.artworkId).passcode);
    assert.equal(pack.layers('count')[0].textContent, product.count + (product.count > 1 ? ' cartes' : ' carte'));
    assert.equal(pack.layers('cards').length, 1);
    assert.equal(pack.role, 'img');
    assert.equal(pack['aria-label'], 'Yu-Gi-Oh! · ' + product.format + ' · ' + product.name + ' · Simulation');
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
    assert.equal(preview['aria-hidden'], 'true');
    for (const layer of ['cards','sheen','tear','door','title']) assert.equal(preview.layers(layer).length, 0);
  }
});

test('untrusted labels cannot inject HTML or URL values into the artwork', () => {
  const unsafe = '"><script src="/evil.js"></script>';
  const pack = createPackaging({...product('classic'), kind: unsafe, name: unsafe, code: unsafe, theme: unsafe, artworkId:unsafe});
  assert.equal(pack.dataset.shape, 'booster');
  assert.equal(pack.layers('title')[0].textContent, unsafe);
  assert.equal(pack.layers('code')[0].textContent, '');
  assert.equal(pack.style.get('--pkg-art'), 'none');
  assert.equal(pack.dataset.artworkId, undefined);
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

test('each printed face identifies the simulation and carries the same text fallback as its inserts', () => {
  for (const p of PRODUCTS) {
    const full = createPackaging(p);
    assert.equal(full.layers('edition')[0].textContent, 'Simulation');
    for (const face of [full, createPackaging(p, { small: true })]) {
      const labels = face.layers('label');
      assert.equal(labels.length, 1 + face.layers('insert').length);
      for (const label of labels) assert.equal(label.textContent, 'Yu-Gi-Oh!');
      assert.equal(face.layers('barcode').length, 0);
    }
  }
});

test('the document uses one local logo for all packages and can return to the provided French artwork', () => {
  const {documentElement: page} = document;
  for (const format of ['png', 'jpeg', 'webp']) {
    // The loader verifies the decoded bitmap before calling this CSS setter.
    const data = 'data:image/' + format + ';base64,YWJjZA==';
    assert.equal(setPackagingLogo(data), true);
    assert.equal(page.style.get('--pkg-logo'), 'url("' + data + '")');
    assert.equal(page.dataset.pkgLogo, 'custom');
    for (const mark of paint('triple').layers('mark')) {
      assert.equal(mark.style.backgroundImage, undefined);
      assert.equal(mark.style.has('--pkg-logo'), false);
    }
  }
  assert.equal(setPackagingLogo(null), true);
  assert.equal(page.style.has('--pkg-logo'), false);
  assert.equal(page.dataset.pkgLogo, undefined);
});

test('unsafe logo sources never replace an accepted mark or inject CSS', () => {
  const page = document.documentElement;
  const data = 'data:image/png;base64,AAAA';
  assert.equal(setPackagingLogo(data), true);
  for (const bad of ['', 'data:image/png;base64,', 'data:image/svg+xml;base64,AAAA', 'data:text/html;base64,AAAA',
    'file:///local.png', 'https://external.invalid/image.png', 'blob:1234', 'data:image/png;base64,AAAA");color:#000',
    'data:image/png;base64,abc(123)', {toString: () => data}, false, undefined]) {
    assert.equal(setPackagingLogo(bad), false);
    assert.equal(page.style.get('--pkg-logo'), 'url("' + data + '")');
    assert.equal(page.dataset.pkgLogo, 'custom');
  }
});

test('a declined CSS value keeps the default artwork visible', () => {
  const page = document.documentElement;
  page.style.setProperty = () => {};
  assert.equal(setPackagingLogo('data:image/png;base64,AAAA'), false);
  assert.equal(page.dataset.pkgLogo, undefined);
});

test('both modes use actual card titles and bundled artwork from each product or inner lot', () => {
  for (const mode of ['standard','classic']) {
    let count = 0;
    const ids = new Set();
    for (const product of PRODUCTS) {
      const guide = productGuide(product,mode);
      for (let index = 0; index < guide.length; index++) {
        const print = packagePrint(product,mode,index);
        const id = print.artworkId;
        const possible = (index ? [guide[index]] : guide).flatMap(lot => lot.slots.flatMap(slot => slot.flatMap(row => row.ids)));
        assert.ok(possible.includes(id),[mode,product.id,index,id].join('/'));
        assert.equal(print.name,cardIdentity(id).fr || getSealedCard(id).name);
        const path = '/cards/cropped/' + id + '.jpg';
        assert.ok(existsSync(new URL('../public'+path,import.meta.url)));
        for (const small of [true,false]) {
          const pack = createPackaging(print,{small});
          assert.equal(pack.style.get('--pkg-art'),'url("' + path + '")');
          assert.equal(pack.dataset.artworkId,String(id));
          if (!small) assert.equal(pack.layers('code')[0].textContent,cardIdentity(id).passcode);
        }
        if (!index) ids.add(id);
        count++;
      }
    }
    assert.equal(ids.size,50);
    assert.equal(count,163);
  }
  assert.notEqual(packagePrint('promo').artworkId,packagePrint('promo','classic').artworkId);
  assert.throws(() => packagePrint('classic','unknown'), RangeError);
  assert.throws(() => packagePrint('classic','standard',1), RangeError);
  assert.throws(() => packagePrint('unknown'), RangeError);
  const tampered = {...product('starter'),artworkId:1234,name:'Fake card',coverCard:1234};
  assert.deepEqual(packagePrint(tampered),packagePrint('starter'));
});

test('comparing a local scan changes only the presentation and restores the foil on image failure', () => {
  const button = new Element(),sample = new Element(),foil = new Element(),scan = new Element();
  button.remove = () => {button.removed=true;};
  foil.setAttribute('aria-label','Raigeki · Ultra Rare');
  foil.dataset.rarity = 'ultra';
  sample.querySelector = selector => selector === '.foil-card' && foil;
  foil.querySelector = () => null;
  assert.equal(bindScanToggle(button,sample,'Raigeki'),false);
  foil.querySelector = selector => selector === '.foil-scan' && scan;
  assert.ok(bindScanToggle(button,sample,'Raigeki'));
  assert.equal(button['aria-pressed'],'false');
  button.events.get('click')();
  assert.ok(sample.classList.contains('se-scan-only'));
  assert.equal(button['aria-pressed'],'true');
  assert.match(foil['aria-label'],/Scan sans effet ajouté/);
  button.events.get('click')();
  assert.equal(foil['aria-label'],'Raigeki · Ultra Rare');
  assert.ok(!sample.classList.contains('se-scan-only'));
  button.events.get('click')();
  scan.events.get('error')();
  assert.equal(button.removed,true);
  assert.equal(foil.dataset.rarity,'ultra');
  assert.equal(foil['aria-label'],'Raigeki · Ultra Rare');
  assert.ok(!sample.classList.contains('se-scan-only'));
});
