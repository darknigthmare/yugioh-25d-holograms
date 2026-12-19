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
  addEventListener(name, fn) {
    const existing = this.handlers[name];
    this.handlers[name] = existing ? (...args) => { existing(...args); fn(...args); } : fn;
  }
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
  let mask;
  const ctx = { drawImage() {}, getImageData() { return { data: pixels.slice() }; }, putImageData(p) { mask = p.data; } };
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
    assert.deepEqual([mask[3], mask[7], mask[11]], expected);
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

test('the parallel finish represents Ultra Parallel with a gold name and full foil field', () => {
  const card = print('parallel');
  assert.equal(FINISHES.parallel.label, 'Ultra Parallèle Rare');
  assert.equal(FINISHES.parallel.level, FINISHES.ultra.level);
  assert.equal(card.dataset.ink, 'gold');
  assert.equal(card.dataset.coverage, 'face');
  assert.equal(card.dataset.pattern, 'parallel');
});

test('all illustrated Link cards keep only the actual directions illuminated', () => {
  for (const [id, directions] of [[77637979, ['bottom-left', 'bottom-right']], [98978921, ['bottom']]]) {
    const face = print('premiumGold', getSealedCard(id));
    const frame = face.find('foil-arrows');
    assert.equal(frame.children.length, 8);
    assert.equal(new Set(frame.children.map(c => c.dataset.direction)).size, 8);
    assert.deepEqual(frame.children.filter(c => c.dataset.active).map(c => c.dataset.direction), directions);
    assert.equal(face.find('foil-stars'), undefined);
    assert.equal(face.dataset.link, 'true');
  }
  assert.equal(print('ultra', monster).find('foil-arrows'), undefined);
  const extra = { ...monster, type: 'Link Monster', linkArrows: ['left', 'left', '<svg>'] };
  const frame = print('secret', extra).find('foil-arrows');
  assert.equal(frame.children.filter(c => c.dataset.active).length, 1);
});

test('both Pendulum gems, spell subtype medallions and gold plate borders are separate layers', () => {
  for (const id of [94415058, 20409757]) {
    const pendulum = print('premiumGold', getSealedCard(id));
    assert.deepEqual(pendulum.find('foil-scales').children.map(c => c.dataset.side), ['left', 'right']);
    assert.ok(pendulum.find('foil-mat'));
    assert.ok(pendulum.find('foil-heading'));
    assert.ok(pendulum.find('foil-rules'));
  }
  assert.ok(print('ultra', getSealedCard(22702055)).find('foil-subtype'));
  assert.equal(print('ultra', getSealedCard(83764718)).find('foil-subtype'), undefined);
  assert.equal(print('rare', getSealedCard(20409757)).find('foil-scales'), undefined);
  assert.equal(print('secret', getSealedCard(84013237)).dataset.xyz, 'true');
});

test('title and relief masks are generated from local ink once across different finishes and exclude body text', () => {
  const recorded = [];
  const mock = {
    createElement(tag) {
      if (tag !== 'canvas') return new Element(tag, this);
      return {
        getContext: () => ({
          drawImage() {},
          getImageData(_, __, w, h) {
            const data = new Uint8ClampedArray(w*h*4);
            for (let y = 0; y < h; y++) {
              for (let x = Math.floor(w/2); x < w; x++) data.fill(255, (y*w+x)*4, (y*w+x+1)*4);
            }
            return { data, w, h };
          },
          putImageData(pixels) { recorded.push(pixels); }
        }),
        toDataURL: () => 'data:image/png;base64,AAAA' + recorded.length
      };
    }
  };
  for (const key of ['ghost', 'premiumGold', 'ultimate', 'collector']) {
    const card = createFoilCard(monster, key, mock);
    const img = card.find('foil-scan');
    img.naturalWidth = 813;
    img.naturalHeight = 1185;
    img.handlers.load();
    const relief = card.find('foil-relief');
    assert.equal(relief.style['--foil-edges'], 'url(data:image/png;base64,AAAA2)');
    assert.equal(card.find('foil-title').style.maskImage, 'url(data:image/png;base64,AAAA1)');
    assert.equal(Boolean(relief.style.backgroundImage), key === 'ghost');
  }
  assert.equal(recorded.length, 2);
  const { data, w, h } = recorded[1];
  assert.ok(w <= 366);
  const alpha = (x, y) => data[4*(Math.floor(y*h)*w + Math.floor(x*w)) + 3];
  assert.equal(alpha(.5, .4), 255);
  assert.equal(alpha(.2, .4), 0);
  assert.equal(alpha(.5, .05), 0);
  assert.equal(alpha(.5, .82), 0);
});

test('blocked canvas access preserves a visible print without a rectangle over the name or illustration', () => {
  const mock = {
    createElement(tag) {
      return tag !== 'canvas' ? new Element(tag, this) : {
        getContext: () => ({ drawImage() { throw new DOMException('Canvas unavailable', 'SecurityError'); } })
      };
    }
  };
  const face = createFoilCard(monster, 'premiumGold', mock);
  face.find('foil-scan').handlers.load();
  assert.equal(face.find('foil-title').hidden, true);
  assert.equal(face.find('foil-relief').style['--foil-edges'], undefined);
  assert.ok(face.find('foil-scan').src.endsWith('/70095154.jpg'));
  assert.ok(face.find('foil-film'));
});

test('horizontal and vertical movement both change diffraction without leaving the applied angle behind', () => {
  const face = print('starlight');
  const angles = new Set(), phases = new Set();
  for (const [clientX, clientY] of [[10,15], [110,15], [10,161], [110,161]]) {
    face.handlers.pointermove({ isPrimary: true, clientX, clientY });
    angles.add(face.style['--foil-angle']);
    phases.add(face.style['--foil-phase']);
  }
  assert.equal(angles.size, 4);
  assert.equal(phases.size, 4);
  face.handlers.pointerleave();
  assert.equal(face.style['--foil-angle'], undefined);
  assert.equal(face.style['--foil-phase'], undefined);
});
