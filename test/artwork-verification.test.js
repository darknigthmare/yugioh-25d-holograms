import test from 'node:test';
import assert from 'node:assert/strict';
import { exportArtworkPreferences, parseArtworkPreferences, artworkPreferenceSummary, MAX_PREFERENCE_BYTES } from '../src/ui/ArtworkStorage.js';
import { repairArtwork, canRepairArtwork, verifyArtwork, artworkNeedsReview, artworkFinding, artworkReviewCsv } from '../src/ui/ArtworkStorage.js';
import { registerArtwork, artworkInfo, personalArtworks } from '../src/ui/LocalArtwork.js';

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

test('targeted repairs require a personal failed inspection and a valid file for the exact ID',async t=>{
  setup(t);
  const row = rows[0], invalid = {id:483,status:'invalid'};
  let attempts = 0;
  const opts = {decode,replace:async (id, info, status, entry)=>{
    assert.equal(id,483);
    assert.equal(info,artworkInfo(483));
    assert.ok(['invalid','absent'].includes(status));
    assert.equal(entry.data.type,'image/jpeg');
    assert.equal(entry.info.kind,'art');
    attempts++;
    return 'repaired';
  }};
  const upload = name=>new File([jpeg(3)],name);
  for (const status of ['ok','changed','uncompared']) {
    assert.equal(await repairArtwork(row,{id:483,status},upload('483.jpg'),opts),'protected');
  }
  for (const other of [null,rows[1],{...row,front:'a.jpg'},{id:645087}]) {
    assert.equal(canRepairArtwork(other,invalid),false);
  }
  for (const name of ['2511.jpg','CID-4041.jpg','../483.jpg','483.gif']) {
    assert.equal(await repairArtwork(row,invalid,upload(name),opts),'mismatch');
  }
  assert.equal(await repairArtwork(row,invalid,new File(['bad'],'483.jpg'),opts),'invalid');
  assert.equal(attempts,0);
  assert.equal(await repairArtwork(row,invalid,upload('00000483.jpg'),opts),'repaired');
  assert.equal(await repairArtwork(row,{...invalid,status:'absent'},upload('DUAD-FR059.jpg'),opts),'repaired');
  assert.equal(attempts,2);
});

test('cancellation and changed metadata during decode prevent a repair attempt',async t=>{
  setup(t);
  const controller = new AbortController();
  const file = new File([jpeg(3)],'483.jpg');
  const repair = options=>repairArtwork(rows[0],{id:483,status:'invalid'},file,{
    replace(){assert.fail('stale write');}, ...options
  });
  assert.equal(await repair({signal:controller.signal,decode(){controller.abort();return decode();}}),'cancelled');
  assert.equal(await repair({decode(){registerArtwork([]);return decode();}}),'changed');
});

test('edition code survives a targeted repair and cannot be changed by a same-card file',async t=>{
  registerArtwork([{id:483,kind:'art',width:220,height:210,size:4,edition:'DUAD-FR059'}]);
  t.after(()=>registerArtwork([]));
  let repairs=0;
  const replace=async (id,original,status,replacement)=>{
    assert.equal(replacement.info.edition,original.edition);
    repairs++;
    return 'repaired';
  };
  const upload=name=>repairArtwork(rows[0],{id:483,status:'invalid'},new File([jpeg(3)],name),{decode,replace});
  for (const name of ['DUAD-EN059.jpg','483.jpg','CID-21470.webp']) assert.equal(await upload(name),'edition');
  assert.equal(await upload('duad-fr059.jpg'),'repaired');
  assert.equal(repairs,1);
});

test('mismatched and malformed edition codes are flagged and never exported',async t=>{
  registerArtwork(rows.map(({id},index)=>({id,kind:'art',width:220,height:210,size:4,
    edition:['DUAD-FR059','DUAD-EN059','LDD-F047','=HYPERLINK()','<secret>'][index]})));
  t.after(()=>registerArtwork([]));
  const results=await verifyArtwork(rows,{decode,load:()=>jpeg(3),digest:()=>null});
  assert.deepEqual([...results.values()].map(row=>row.edition),['DUAD-FR059',false,false,false,false,null]);
  assert.match(artworkFinding(results.get(2511)),/Édition incohérente/);
  const csv=artworkReviewCsv(results,new Map(rows.map(row=>[row.id,row])));
  assert.match(csv,/DUAD-FR059/);
  assert.doesNotMatch(csv,/DUAD-EN059|LDD-F047|HYPERLINK|secret/);
});

test('legacy and additional prints share one card and verify their own files independently', async t=>{
  const id = 27551;
  const row = rows.find(row=>row.id === id);
  const primary = {id,edition:'LODT-FR063',kind:'art',width:220,height:210,size:4};
  const secondary = {...primary,id:id+':LODT-EN063',cardId:id,edition:'LODT-EN063'};
  const preferred = {...primary,id:id+':YS11-FR039',cardId:id,edition:'YS11-FR039',preferred:true};
  assert.equal(registerArtwork([primary,secondary,preferred]),1);
  t.after(()=>registerArtwork([]));
  assert.deepEqual(personalArtworks(id),[preferred,primary,secondary]);
  assert.equal(artworkInfo(id),preferred);
  assert.equal(artworkInfo(id,id),primary);
  assert.equal(artworkInfo(id,secondary.id),secondary);
  assert.equal(artworkInfo(id,'483:DUAD-FR059'),undefined);
  const results=await verifyArtwork([row],{decode,load:key=>key===secondary.id ? null : jpeg(1)});
  assert.equal(results.size,3);
  assert.match(artworkFinding(results.get(preferred.id)),/même fichier que LODT-FR063/);
  assert.match(artworkFinding(results.get(id)),/même fichier que YS11-FR039/);
  const missing = results.get(secondary.id);
  assert.equal(missing.status,'absent');
  assert.equal(canRepairArtwork(row,missing),true);
  assert.equal(canRepairArtwork(row,{...missing,key:id+':DUAD-FR059'}),false);
  assert.equal(await repairArtwork(row,missing,new File([jpeg(3)],'YS11-FR039.jpg'),{decode}),'edition');
  const csv=artworkReviewCsv(results,new Map([[id,row]]));
  assert.equal(csv.trim().split('\r\n').length,4);
  assert.doesNotMatch(csv,/27551:/);
  assert.match(csv,/LODT-EN063/);
});

test('portable edition choices contain no artwork, preserve legacy choices and fail closed',t=>{
  const expected=new Map([[27551,'YS11-FR039'],[483,null]]);
  const exported=exportArtworkPreferences(expected);
  assert.deepEqual(JSON.parse(exported),{format:'duel-artwork-preferences',version:1,choices:[[483,null],[27551,'YS11-FR039']]});
  assert.deepEqual(parseArtworkPreferences(exported),expected);
  registerArtwork([{id:27551,edition:'YS11-FR039',kind:'art'}]);
  t.after(()=>registerArtwork([]));
  assert.deepEqual(artworkPreferenceSummary(expected),{total:2,changed:2,pending:1});
  const valid=JSON.parse(exported);
  for (const choices of [[],[null],[[0,null]],[[483]],[[483,'DUAD-EN059',1]],
      [['483','DUAD-EN059']],[[27551,'DUAD-EN059']],[[483,'duad-en059']],[[483,'CID-21470']],
      [[483,'../../483.png']],[[483,'data:image/png;base64,AAA']],[[645087,null]],
      [[89631139,null]],[[483,null],[483,'DUAD-EN059']],[[483,'DUAD-EN059'],[1,null]]]) {
    assert.throws(()=>parseArtworkPreferences(JSON.stringify({...valid,choices})));
  }
  for(const text of ['{}','{',' '.repeat(MAX_PREFERENCE_BYTES+1),
     JSON.stringify({...valid,images:[]}),JSON.stringify({...valid,version:2})]) {
    assert.throws(()=>parseArtworkPreferences(text));
  }
});
