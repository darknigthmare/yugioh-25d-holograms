import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Scene } from 'three';
import { schoolLights } from '../src/ui/StarSummoning.js';
import { schools } from '../src/content/StarWalkways.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { chainIds,chainLessons,chainNotes } from '../src/content/StarChainLessons.js';
import { freshCircuit,readCircuit,encodeCircuit,circuitRevision } from '../src/content/StarCircuit.js';
import { openChainLab } from '../src/core/native/NativeChainLab.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../src/core/native/NativeCardReferenceArt.js';

const {resources,coreModule,initializer}=await loadNativeAuditInputs();
const core=await coreModule.default({...initializer,sync:true});
const options={resources,runtime:{coreModule,createCore:()=>core}};

// Every start, offered target, forced order, optional response and pass
// is replayed against the core. The lesson text cannot declare a win.
test('two school courts · explore every legal branch of the teaching positions',async()=>{
  assert.equal(new Set(chainIds).size,16);
  await assert.rejects(openChainLab({...chainLessons[0]},options));
  let states=0,misses=0;
  const wins={},kinds=new Set(),shown=new Set();
  for(const lesson of chainLessons){
    shown.add(lesson.cover);
    const paths=[[]];
    let wrong=0;
    while(paths.length){
      assert.ok(++states<=150,lesson.id);
      const lab=await openChainLab(lesson,options);
      try{
        const path=paths.pop();
        for(const key of path)assert.equal(lab.play(key),true);
        const view=lab.snapshot();
        kinds.add(view.kind);
        assert.equal(lab.play('invalid'),false);
        assert.deepEqual(lab.history(),path);
        assert.deepEqual(lab.snapshot(),view);
        assert.equal(view.moves,path.length);
        for(const card of view.cards){
          if(card.controller){
            assert.ok(!['hand','deck'].includes(card.zone));
            if(card.faceDown)assert.deepEqual([card.code,card.attack,card.defense],[0,null,null]);
          }
          if(card.code)shown.add(card.code);
        }
        const keys=view.options.map(o=>o.key);
        assert.equal(new Set(keys).size,keys.length);
        if(['won','blocked'].includes(view.kind)){
          assert.deepEqual(keys,[]);
          assert.ok(view.chains.flat().every(v=>v.solved));
          if(view.kind==='won'){
            assert.equal(wins[lesson.id],undefined,lesson.id);
            wins[lesson.id]=view;
          }else wrong++;
          continue;
        }
        assert.ok(keys.length>0,lesson.id);
        assert.equal(keys.includes('pass'),['trigger','response'].includes(view.kind));
        if(view.kind==='order')assert.equal(keys.length,2);
        for(const key of keys){
          if(key!=='pass')assert.ok(view.cards.some(c=>c.key===key&&c.code>0));
          paths.push([...path,key]);
        }
      }finally{lab.close();}
    }
    assert.ok(wins[lesson.id]&&wrong>0,lesson.id);
    misses+=wrong;
  }
  assert.equal(states,120);
  assert.equal(misses,48);
  assert.deepEqual([...kinds].sort(),['blocked','card','open','order','response','trigger','won']);
  for(const code of shown){
    assert.ok(chainNotes[code]?.trim(),String(code));
    const src=getLocalCardImagePath(code,'small')||getNativeCardReferenceArt(code)?.small?.assetPath;
    assert.ok(src&&existsSync(new URL('../public'+src,import.meta.url)),String(code));
  }
  assert.equal(wins.damage.lp[0],8000);
  assert.equal(wins.negate.chains[0][0].negated,true);
  assert.equal(wins.reverse.cards.find(c=>c.zone==='field').code,0);
  assert.deepEqual(wins.destruction.chains[0].map(v=>v.code),[87902575,10000020]);
  assert.deepEqual(wins.banish.chains[0].map(v=>v.code),[10000020,87902575]);
  assert.equal(wins.roses.cards.filter(c=>c.code===71645243).length,2);
  assert.deepEqual(wins['their-turn'].chains[1].map(v=>v.controller),[1,0]);
  assert.deepEqual(wins['my-turn'].chains[1].map(v=>v.controller),[0,1,0]);
  const final=wins['five-links'].chains[1];
  assert.deepEqual(final.map(v=>[v.number,v.controller,v.code]),
    [[1,0,26202165],[2,1,26202165],[3,0,4215636],[4,1,4215636],[5,0,14558127]]);
  assert.equal(final[3].disabled,true);
});

test('training stays independent of the tournament and old saves',()=>{
  const circuit=freshCircuit(),revision=circuitRevision(circuit);
  const old=encodeCircuit(circuit);
  assert.ok(!old.includes('"chains"'));
  const trained=readCircuit(old);
  trained.chains=chainIds;
  assert.equal(circuitRevision(trained),revision);
  assert.deepEqual(readCircuit(encodeCircuit(trained)),trained);
  for(const bad of ['arrival',['arrival','arrival'],['other'],[null]]){
    assert.equal(readCircuit(JSON.stringify({...JSON.parse(old),chains:bad})),null);
  }
});

test('the 3D projection follows each visible link and releases every GPU object on exit',()=>{
  const before=globalThis.Image,images=[];
  globalThis.Image=class {constructor(){images.push(this);}};
  try{
    const scene=new Scene();
    const show=schoolLights(scene,true,true,()=>{});
    const row=[26202165,26202165,4215636,4215636,14558127].map((code,i)=>
      ({number:i+1,code,controller:i%2,disabled:i===3,solved:true}));
    const point={...schools[1],chain:true,bench:{deck:4,links:row,active:5,card:14558127,won:true}};
    show.draw(point,0,390);
    const rings=scene.getObjectByName('Club · Maillons');
    const card=scene.getObjectByName('Workshop · card');
    assert.ok(rings.isInstancedMesh);
    assert.equal(rings.count,5);
    const original=rings.instanceMatrix.array.slice();
    images[0].width=813;images[0].onload();
    assert.ok(images[0].src.includes('14558127'));
    let freed=0;
    for(const obj of [rings,rings.geometry,rings.material,card.material.map])obj.addEventListener('dispose',()=>freed++);
    point.bench.card=4215636;point.bench.active=4;
    show.draw(point,3,390);
    assert.deepEqual(rings.instanceMatrix.array,original);
    assert.ok(images[1].src.includes('4215636'));
    images[1].width=268;images[1].onload();
    assert.equal(freed,1);
    point.bench.card=71645243;point.bench.links=[];
    show.draw(point,4,390);
    assert.ok(images[2].src.includes('71645243'));
    assert.equal(rings.visible,false);
    show.draw(null);
    assert.equal(freed,5);
    assert.equal(scene.children.length,0);
    assert.equal(images[2].onload,null);
  }finally{if(before)globalThis.Image=before;else delete globalThis.Image;}
});
