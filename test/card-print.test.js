import assert from 'node:assert/strict';
import test from 'node:test';
import { createCardPrint } from '../src/ui/CardPrint.js';
import { createCardDOM } from '../src/board.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

class Element {
  children = [];
  dataset = {};
  style = {};
  setAttribute(name, value) { this[name] = value; }
  appendChild(child) { this.children.push(child); }
  append(...children) { this.children.push(...children); }
  addEventListener() {}
  set innerHTML(value) { assert.fail('Untrusted printed text must not be parsed as HTML'); }
}

const doc = { createElement: () => new Element() };
const placeholder = '/cards/native-unknown.png';
const print = card => createCardPrint(card, placeholder, doc);
const monster = { name: 'A & B <example>', card_type: 'monster', atk: 0, def: 1200, level: 5 };

test('public Token fronts pair each exact code with its direct art or its original 3D portrait', () => {
  const cells = new Set();
  const sheets = new Set();
  let direct = 0;
  for (const row of TOKEN_MONSTER_PROFILES) {
    const token = { ...monster, isToken: true, id: row.cardId, name: row.name };
    const cell = tokenFace(token.id);
    const face = print(token);
    const image = face.children[1].children[0];
    assert.equal(face.dataset.family, 'token');
    assert.equal(image.style.backgroundImage, 'url("' + cell.path + '")');
    if (['token', 'printed-token'].includes(row.referenceKind)) {
      assert.equal(image.dataset.tokenFace, 'illustration');
      assert.equal(cell.path, row.referenceArtPath);
      direct++;
    } else {
      assert.equal(image.dataset.tokenFace, 'portrait');
      assert.match(cell.path, /^\/tokens\/portraits\/[a-f0-9]{16}\.webp$/);
      assert.notEqual(cell.path, row.referenceArtPath);
      assert.ok(cell.index >= 0 && cell.index < 64);
      sheets.add(cell.path);
      cells.add(cell.path + '#' + cell.index);
    }
    assert.equal(print({ ...token, hidden: true }), null);
    assert.equal(print({ ...token, controllerId: 'opponent', location: 'hand' }), null);
    assert.equal(print({ ...token, isToken: false }).children[1].dataset.portrait, undefined);
  }
  assert.deepEqual([direct, cells.size, sheets.size], [143, 97, 2]);
  for (const path of sheets) {
    const data = readFileSync(new URL('../public' + path, import.meta.url));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP');
    assert.ok(path.endsWith(createHash('sha256').update(data).digest('hex').slice(0, 16) + '.webp'));
  }
  for (const id of [null, 0, '69811711.0', '6e3', ['69811711'], { id: '69811711' }, '../69811711']) {
    assert.equal(tokenFace(id), undefined);
  }
});

test('family and printed values distinguish levels, ranks and Link ratings', () => {
  for (const [type, family, value] of [
    ['Fusion Effect Monster', 'fusion', 'Niv. 5'],
    ['Synchro Tuner Monster', 'synchro', 'Niv. 5'],
    ['Xyz Pendulum Effect Monster', 'xyz', 'Rang 4'],
    ['Link Effect Monster', 'link', '2'],
    ['Ritual Monster', 'ritual', 'Niv. 5'],
    ['Pendulum Effect Monster', 'pendulum', 'Niv. 5']
  ]) {
    const face = print({ ...monster, type, rank: 4, linkRating: 2 });
    const [header, , name, stats] = face.children;
    assert.equal(face.dataset.family, family);
    assert.equal(header.children[0].textContent, value);
    assert.equal(name.className, 'card-print-title');
    assert.equal(name.textContent, monster.name);
    assert.equal(stats.children[0].textContent, 'ATK 0');
    if (family === 'link') assert.equal(stats.children.length, 1);
    else assert.equal(stats.children[1].textContent, 'DEF 1200');
  }
  const live = print({ ...monster, baseAtk: -2, baseDef: 200, getAtk: () => assert.fail() });
  assert.deepEqual(live.children[3].children.map(element => element.textContent), ['ATK ?', 'DEF 200']);
});

test('spell and trap subtypes work on both catalogue and native projections', () => {
  for (const [kind, race, nativeType, label] of [
    ['spell', 'Field', 0x80002, 'Terrain'],
    ['spell', 'Quick-Play', 0x10002, 'Jeu-Rapide'],
    ['spell', 'Ritual', 0x82, 'Rituelle'],
    ['spell', 'Continuous', 0x20002, 'Continue'],
    ['trap', 'Continuous', 0x20004, 'Continu'],
    ['trap', 'Counter', 0x100004, 'Contre']
  ]) {
    for (const details of [{ race }, { nativeType, isFieldSpell: race === 'Field', isRitualSpell: race === 'Ritual' }]) {
      const face = print({ ...monster, ...details, card_type: kind });
      assert.equal(face.dataset.family, kind);
      assert.equal(face.children[3].textContent, label);
      assert.equal(face.children[3].children.length, 0);
    }
  }
});

test('existing art is untouched and concealed identities are never read', () => {
  const unreadable = { get name() { assert.fail('Identity was read'); } };
  assert.equal(createCardPrint(unreadable, '/cards/small/123.jpg', doc), null);
  for (const flags of [
    { hidden: true }, { private: true }, { isHidden: true }, { location: 'deck' },
    { location: 'hand' }, { location: 'extra_deck' }, { location: 'monster_zone', isSetFaceDown: true },
    { location: 'banished', isSetFaceDown: true }
  ]) {
    assert.equal(print(Object.assign(Object.create(unreadable), { controllerId: 'opponent' }, flags)), null);
  }
  for (const location of ['hand', 'extra_deck']) {
    const own = { ...monster, location, controllerId: 'player', isSetFaceDown: true };
    assert.ok(createCardPrint(own, 'https://local.invalid/custom-card-back.png?v=1', doc));
  }
});

test('a Set card gains a printed face only upon reveal and loses it if Set again', t => {
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = doc;
  const card = { id: '17626381', uid: 'same-instance', name: 'Supply Squad', card_type: 'spell',
    image_url: placeholder, location: 'spell_zone', controllerId: 'player' };
  for (const isSet of [true, false, true]) {
    card.isSetFaceDown = isSet;
    const instance = createCardDOM(card, isSet, false);
    const front = instance.children[0].children[0];
    const faces = front.children.filter(child => child.className === 'card-print');
    assert.equal(faces.length, isSet ? 0 : 1);
    if (!isSet) assert.equal(faces[0].children[2].textContent, 'Supply Squad');
  }
});

test('portrait cells appear only on visible monster proxies and respect leading zeros', () => {
  const card = { ...monster, id: '00102380' };
  const gem = print(card).children[1];
  assert.equal(gem.dataset.portrait, 'true');
  const picture = gem.children[0];
  assert.match(picture.style.backgroundImage, /^url\("\/portraits\/[0-9a-f]{16}\.webp"\)$/);
  assert.deepEqual(print({ ...card, id: 102380 }).children[1].children[0].style, picture.style);
  assert.equal(print({ ...card, card_type: 'spell' }).children[1].children.length, 0);
  assert.equal(print({ ...card, id: '102380?name' }).children[1].children.length, 0);
  assert.equal(print({ ...card, get id() { assert.fail(); }, hidden: true }), null);
});

test('Link markers match both native and public spellings, deduplicated and bounded', () => {
  const gem = print({ ...monster, extra_type: 'link',
    linkArrows: ['top', 'right', 'bottom_left', 'bottom-left', null, 'upside-down'] }).children[1];
  assert.deepEqual(gem.children.map(c => c.dataset.direction), ['top', 'right', 'bottom-left']);
  assert.deepEqual(gem.children.map(c => c.style.transform), ['rotate(0deg)', 'rotate(90deg)', 'rotate(225deg)']);
  assert.equal(print({ ...monster, linkArrows: ['left'] }).children[1].children.length, 0);
});

test('a Pendulum proxy retains both scales even on an Xyz frame, including zero', () => {
  const card = { ...monster, type: 'Xyz Pendulum Effect Monster', leftScale: 0, rscale: 13 };
  const printed = print(card);
  assert.equal(printed.dataset.family, 'xyz');
  assert.deepEqual(printed.children[1].children.map(c => [c.dataset.side, c.textContent]), [['left','0'], ['right','13']]);
  assert.equal(print({ ...card, leftScale: -1, rscale: NaN }).children[1].children.length, 0);
});
