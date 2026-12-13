import assert from 'node:assert/strict';
import test from 'node:test';
import { createCardPrint } from '../src/ui/CardPrint.js';
import { createCardDOM } from '../src/board.js';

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
