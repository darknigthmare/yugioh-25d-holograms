import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tokenDisplayName, tokenFrenchNameById, tokenPrintedNameById, tokenEffectNameEnById } from '../src/ui/TokenNames.js';
import { TOKEN_MONSTER_PROFILES, PRINTED_TOKEN_PRESENTATIONS } from '../src/ui/TokenMonsterProfiles.js';
import { tokenFrenchName, filterTokenAtlasProfiles } from '../src/ui/TokenModelAtlas.js';

test('the duel and Atlas share exact Token titles without touching the 240 engine references', () => {
  const counts = { names:0, tcg:0, aliases:0, plurals:0, printed:0, modern:0 };
  const rows = JSON.parse(readFileSync(new URL('../public/native/card-data.json', import.meta.url))).rows;
  const tokens = new Map(rows.filter(r => (r[4] & 0x4001) === 0x4001).map(row => [row[0], row]));
  assert.equal(tokens.size, 240);
  for (const profile of TOKEN_MONSTER_PROFILES) {
    const { code, name } = profile;
    const source = tokens.get(code);
    assert.equal(source[11], name);
    const card = Object.freeze({ id:String(code), name, name_en:name, isToken:true, currentNameCode: source[2] || code });
    const translated = tokenFrenchNameById(code);
    assert.equal(translated,tokenFrenchNameById(String(code).padStart(8, '0')));
    assert.equal(translated,tokenFrenchName(profile));
    assert.equal(tokenDisplayName(card),translated ?? name);
    assert.equal(tokenDisplayName({ ...card, currentNameCode:String(code) }),translated ?? name);
    assert.equal(tokenDisplayName({ ...card, currentNameCode:null }),translated ?? name);
    assert.equal(card.name_en, source[11]);
    assert.equal(card.name, source[11]);
    if (source[2]) {
      counts.aliases++;
      assert.equal(translated, tokenFrenchNameById(source[2]));
    }
    if (translated) {
      counts.names++;
      if (profile.ot & 2) counts.tcg++;
      if (translated.startsWith('Jetons ')) counts.plurals++;
    } else assert.deepEqual([code, name],[18905770, 'Wyvern Token']);
    const printed = tokenPrintedNameById(code);
    if (printed) {
      assert.notEqual(printed, translated);
      assert.ok(filterTokenAtlasProfiles({query:printed}).includes(profile));
      counts.printed++;
    }
    const effectName = tokenEffectNameEnById(code);
    if (effectName) {
      assert.notEqual(effectName, name);
      assert.ok(filterTokenAtlasProfiles({query:effectName}).includes(profile));
      counts.modern++;
    }
  }
  assert.deepEqual(counts, { names:239, tcg:235, aliases:40, plurals:8, printed:5, modern:3 });
  for (const print of PRINTED_TOKEN_PRESENTATIONS) {
    assert.equal(tokenFrenchName(print),tokenFrenchNameById(print.cardId));
  }
});

test('same French name never aliases another engine ID, name-changing effect or non-Token', () => {
  const cards = TOKEN_MONSTER_PROFILES.filter(t=>[35268888,69890968].includes(t.code));
  assert.equal(new Set(cards.map(t=>t.name)).size,2);
  for (const { code:id, name } of cards) {
    assert.equal(tokenDisplayName({ id, name, isToken:true }),'Jeton Fantôme');
    assert.equal(tokenDisplayName({ id, name, isToken:false }),name);
    assert.equal(tokenDisplayName({ id, name }),name);
    for (const changed of [cards.find(t=>t.code !== id).code, 89631139, 'invalid']) {
      assert.equal(tokenDisplayName({ id, name:'Current name', isToken:true, currentNameCode:changed }),'Current name');
    }
  }
  assert.equal(tokenDisplayName({ id:28355719, isToken:true, name:'Double Token' }),'Jetons Double Je');
  assert.equal(tokenPrintedNameById(28355719),'Jeton Double Je');
});

test('the renderer never needs hidden card values, and invalid identifiers never resolve a title', () => {
  for (const key of ['hidden','private','isHidden']) {
    assert.equal(tokenDisplayName({[key]:true,get id(){assert.fail()},get name(){assert.fail()},get isToken(){assert.fail()}}),'');
  }
  for (const id of [-1,0,123.4,NaN,null,undefined,{}, [], '73915052zz', '0x467e0ec', '0739150520', '__proto__', 'constructor', {toString(){assert.fail()}}]) {
    assert.equal(tokenFrenchNameById(id),null);
    assert.equal(tokenPrintedNameById(id),null);
    assert.equal(tokenEffectNameEnById(id),null);
    assert.equal(tokenDisplayName({id,name:'Sheep Token',isToken:true}),'Sheep Token');
  }
  assert.equal(tokenDisplayName({name:'Ordinary card',get id(){assert.fail()}}),'Ordinary card');
  const source = readFileSync(new URL('../src/ui/TokenNames.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /TokenMonsterProfiles|TokenModelAtlas|THREE|fetch\(/);
});
