import assert from 'node:assert/strict';
import test from 'node:test';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { artworkCatalogue, sourceOf, missingCsv, missingFrench, frenchReviewCsv, importArtwork, inspectArtwork,
  imageType, artworkFileId, officialSearch, deckArtwork, exportArtworkPreferences, parseArtworkPreferences } from '../src/ui/ArtworkStorage.js';
import { registerArtwork, artworkOrigin, mountArtwork } from '../src/ui/LocalArtwork.js';
import { createCardPrint } from '../src/ui/CardPrint.js';
import bundled from '../src/ui/BundledArtwork.json' with { type:'json' };

test('library and TCG coverage use the canonical card catalogue with no aliases, proxies or alternate artwork added',async () => {
  const { resources } = await loadNativeAuditInputs();
  const map = artworkCatalogue(resources,toolkit);
  const items = Array.from(map.values());
  const included = items.filter(item => sourceOf(item) !== 'missing');
  assert.equal(items.length,14356);
  assert.equal(included.length,578);
  const review = items.filter(missingFrench);
  assert.equal(review.length,122);
  assert.equal(review.filter(item=>item.limit != null).length,8);
  assert.equal(review.filter(item=>item.identity.cid).length,116);
  const lines = frenchReviewCsv(items).trimEnd().split('\r\n');
  assert.equal(lines.length,123);
  assert.ok(lines.slice(1).every(row=>row.includes('request_locale=fr')));
  assert.ok(lines.find(row=>row.startsWith('"68811206";')).includes('ope=1&keyword=Tyler'));
  assert.ok(!lines.some(row=>row.startsWith('"483";')));
  assert.equal(frenchReviewCsv(included).trimEnd().split('\r\n').length,1+included.filter(missingFrench).length);
  assert.equal(included.filter(row => row.limit !== null).length,558);
  assert.equal(items.filter(row => row.limit > 0).length,13693);
  assert.equal(sourceOf(map.get(43422537)),'front');
  assert.equal(sourceOf(map.get(483)),'missing');
  assert.equal(sourceOf(map.get(645087)),'bundled');
  assert.equal(sourceOf(map.get(36996508)),'bundled');
  assert.equal(map.get(3129527).limit,null);
  assert.deepEqual(included.map(r=>r.id).filter(n => n===36996508),[36996508]);
  assert.equal(items.filter(row => row.front).length,486);
});

test('five atlas scans keep their edition choices and take precedence over newly supplied fronts',t=>{
  const editions = new Map([[24056179,'VJMP-JP291'],[101403056,'IMPH-JP056'],[101403059,'IMPH-JP059'],
    [101403062,'IMPH-JP062'],[101403071,'IMPH-JP071']]);
  assert.deepEqual(parseArtworkPreferences(exportArtworkPreferences(editions)),editions);
  assert.throws(()=>parseArtworkPreferences(exportArtworkPreferences(new Map([[1295111,'IMPH-JP062']]))));
  assert.throws(()=>parseArtworkPreferences(exportArtworkPreferences(new Map([[89631139,null]]))));
  const ids = [...editions.keys(),19832229];
  assert.equal(deckArtwork(ids).front,5);
  registerArtwork(Array.from(editions,([id,edition])=>({id,edition,kind:'scan'})));
  t.after(()=>registerArtwork([]));
  assert.deepEqual(deckArtwork(ids),{total:5,front:0,personal:5,bundled:0,missing:0,unknown:0});
  for(const id of editions.keys())assert.equal(sourceOf({id,front:true}),'personal');
  assert.equal(sourceOf({id:1295111,front:true}),'front');
});

test('a numbered JPG, PNG or WebP accepts zero padding, rejects unknown paths, URLs, other types and zero', () => {
  for (const [file,id] of [['00000483.JPG',483],['483.jpeg',483],['100200292.webp',100200292],['00002511.pNg',2511]]) {
    assert.equal(artworkFileId(file),id);
  }
  for (const value of ['0.jpg','-1.jpg','483.jpg.html','../483.png','483.svg','483','0000000483.jpg',
    'https://example.invalid/483.jpg',' 483.png','483 .jpg','00000000.jpg','1e4.png']) assert.equal(artworkFileId(value),null);
  assert.equal(imageType([255,216,255]),'image/jpeg');
  assert.equal(imageType([82,73,70,70,0,0,0,0,87,69,66,80]),'image/webp');
  assert.equal(imageType([82,73,70,70]),null);
  assert.equal(imageType([137,80,78,71,13,10,26,10]),'image/png');
});

test('validation reads the bytes, rejects out-of-range dimensions and releases decoded images',async () => {
  const file = new Blob([Uint8Array.of(255,216,255)],{type:'text/html'});
  let closed = 0;
  const read = (width,height) => () => ({width,height,close(){ closed++; }});
  for (const [w,h] of [[120,180],[6001,1920],[4200,4200],[0,0]]) {
    assert.equal(await inspectArtwork(file,'auto',read(w,h)),null);
  }
  assert.equal(closed,4);
  const scan = await inspectArtwork(file,'auto',read(813,1185));
  assert.equal(scan.data.type,'image/jpeg');
  assert.equal(scan.info.kind,'scan');
  assert.equal((await inspectArtwork(file,'auto',read(712,908))).info.kind,'art');
  assert.equal((await inspectArtwork(file,'art',read(820,1200))).info.kind,'art');
  assert.equal(await inspectArtwork(new Blob(['<svg/>'],{type:'image/png'}),'auto',read(820,1200)),null);
  assert.equal(await inspectArtwork({size:12*1024*1024+1},'scan',read(820,1200)),null);
  assert.equal(closed,7);
});

test('batch cancellation, invalid files, unavailable names and already supplied art do not write to storage',async () => {
  const catalogue = new Map([[483,{id:483}],[645087,{id:645087}],[43422537,{id:43422537,front:'/cards/small/43422537.jpg'}]]);
  const files = ['0.jpg','483.png','645087.jpg','43422537.png','100.jpg'].map(name => ({name}));
  const r = await importArtwork(files,catalogue);
  assert.deepEqual(r,{processed:5,added:0,unknown:2,existing:2,invalid:1,stopped:false});
  const controller = new AbortController();
  const cut = await importArtwork(files,catalogue,{signal:controller.signal,progress:()=>controller.abort()});
  assert.equal(cut.processed,1);
  assert.ok(cut.stopped);
});

test('Konami searches contain only the printed name, missing CSV protects spreadsheet cells and omits available cards', () => {
  const card = {name:'  =HYPERLINK("a")',name_en:'A & B #C'};
  const url = new URL(officialSearch(card));
  assert.equal(url.origin,'https://www.db.yugioh-card.com');
  assert.equal(url.searchParams.get('keyword'),'A & B #C');
  const csv = missingCsv([{id:483,card},{id:645087,card},{id:43422537,card,front:'local'}]);
  assert.match(csv,/^﻿"Identifiant"/);
  assert.ok(csv.includes("\"'  =HYPERLINK(\"\"a\"\")\""));
  assert.ok(csv.includes('483.jpg'));
  assert.ok(!csv.includes('645087') && !csv.includes('43422537'));
});

const doc = { createElement(){ return {ownerDocument:doc,style:{},dataset:{},children:[],
  setAttribute(){},appendChild(item){this.children.push(item);} }; } };
const placeholder = '/cards/native-unknown.png';
test('every bundled ID prints the exact file on a visible card and none on a concealed card',async () => {
  const {resources} = await loadNativeAuditInputs();
  for (const [id,path] of Object.entries(bundled)) {
    const card = toolkit.createNativeCardTemplate(resources,id);
    const print = createCardPrint(card,card.image_url,doc);
    assert.ok(print, id);
    const gem = print.children[1];
    const source = gem.children.find(c => c.className === 'local-artwork');
    assert.equal(source.style.backgroundImage,'url("' + path + '")');
    assert.equal(source.dataset.source,'bundled');
    for (const props of [{controllerId:'opponent',location:'hand'},{location:'deck'},{isSetFaceDown:true},
      {private:true},{hidden:true},{isHidden:true},{controllerId:'opponent',location:'extra_deck'}]) {
      const concealed = { ...props, get id(){assert.fail('read a hidden identity');} };
      assert.equal(createCardPrint(concealed,placeholder,doc),null);
    }
  }
  const spell = toolkit.createNativeCardTemplate(resources,43422537);
  assert.equal(createCardPrint(spell,placeholder,doc).dataset.front,'true');
  assert.equal(createCardPrint(spell,null,doc).children[2].textContent,spell.name);
});

test('a stale thumbnail or hidden personal scan never reads image bytes',async () => {
  let reads = 0;
  const id = 483;
  registerArtwork([{id,kind:'scan'}],async()=>{ reads++; });
  try {
    assert.equal(artworkOrigin('00000483'),'personal');
    const card = {id,card_type:'spell',name:'Parallel Teleport',location:'hand',controllerId:'player'};
    const print = createCardPrint(card,placeholder,doc);
    assert.equal(print.children.at(-1).dataset.source,'personal');
    assert.equal(createCardPrint({...card,controllerId:'opponent'},placeholder,doc),null);
    const node = doc.createElement();
    mountArtwork(node,id);
    node.children[0].isConnected = true;
    registerArtwork([],null);
    await Promise.resolve();
    assert.equal(reads,0);
  } finally { registerArtwork([],null); }
});

test('image imports can use only exact and unambiguous edition codes or CIDs',async()=>{
  const {resolveArtworkFile}=await import('../src/ui/ArtworkStorage.js');
  assert.equal(resolveArtworkFile('duad-fr059.jpg'),483);
  assert.equal(resolveArtworkFile('CID-21470.webp'),483);
  assert.equal(resolveArtworkFile('cid_21470.PNG'),483);
  assert.equal(resolveArtworkFile('DKPN-JP001.jpeg'),20240828);
  assert.equal(resolveArtworkFile('77699839.jpg'),131313131);
  for (const filename of ['CID-4041.jpg','CID-4837.jpg','CID-0.jpg','../DUAD-FR059.jpg',
    'DUAD-FR05.jpg','DUAD-FR059.jpg.png','DUAD-FR059.png?x','Starter Box.jpg','CID-21470.gif','A-0.jpg']) {
    assert.equal(resolveArtworkFile(filename),null,filename);
  }
});
