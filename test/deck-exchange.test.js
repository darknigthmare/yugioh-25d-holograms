import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { verifiedPlayableCard } from '../src/core/native/VerifiedCards.js';
import { createTcgFormatPolicy } from '../src/core/tcg/TcgCardLegality.js';
import { correctDeckLines, deckText, parseDeckList, deckReview } from '../src/ui/DeckExchange.js';
import { loadJapaneseNames } from '../src/ui/CardIdentity.js';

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

function rejectedLine(value) {
  let error;
  try { parseDeckList('#created by Test\r\n#main\r\n// un commentaire\r\n\r\n' + value,resolve); }
  catch (e) { error = e; }
  assert.ok(error instanceof Error, 'A suggestion must never import a title or a print code');
  assert.equal(error.lineNumber, 5);
  assert.match(error.message, /^Ligne 5 · /);
  return error.suggestions;
}

test('YDK suggests only exact card numbers, preserving leading zeros, printed aliases and homonyms',()=>{
  for (const key of ['Téléportation Parallèle','teleportation parallele','Parallel Teleport','cid#21470','CID : 21470']) {
    assert.deepEqual(rejectedLine(key), [{id:483,number:'00000483',name:'Téléportation Parallèle'}]);
  }
  for (const [key,numbers] of [
    ['7',['67048711']], ['blar-fr10k',['00010000']], ['BLAREN10K',['00010000']],
    ['Crocodile',['77699839']], ['Horloge Pyro de la Destinee',['01082946']],
    ['Helpoemer, Choriste du Dieu du Soleil',['82951145']],
    ['Magicien Sombre',['36996508','46986414']], ['CID 4041',['36996508','46986414']],
    ['LDD-F047',['24094653','27847700']]
  ]) {
    const matches = rejectedLine(key);
    assert.deepEqual(matches.map(v=>v.number).sort(), numbers, key);
    for (const match of matches) {
      const corrected = parseDeckList('#main\n' + match.number,resolve);
      assert.equal(Number(corrected.mainDeck[0].id),match.id);
    }
  }
});

test('YDK never guesses from partial titles, product numbers, unknown numbers or URLs',()=>{
  for (const key of ['Dragon Blanc', 'BLAR-FR10', 'PID 1234', 'CID #999999999', '00000007', '999999999', '0000000000',
    'https://example.com/483', '-7', '-483', '483.png', '483 483', 'https://example.com', 'x'.repeat(257)]) {
    assert.deepEqual(rejectedLine(key),[],key);
  }
  const numbers = resolve(483);
  for (const [section,count] of [['mainDeck',61],['extraDeck',16],['sideDeck',16]]) {
    assert.throws(()=>deckText({mainDeck:[numbers],[section]:Array(count).fill(numbers)}), /Trop de cartes/);
  }
  assert.throws(()=>deckText({mainDeck:[null]}),/Numéro non vérifié/);
});

test('YDK recognizes optional Japanese titles and readings and labels unprinted game IDs explicitly',async()=>{
  assert.ok(await loadJapaneseNames());
  for (const key of ['青眼の白龍','ブルーアイズ・ホワイト・ドラゴン']) {
    assert.deepEqual(rejectedLine(key).map(v=>v.number),['89631139']);
  }
  const [unprinted] = rejectedLine('Diabellstar, the Seeker of Sinful Spoils');
  assert.equal(unprinted.number,'100461000');
  assert.match(unprinted.name,/identifiant du jeu/);
});

test('YDK treats the 64 KiB limit as UTF-8 bytes for pasted text',()=>{
  const text = '//'+'é'.repeat(32762)+'\n#main\n483';
  assert.equal(Buffer.byteLength(text),65536);
  assert.equal(parseDeckList(text,resolve).mainDeck.length,1);
  assert.throws(()=>parseDeckList(text+' ',resolve),/trop volumineux/);
});

test('YDK review points to section errors, forbidden cards and all equivalent copies across sections',()=>{
  const source = ['#main','36996508','//','46986414','36996508','','#extra','00000483','!side','46986414','68462976'];
  const deck = parseDeckList(source.join('\r\n'),resolve);
  const review = deckReview(deck,'strict',options);
  assert.equal(review.valid,false);
  assert.ok(review.issues.some(v=>/^Ligne 8 · Téléportation Parallèle .*Main Deck/.test(v)));
  assert.equal(review.issues.filter(v=>v.startsWith('Ligne 8 ·')).length,1);
  assert.ok(review.issues.some(v=>/^Ligne 11 · Village Secret des Magiciens .*interdite/.test(v)));
  assert.ok(review.issues.some(v=>/^Lignes 2, 4, 5, 10 · Magicien Sombre .*4 exemplaires/.test(v)));
  assert.deepEqual(Object.keys(deck),['mainDeck','extraDeck','sideDeck']);
  assert.ok(deckReview({...deck},'strict',options).issues.every(v=>!v.startsWith('Ligne')));
});

function rejectedDraft(source) {
  let problem;
  try { parseDeckList(source,resolve); } catch (error) { problem = error; }
  assert.ok(Array.isArray(problem?.problems));
  return problem;
}

test('YDK collects independent line errors, keeps the first error contract and corrects only unambiguous rows',()=>{
  const text = '\ufeff#main\r\nLDD-F001\n// référence\rCID 4007\nMagicien Sombre\r\n999999999\n#extra\nBLAR-FR10K\n!side\nCID 4837\n';
  const error = rejectedDraft(text);
  assert.equal(error.lineNumber,2);
  assert.deepEqual(error.suggestions.map(s=>s.id),[89631139]);
  assert.equal(error.truncated,false);
  assert.deepEqual(error.problems.map(p=>[p.lineNumber,p.suggestions.length]),
    [[2,1],[4,1],[5,2],[6,0],[8,1],[10,2]]);
  const expected = text.replace('LDD-F001','89631139').replace('CID 4007','89631139').replace('BLAR-FR10K','00010000');
  const batch = correctDeckLines(text,error.problems);
  assert.equal(batch,expected);
  const remaining = rejectedDraft(batch).problems;
  assert.deepEqual(remaining.map(p=>p.lineNumber),[5,6,10]);
  assert.equal(correctDeckLines(batch,remaining,{lineNumber:5,number:'46986414'}),batch.replace('Magicien Sombre','46986414'));
  assert.equal(correctDeckLines(batch,remaining,{lineNumber:5,number:'89631139'}),batch);
  assert.throws(()=>correctDeckLines(text.replace('CID 4007','CID 4041'),error.problems),/changé/);
});

test('YDK accepts 90 simultaneous corrections, counts malformed lines toward section limits and bounds diagnostics',()=>{
  const draft = '#main\n'+'CID 4007\n'.repeat(60)+'#extra\n'+'BLAR-FR10K\n'.repeat(15)+'!side\n'+'CID 21470\n'.repeat(15);
  const errors = rejectedDraft(draft);
  assert.equal(errors.problems.length,90);
  assert.equal(errors.truncated,false);
  assert.equal(errors.problems[0].suggestions,errors.problems[59].suggestions);
  const deck = parseDeckList(correctDeckLines(draft,errors.problems),resolve);
  assert.deepEqual(Object.values(deck).map(cards=>cards.length),[60,15,15]);
  assert.equal(deckReview(deck,'strict',options).valid,false); // copy limits still apply
  const excess = rejectedDraft('#main\n'+'999999999\n'.repeat(60)+'LDD-F001\n'.repeat(4000));
  assert.equal(excess.problems.length,90);
  assert.equal(excess.truncated,true);
  assert.match(excess.problems[60].reason,/Trop de cartes/);
  assert.ok(excess.problems.every(p=>!p.suggestions.length));
});

test('YDK batch preserves section markers and does not exceed the UTF-8 limit after replacement',()=>{
  const draft = '#main\nCID 4007\n#main\n#extra\n#main\n!side\nCID 21470';
  const errors = rejectedDraft(draft);
  assert.deepEqual(errors.problems.map(p=>p.lineNumber),[2,3,5,7]);
  const corrected = correctDeckLines(draft,errors.problems);
  assert.deepEqual(rejectedDraft(corrected).problems.map(p=>p.lineNumber),[3,5]);
  const large = '//'+' '.repeat(65536 - 10)+'\n#main\n7';
  assert.equal(Buffer.byteLength(large),65536);
  const largeErrors = rejectedDraft(large);
  assert.throws(()=>correctDeckLines(large,largeErrors.problems),/trop volumineux/);
});

test('YDK batch restores real starter Decks exactly, with no change to legality, order or aliases',()=>{
  for (const deck of decks) {
    const file = deckText(deck);
    const draft = file.replaceAll('89631139','LDD-F001').replaceAll('46986414','Magicien Sombre').replaceAll('74677422','Red-Eyes Black Dragon');
    const {problems} = rejectedDraft(draft);
    let corrected = correctDeckLines(draft,problems);
    for (const problem of problems.filter(p=>p.suggestions.length>1)) {
      corrected = correctDeckLines(corrected,[problem],{lineNumber:problem.lineNumber,number:file.split('\r\n')[problem.lineNumber-1]});
    }
    assert.equal(corrected,file);
    const restored = parseDeckList(corrected,resolve);
    assert.deepEqual(restored,deck);
    assert.equal(deckReview(restored,'strict',options).valid,true);
  }
});
