import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cardIdentity, cardReference, normalizeCardSearch, isFrenchEdition, builderMatches,
  exactPrintIds, historicalPrintIds, identityResults, loadJapaneseNames, releaseDate } from '../src/ui/CardIdentity.js';
import { galleryIdentity, galleryMatcher } from '../src/ui/GalleryIdentity.js';
import { resolveArtworkFile } from '../src/ui/ArtworkStorage.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import records from '../src/ui/CardIdentity.json' with { type:'json' };
import announced from '../src/ui/AnnouncedCardNames.json' with { type:'json' };
import audit from '../docs/audits/artifacts/titres-japonais-v22.json' with { type:'json' };

const {resources} = await loadNativeAuditInputs();
const ids = Object.keys(records).map(Number);
const find = (q,strict=false) => builderMatches(toolkit,resources,q,strict).map(c=>+c.id);
assert.ok(await loadJapaneseNames());

test('each French print is named and announced names remain separate from releases and Master Duel aliases', () => {
  const french = ids.map(cardIdentity).filter(c => c.editions.some(isFrenchEdition));
  assert.equal(french.length,13949);
  assert.equal(french.filter(c => !c.fr).length,6);
  assert.ok(french.every(c=> c.fr || c.announced));
  const names = Object.entries(announced.names);
  assert.equal(names.length,19);
  for (const [id,name] of names) {
    const row=cardIdentity(id);
    assert.equal(row.fr,null);
    assert.equal(row.masterDuel,null);
    assert.equal(row.announced,name);
    assert.equal(new URL(row.announcementUrl).hostname,'www.yugioh-card.com');
    assert.equal(row.announcementDate,'2027-01-28');
    assert.equal(identityResults(name)[0],+id);
    assert.equal(find(name)[0],+id);
    assert.ok(!find(name,true).includes(+id));
    const entry = galleryIdentity(toolkit.createNativeCardTemplate(resources,id));
    assert.equal(entry.name, name);
    assert.equal(entry.announced,true);
  }
  assert.equal(releaseDate(101403001,'IMPH-FR001'),'2027-01-28');
  assert.equal(releaseDate(101403001,'IMPH-JP001'),null);
  assert.equal(releaseDate(100461002,'TFGX-EN002'),'2027-02-16');
  assert.equal(releaseDate(101403030,'IMPH-SC030'),null);
});

test('the Japanese index keeps the two Black Luster Soldiers separate and preserves kana voicing', () => {
  assert.equal(createHash('sha256').update(readFileSync(new URL('../src/ui/JapaneseCardNames.json',import.meta.url))).digest('hex'),audit.index);
  assert.equal(audit.cards,14324);
  assert.equal(ids.filter(i=>cardIdentity(i).ja).length,audit.cards + 1);
  assert.equal(cardIdentity(37301660).ja, 'WINDS OF VICTORY');
  assert.equal(cardIdentity(68811206).ja, null);
  assert.equal(cardIdentity(68811206).aliasJa, '偉大なる戦士タイラー');
  assert.equal(cardIdentity(68811206).cid, null);
  assert.equal(ids.filter(i=>cardIdentity(i).aliasJa).length, 1);
  for (const q of ['偉大なる戦士タイラー', 'いだいなるせんしタイラー']) {
    assert.deepEqual(identityResults(q), [68811206]);
    assert.equal(find(q,true)[0],68811206);
    assert.ok(galleryMatcher(q)({search:galleryIdentity({id:'68811206'}).names.join(' ')}));
  }
  assert.equal(ids.filter(i=>cardIdentity(i).reading).length,audit.reading);
  assert.ok(ids.map(cardIdentity).filter(c=>c.locale==='ja').every(c=>c.ja));
  assert.notEqual(normalizeCardSearch('ブルー'),normalizeCardSearch('フルー'));
  assert.equal(normalizeCardSearch('ＴÉＬÉＰＯＲＴＡＴＩＯＮ'), 'teleportation');
  assert.equal(find('ブルーアイズ・ホワイト・ドラゴン',true)[0],89631139);
  assert.equal(find('青眼の白龍',true)[0],89631139);
  assert.deepEqual(identityResults('カオス・ソルジャー',2),[5405694,10000100]);
  assert.equal(cardIdentity(10000100).passcode,null);
  assert.equal(cardIdentity(10000100).numberSource,'Non attribué');
  assert.equal(cardIdentity(101403030).numberSource,'Non attribué');
  assert.equal(cardIdentity(100461001).numberSource,'Non confirmé');
  assert.equal(identityResults('Buster Blader, the Breaker of Limits')[0],100461001);
});

test('all 16 historical products support exact PID lookup, independently of passcodes and image imports', () => {
  const products = new Map();
  for (const id of ids) {
    for (const {pid} of cardIdentity(id).unnumbered) {
      if (!products.has(pid)) products.set(pid,[]);
      products.get(pid).push(id);
    }
  }
  assert.equal(products.size,16);
  for (const [pid,expected] of products) {
    assert.deepEqual(identityResults('PID #'+pid,20000),expected);
    assert.deepEqual(historicalPrintIds('pid:'+pid),expected);
    assert.equal(resolveArtworkFile('PID-'+pid+'.jpg'),null);
    const match = galleryMatcher('pid '+pid);
    assert.ok(expected.every(id=>match({card:{id}})));
    assert.ok(!match({card:{id:483}}));
  }
  assert.deepEqual(identityResults('PID 99999999'),[]);
  assert.deepEqual(find('PID 99999999'),[]);
  assert.deepEqual(find('PID 3301001'),historicalPrintIds('PID 3301001').slice(0,100));
  assert.equal(resolveArtworkFile('CID-4041.jpg'),null);
});

test('edition searches retain every matched ID and documented community numbers never mint a CID', () => {
  let total=0;
  for (const id of ids) {
    for (const edition of cardIdentity(id).editions) {
      assert.ok(identityResults(edition).includes(id),edition);
      assert.ok(exactPrintIds(edition.replace('-','').toLowerCase()).includes(id));
      total++;
    }
  }
  assert.equal(total,73585);
  for (const id of [20240828,68811206]) {
    const row=cardIdentity(id);
    assert.equal(row.cid,null);
    assert.equal(row.numberSource,'Communauté');
    assert.equal(row.passcode,String(id));
    assert.equal(cardReference({id}).official,false);
  }
  assert.deepEqual(identityResults('TFGX EN003'),[100461003]);
  assert.deepEqual(identityResults('IMPH-SC030'),[101403030]);
  assert.deepEqual(identityResults('CID 4041'),[36996508,46986414]);
});
