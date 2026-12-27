import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as T from 'three';
import {linkCamera,sailingPose,sailingTime,westBerth} from '../src/ui/BayLink.js';
import {chartHit,chartCamera} from '../src/ui/BeaconChart.js';
import {stops,approach,pier,walkable} from '../src/content/BeaconStory.js';
import {stores,storefronts,visitStore,counterProducts} from '../src/ui/StarStores.js';
import {PRODUCTS} from '../src/sealed/Products.js';
import {getLocalCardImagePath} from '../src/LocalCardImagePaths.js';
import {freshCircuit,gate,accessible} from '../src/content/StarCircuit.js';
import {waterways} from '../src/ui/StarWaterways.js';

test('the chart targets all seventeen island stops at any scale, including the return pier',()=>{
  assert.equal(stops.length,17);
  for(const [w,h] of [[320,680],[390,844],[800,390],[1440,810]]){
    for(const d of stops)for(const zoom of [.75,1,1.3,1.85]){
      const foot=approach(d);
      assert.ok(walkable(foot));
      for(const focus of [null,d]){
        const camera=chartCamera(w,h,foot,focus,zoom);
        const point={x:d.x*camera.scale+camera.ox,y:d.z*camera.scale+camera.oy};
        assert.ok(point.x>0&&point.x<w&&point.y>0&&point.y<h);
        assert.equal(chartHit(point,camera),d);
        assert.equal(chartHit({x:1e5,y:1e6},camera),undefined);
      }
    }
  }
  assert.ok(Math.abs(approach(pier).z-12.18)<.00001);
  assert.ok(accessible(gate(westBerth)));
});
test('both crossing cameras track a launch heading out to sea, with a fixed reduced-motion shot',()=>{
  for(const island of [false,true])for(const aspect of [.4,1,2.1])for(const reduced of [true,false]){
    const eye=new T.Vector3(),aim=eye.clone(),total=sailingTime(reduced);
    assert.deepEqual(sailingPose(island,-8),sailingPose(island,0));
    assert.deepEqual(sailingPose(island,4),sailingPose(island,1));
    let last=-Infinity,previous;
    for(let i=0;i<=200;i++){
      const {pose}=linkCamera(eye,aim,aspect,island,i*total/200,reduced);
      assert.ok([...eye,...aim].every(Number.isFinite));
      assert.ok(eye.y>0&&eye.distanceTo(aim)>4);
      assert.ok(pose.z>=last&&pose.progress>=0&&pose.progress<=1);
      assert.equal(island?walkable(pose):accessible(pose),false);
      if(reduced&&previous)assert.deepEqual(eye,previous);
      previous=eye.clone();
      last=pose.z;
    }
  }
});
test('an aborted passage returns to the departure menu and a stale choice cannot issue a ticket from town',()=>{
  const state=freshCircuit(),saved=[];
  let view,point,count=0;
  const ui=waterways({state,show:n=>view=n,travel:p=>point=p,walk:()=>view='walk',button:id=>id,
    save:()=>saved.push(state.spot),layer:{querySelector:()=>({})},reduced:false,has3D:()=>true,
    face(){},toIslands:()=>count++});
  assert.equal(ui.command('islands','dock',westBerth),false);
  assert.equal(count,0);
  ui.command('to-strait','map');
  assert.equal(point,westBerth);
  state.spot=gate(point);
  assert.ok(ui.interact(point));
  assert.equal(view,'dock');
  ui.command('islands',view,point);
  assert.equal(view,'strait');
  ui.sail(.2);
  ui.command('cancel-voyage',view);
  assert.equal(count,0);
  assert.equal(view,'dock');
  ui.command('islands',view,point);
  ui.sail(sailingTime(false));
  assert.equal(count,1);
  assert.deepEqual(saved,[gate(point),gate(point)]);
});
test('each of the six shops responds at its own counter, with genuine product artwork from the catalogue',()=>{
  const state=freshCircuit(),scene=new T.Scene(),signs=[];
  const pick=storefronts(scene,()=>{},(...args)=>signs.push(args),true,[]);
  assert.equal(new Set(stores.map(s=>s.id)).size,6);
  assert.equal(signs.length,6);
  for(const shop of stores){
    const p=gate(shop);
    assert.ok(accessible(p));
    const ray=new T.Ray(new T.Vector3(p.x,1.61,p.z),new T.Vector3(0,0,1));
    assert.equal(pick(ray,p),shop);
    assert.equal(pick(ray,{x:120,z:0}),undefined);
    assert.match(visitStore(shop,state,key=>key),/browse/);
  }
  for(const id of counterProducts){
    const product=PRODUCTS.find(p=>p.id===id);
    assert.ok(product.name&&product.count>0);
    const path=getLocalCardImagePath(product.artworkId,'cropped');
    assert.ok(path&&existsSync('public'+path),id);
  }
});
