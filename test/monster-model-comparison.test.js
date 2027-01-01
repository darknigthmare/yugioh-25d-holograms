import test from 'node:test';
import assert from 'node:assert/strict';
import {canCompareMonster,monsterComparisonEvidence,MonsterModelComparison} from '../src/ui/MonsterModelComparison.js';
import {LOCAL_VISUAL_REFERENCE_HASHES} from '../src/ui/LocalVisualReferenceHashes.js';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const blue={id:'89631139',name:'Blue-Eyes White Dragon',card_type:'monster'};
const dark={id:'46986414',name:'Dark Magician',card_type:'monster'};
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
function fixture(load){
  const nodes=new Map();const $=id=>{if(!nodes.has(id))nodes.set(id,{dataset:{},setAttribute(k,v){this[k]=v;},replaceChildren(){this.cleared=true;}});return nodes.get(id);};
  const controller=new MonsterModelComparison({isConnected:true},$,{load});
  return {controller,$};
}
test('comparison requires the exact illustrated individual model, never a hidden or generic substitute',()=>{
  assert.equal(canCompareMonster(blue),true);
  for(const card of [{...blue,hidden:true},{...blue,isSetFaceDown:true},{...blue,card_type:'spell'},{...blue,id:'999999999'},null])assert.ok(!canCompareMonster(card));
  assert.throws(()=>monsterComparisonEvidence(blue,{disposed:true}));
});
test('a visual evidence export records source identity and geometry without certifying an unreviewed reconstruction',()=>{
  const geometry={attributes:{position:{count:12}},index:{count:6}};
  const preview={angle:.2,elevation:0,model:{traverse(fn){fn({geometry});fn({geometry});}},comparing:true};
  const a=monsterComparisonEvidence(blue,preview);
  assert.equal(a.cardId,'89631139');assert.equal(a.reference.path,'/cards/cropped/89631139.jpg');
  assert.deepEqual(a.geometry,{meshes:2,uniqueGeometries:1,vertices:12,triangles:2});
  assert.equal(a.certifiedFidelity1to1,false);assert.equal(a.reference.sourceBytesEdited,false);
  assert.equal(a.camera.yaw,.2);assert.ok(a.camera.referencePreset);
  assert.match(a.reference.sha256,/^[a-f0-9]{64}$/);
  assert.equal(a.reference.repositoryBaseline,'bf000516d670293ff0163559e96237f1a558e0f5');
});
test('all 78 legacy comparison paths carry the SHA-256 of their exact repository JPEG bytes',()=>{
  assert.equal(Object.keys(LOCAL_VISUAL_REFERENCE_HASHES).length,78);
  for(const [path,row] of Object.entries(LOCAL_VISUAL_REFERENCE_HASHES)){
    const raw=readFileSync(new URL('../public'+path,import.meta.url));
    assert.equal(raw.length,row.bytes);assert.equal(createHash('sha256').update(raw).digest('hex'),row.sha256);
  }
});
test('alternate evidence follows the displayed Vite URL and never another card or artwork',()=>{
  const preview={model:{traverse(){}},angle:0};
  const variant={url:'/assets/14558128-actual.jpg',reference:{cardId:'14558127',artworkId:'14558128',
    sourceUrl:'https://images.ygoprodeck.com/images/cards_cropped/14558128.jpg',
    sha256:'aecf25861cc60c1fd065d1977a085e87b1b22766058e689e9794bbb58bf6bd90',
    repositoryPath:'docs/audits/artifacts/multireference-monsters-2026-10-13/references/14558128.jpg'}};
  const ash={id:'14558127',card_type:'monster'};
  const result=monsterComparisonEvidence(ash,preview,variant.url,variant);
  assert.equal(result.reference.sha256,createHash('sha256').update(readFileSync(new URL('../'+variant.reference.repositoryPath,import.meta.url))).digest('hex'));
  assert.equal(result.reference.artworkId,'14558128');
  assert.equal(result.reference.sourceUrl,variant.reference.sourceUrl);
  assert.equal(result.certifiedFidelity1to1,false);
  assert.equal(monsterComparisonEvidence(blue,preview,variant.url,variant).reference.sha256,null);
  assert.equal(monsterComparisonEvidence(ash,preview,'/assets/another.jpg',variant).reference.sha256,null);
});
test('late lazy loading and stale failures cannot recreate or dispose another card preview',async()=>{
  const first=deferred(),second=deferred();let loads=0,created=0,disposed=0;
  class Preview{constructor(){created++;}compare(){}dispose(){disposed++;}}
  const {controller:c,$}=fixture(()=>[first,second][loads++].promise);
  c.select(blue);const a=c.open();c.select(dark);const b=c.open();
  second.resolve({MonsterGalleryPreview:Preview});await b;
  first.reject(new Error('stale'));await a;
  assert.equal(created,1);assert.equal(disposed,0);assert.ok(c.preview);
  c.close();assert.equal(disposed,1);assert.equal($('model-panel').hidden,true);
  const late=deferred();const {controller:d}=fixture(()=>late.promise);
  d.select(blue);const pending=d.open();d.close();late.resolve({MonsterGalleryPreview:Preview});await pending;
  assert.equal(created,1);
});
