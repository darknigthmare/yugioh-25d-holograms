import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyArtwork, artworkNeedsReview, artworkFinding, artworkReviewCsv } from '../src/ui/ArtworkStorage.js';
import { registerArtwork, artworkInfo } from '../src/ui/LocalArtwork.js';

const jpeg = byte => new Blob([new Uint8Array([255,216,255,byte])]);
const rows = [483,2511,10000,27551,32864,35699].map(id=>({id,card:{id,name:'test'},title:'=test'}));
const decode = async () => ({width:220,height:210,close(){}});
function setup(t) {
  registerArtwork(rows.map(({id})=>({id,kind:'art',width:220,height:210,size:4})));
  t.after(()=>registerArtwork([]));
}

test('Personal image inspection reads only personal rows, keeps identical files and flags unreadable or missing entries', async t=>{
  setup(t);
  const bytes = [jpeg(1),jpeg(2),jpeg(1),new Blob(['bad']),null,new Blob([jpeg(3),'extra'])];
  const loaded = [];
  const findings = await verifyArtwork([...rows,{id:5},{id:483,front:'a.jpg'}],{
    load:id=>{loaded.push(id);return bytes[loaded.length-1];},decode
  });
  assert.deepEqual(loaded,rows.map(r=>r.id));
  assert.deepEqual([...findings.values()].map(v=>v.status),['ok','ok','ok','invalid','absent','changed']);
  assert.deepEqual([...findings.values()].map(artworkNeedsReview),[true,false,true,true,true,true]);
  assert.match(artworkFinding(findings.get(483)),/même fichier que 10000/);
  assert.match(artworkFinding(findings.get(10000)),/même fichier que 483/);
  assert.equal(artworkInfo(35699).size,4);
  const csv = artworkReviewCsv(findings,new Map(rows.map(r=>[r.id,r])));
  assert.ok(csv.includes("'=test"));
  assert.equal(csv.trim().split('\r\n').length,7);
  assert.match(csv,/Image illisible/);
  assert.doesNotMatch(csv,/blob:|data:|SHA-256/);
});

test('Personal image inspection handles decoder errors, changed dimensions and unavailable comparison',async t=>{
  setup(t);
  let i=0;
  const results = await verifyArtwork(rows.slice(0,3),{load:()=>jpeg(1),digest:()=>null,
    decode:async()=>{if (++i===1) throw Error('decode');return {...await decode(),width:i===2 ? 300:220};}});
  assert.deepEqual([...results.values()].map(v=>v.status),['invalid','changed','uncompared']);
  assert.ok([...results.values()].every(artworkNeedsReview));
});

test('Cancelling local inspection discards partial results and stops reading files',async t=>{
  setup(t);
  const controller = new AbortController();
  const read=[];
  const opts = {signal:controller.signal,load:id=>{read.push(id);return jpeg(1);},decode,progress:()=>controller.abort()};
  assert.equal(await verifyArtwork(rows,opts),null);
  assert.equal(await verifyArtwork(rows,opts),null);
  assert.deepEqual(read,[483]);
  assert.ok(rows.every(r=>artworkInfo(r.id)));
});
