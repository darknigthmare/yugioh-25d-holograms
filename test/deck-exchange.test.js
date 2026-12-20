import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { verifiedPlayableCard } from '../src/core/native/VerifiedCards.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { deckText, parseDeckList, deckReview } from '../src/ui/DeckExchange.js';

const {resources} = await loadNativeAuditInputs();
const resolve = id => toolkit.createNativeCardTemplate(resources,id);
const options = { ...createTcgFormatPolicy(resources), native:true,
  resolveCard:id => verifiedPlayableCard(id,toolkit,resources,'strict'),
  isSupportedCard:(c,s) => toolkit.isSupportedNativeCatalogueCard(resources,c,s) };
const source = readFileSync(new URL('../main.js',import.meta.url),'utf8');
const preset = vm.runInNewContext(source.slice(source.indexOf('const PREMADE_DECKS ='),source.indexOf('\nlet selectedGameMode =')) + '\nPREMADE_DECKS');
const decks = Object.values(preset).map(d=>({mainDeck:Array.from(d.main,resolve),
  extraDeck:Array.from(d.extra,resolve),sideDeck:Array.from(d.side,resolve)}));

test('YDK round-trips the three starting Decks, preserving every section, copy and order',()=>{
  for (const deck of decks) {
    const file = deckText(deck);
    const loaded = parseDeckList('\ufeff'+file,resolve);
    assert.deepEqual(loaded,deck);
    assert.deepEqual(deckReview(loaded,'strict',options).issues,[]);
    assert.equal(deckReview(loaded,'strict',options).valid,true);
    assert.equal(deckText(loaded),file);
  }
});
test('YDK only resolves authentic IDs, preserves the two Dark Magician prints and maps provisional IDs to printed numbers',()=>{
  const text = '#main\n77699839\n36996508\n46986414\n00000483\n!side\n02511';
  const deck = parseDeckList(text,resolve);
  assert.deepEqual(deck.mainDeck.map(c=>Number(c.id)),[131313131,36996508,46986414,483]);
  assert.match(deckText(deck),/77699839\r\n36996508\r\n46986414\r\n483/);
  assert.equal(deckReview(deck,'strict',options).valid,false);
  assert.throws(()=>deckText({mainDeck:[{id:'000'}]}),/vérifié/);
});
test('YDK rejects ambiguous sections, missing IDs, URL placeholders, excess cards and malformed files',()=>{
  for (const value of ['#main','89631139','!side\n483','#extra\n483\n#main\n483',
    '#main\n483\n#main\n483','#main\n483\n!side\n#extra','#main\n483\n!side\n!side',
    '#main\n'+'483\n'.repeat(61),'#main\n483\n#extra\n'+'483\n'.repeat(16),'#main\n483\n!side\n'+'483\n'.repeat(16),
    '#main\n0','#main\n999999999','#main\n1e5','#main\n<svg>','#main\n483.png','#main\nhttps://example.com', '#main\n483\n'+' '.repeat(65536)]) {
    assert.throws(()=>parseDeckList(value,resolve),Error);
  }
});
test('YDK registration applies combined copy limits and the October banlist to imported Side Decks',()=>{
  const deck = decks[0];
  const check = id => deckReview({...deck,sideDeck:[resolve(id)]},'strict',options);
  assert.equal(check(68462976).valid,false);
  assert.match(check(68462976).issues[0],/interdite/);
  assert.equal(check(89631139).valid,false);
  assert.equal(check(13203964).valid,true);
  assert.equal(deckReview({...deck,extraDeck:[resolve(483)]},'strict',options).valid,false);
});
