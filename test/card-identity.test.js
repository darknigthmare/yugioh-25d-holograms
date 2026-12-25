import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { cardIdentity, cardReference, nativeArtworkId, identityResults, builderMatches, officialSearch } from '../src/ui/CardIdentity.js';
import { artworkFileId, missingCsv } from '../src/ui/ArtworkStorage.js';
import rows from '../src/ui/CardIdentity.json' with { type:'json' };
import snapshot from '../src/ui/DuelProgressSnapshot.json' with { type:'json' };

const { resources } = await loadNativeAuditInputs();
test('the card index resolves only catalogue entries, has no extra game cards and never grants TCG status', () => {
  const digest = createHash('sha256').update(readFileSync(new URL('../src/ui/CardIdentity.json',import.meta.url))).digest('hex');
  assert.equal(digest,'3b09a2b873eadccc01e0ac9152b761d2d4d57114d4ea7554509b64a55c5bdcd8');
  const ids = new Set(), cids = new Set(), passwords = new Set(), editions = new Set();
  let total=0, official=0, tcgOfficial=0, french=0, printed=0, custom=0, tcgEditions=0;
  for (const id of resources.cards.keys()) {
    const card = toolkit.createNativeCardTemplate(resources,id);
    if (!card || ids.has(card.id)) continue;
    ids.add(card.id);
    const identity = cardIdentity(card.id);
    const {cid,fr,en,passcode,editions:refs,locale} = identity;
    const tcg = toolkit.createNativeTcgCardTemplate(resources,id);
    assert.ok(Object.hasOwn(rows,card.id));
    assert.ok(en && ['fr','en','ja'].includes(locale));
    const ref = cardReference(card);
    const link = new URL(ref.url);
    assert.equal(link.protocol,'https:');
    if (cid) {
      cids.add(cid);
      official++;
      assert.ok(ref.official && Number.isInteger(cid) && cid > 0);
      assert.equal(link.origin,'https://www.db.yugioh-card.com');
      assert.equal(link.searchParams.get('ope'),'2');
      assert.equal(link.searchParams.get('cid'),String(cid));
      assert.equal(link.searchParams.get('request_locale'),locale);
      if (tcg) tcgOfficial++;
    } else {
      assert.ok(!ref.official && ['yugipedia.com','ygoprodeck.com'].includes(link.hostname));
      assert.equal(new URL(officialSearch(card)).searchParams.get('ope'),'1');
    }
    if (fr) { french++; assert.ok(locale === 'fr' || (locale === 'en' && refs.some(code => code.startsWith('MDP2-FR')))); }
    if (passcode) {
      assert.match(passcode,/^\d{8}$/);
      assert.ok(!passwords.has(passcode));
      passwords.add(passcode);
      assert.equal(nativeArtworkId(artworkFileId(passcode+'.jpg')),Number(card.id));
      assert.deepEqual(cardIdentity(passcode),identity);
      if (Number(passcode)!==Number(card.id)) {
        custom++;
        assert.ok(!Object.hasOwn(rows,Number(passcode)));
        assert.ok(!resources.cards.has(Number(passcode)));
        assert.equal(tcg,null);
      }
    }
    if (refs.length) { printed++; if(tcg) tcgEditions++; }
    assert.equal(new Set(refs).size,refs.length);
    for (const code of refs) {
      assert.match(code,/^[A-Za-z0-9]+-[A-Za-z0-9]+$/);
      editions.add(code);
      total++;
    }
  }
  assert.equal(ids.size,Object.keys(rows).length);
  assert.deepEqual([ids.size,official,cids.size,tcgOfficial,french,passwords.size,custom,printed,tcgEditions,total,editions.size],
    [14356,14350,14348,13848,14016,14350,125,14240,13849,73585,73497]);
  for (const [k,n] of Object.entries({officialLinks:official,tcgLinks:tcgOfficial,frNames:french,
    printNumbers:passwords.size,editionCodes:printed,tcgCodes:tcgEditions,art:498,scans:406})) {
    assert.equal(snapshot.metrics.find(row=>row[0]===k)[2],n);
  }
});

test('direct card lookups respect the two swapped spell codes, mixed aliases and a printed set reference', () => {
  for (const [id,cid,fr,field,ref] of [
    [74733322,21465,'Acropole Académique des Arts Ésotériques Artmage',true,'DUAD-FR054'],
    [48739627,21466,'Théoréalisation',false,'DUAD-FR055'],
    [55154344,20600,'Royaume Ryu-Ge - Vents de Wyrm',false,'CRBR-FR039'],
    [483,21470,'Téléportation Parallèle',false,'DUAD-FR059']
  ]) {
    const card=toolkit.createNativeCardTemplate(resources,id);
    assert.equal(Boolean(card.isFieldSpell),field);
    const entry=cardIdentity(id);
    assert.equal(entry.cid,cid);
    assert.equal(entry.fr,fr);
    assert.equal(entry.en,card.name_en);
    for (const query of ['cid '+cid,ref,fr,ref.replace('-','').toLowerCase(),String(id).padStart(8,'0')]) {
      assert.equal(identityResults(query)[0],id,query);
      assert.equal(builderMatches(toolkit,resources,query,true)[0].id,String(id),query);
    }
  }
  assert.deepEqual(identityResults('CID 4041'),[36996508,46986414]);
  assert.deepEqual(identityResults('CID 4837'),[24094653,27847700]);
  assert.equal(cardIdentity(10000100).cid,19092);
  assert.equal(cardIdentity(10000100).passcode,null);
  assert.equal(cardIdentity(89631139).cid,4007);
  assert.deepEqual(identityResults('teleportation parallele'),[483]);
});

test('new printed numbers are public aliases only, and cannot bypass native Deck restrictions', () => {
  assert.deepEqual(identityResults('77699839'),[131313131]);
  assert.equal(builderMatches(toolkit,resources,'77699839',false)[0].id,'131313131');
  assert.deepEqual(builderMatches(toolkit,resources,'77699839',true),[]);
  assert.deepEqual(builderMatches(toolkit,resources,'cid 99999999',true),[]);
  assert.equal(builderMatches(toolkit,resources,'pot de cupidite',true)[0].tcgCopyLimit,0);
  assert.equal(cardIdentity('68798161').cid,6631);
  assert.equal(cardIdentity('100200292').passcode,'68798161');
  assert.equal(cardIdentity('20240828').passcode,'20240828');
  assert.equal(cardIdentity(68811206).cid,null);
  assert.match(missingCsv([{id:68811206,card:toolkit.createNativeCardTemplate(resources,68811206)}]),/ygoprodeck\.com\/card\/5779/);
  for (const id of [null,undefined,'1e4','../483',[],[483],{id:483},'__proto__',-483,0,'0000000483']) {
    assert.equal(cardIdentity(id),null);
    assert.equal(cardReference({id}),null);
  }
});

test('numberless OCG sets and Master Duel aliases remain distinct from printed data and the official link language',()=>{
  const all = Object.keys(rows).map(cardIdentity);
  const old = all.flatMap(row=>row.unnumbered);
  assert.equal(old.length,714);
  assert.equal(new Set(old.map(p=>p.pid)).size,16);
  assert.equal(all.filter(row=>row.unnumbered.length).length,639);
  assert.equal(all.filter(row=>row.editions.length||row.unnumbered.length).length,14356);
  assert.equal(all.filter(row=>row.masterDuel).length,209);
  assert.equal(all.filter(row=>row.fr||row.masterDuel).length,14215);
  assert.deepEqual(cardIdentity(27847700).unnumbered.map(p=>p.name),['Vol.6']);
  assert.ok(identityResults('Vol.6',1000).includes(27847700));
  assert.ok(!identityResults('Vol.6',1000).includes(24094653));
  assert.ok(identityResults('Starter Box',1000).includes(24094653));
  assert.equal(cardIdentity(3985011).editions.length,0);
  assert.equal(cardIdentity(3985011).unnumbered[0].date,'1999-03-01');
  assert.match(cardIdentity(3985011).unnumbered[0].url,/pid=3301001/);
  assert.equal(cardIdentity(2830619).fr,'Vipère de Flammes');
  assert.equal(cardIdentity(2830619).locale,'en');
  assert.equal(identityResults('Horloge Pyro de la Destinée')[0],1082946);
  assert.equal(cardIdentity(1082946).fr,null);
  assert.equal(identityResults('DKPN-JP001')[0],20240828);
  assert.equal(cardIdentity(20240828).numberSource,'Communauté');
});
