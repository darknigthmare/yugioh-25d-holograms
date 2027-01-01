import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { districts, summit, railArrival } from '../src/content/StarTransit.js';
import { freshCircuit } from '../src/content/StarCircuit.js';
import { createCityRoutes } from '../src/ui/StarCityRoutes.js';

function setup(eco,champion){
  const scene=new T.Scene(),train=new T.Group(),state=freshCircuit(),labels=[],solids=[];
  state.champion=champion;
  function add(shape,x,y,z,w,h,d,color,angle=0,light=false,tilt=0){
    // Use the stage's YXZ transforms and unit scales. Tiny souvenir sparks are permeable.
    if(light&&Math.max(w,d)<=.05)return;
    const r=['box','tile'].includes(shape)?.5:1;
    const dy=['orb','leaf','rock','star'].includes(shape)?1:.5;
    const dz=shape==='star'?.105:r;
    const box=new T.Box3(new T.Vector3(-w*r,-h*dy,-d*dz),new T.Vector3(w*r,h*dy,d*dz));
    const transform=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,angle,0,'YXZ'));
    solids.push(box.applyMatrix4(transform.setPosition(x,y,z)));
  }
  const addLabel=(x,y,z,w,h,text)=>labels.push(text);
  const routes=createCityRoutes({scene,state,train,eco,reduced:eco,add,addLabel});
  return {scene,train,state,routes,labels,solids};
}

test('the four duel floors, both bridge entries, workshop, glasshouse and track are unobstructed',()=>{
  const {train,labels,solids}=setup(false,true);
  function clear(x,z,w,d,y=.11,top=2.2){
    const space=new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,top,z+d/2));
    const hit=solids.find(o=>o.intersectsBox(space));
    assert.ok(!hit,JSON.stringify({space,hit}));
  }
  for(const s of [-1,1]){
    for(const z of [-7,11])clear(s*130,z,6.4,6.4);
    clear(s*105,11,6,6.4);
    clear(s*120,18,6.4,4);
    clear(s*120,0,35.2,35.2);
    clear(s*120,23.75,12.8,9.5);
  }
  clear(-101.7,0,1.4,6.4);
  clear(-96,0,10,12.8);
  assert.equal(labels.filter(x=>x.startsWith('ARÈNE')).length,4);
  const hull=new T.Box3().setFromObject(train);
  assert.ok(hull.max.x-hull.min.x>22);
  clear(0,-16,290,2*Math.max(-hull.min.z,hull.max.z),8.48+hull.min.y,8.48+hull.max.y);
  assert.equal(train.children.length,3);
  assert.equal(train.children.filter(o=>o.isInstancedMesh).length,2);
});

test('the five souvenirs and station signs can be selected in both rendering modes',()=>{
  for(const eco of [true,false]){
    const {routes,scene,state}=setup(eco,true);
    const hero={root:new T.Group()},eye=new T.Vector3(),aim=new T.Vector3();
    const camera=new T.PerspectiveCamera(57,eco?.61:1.75);
    for(const d of districts){
      state.spot=railArrival(d.index);
      const {x,z}=d.station;
      for(const [dx,y] of [[2.52,5.46],[.32,.05]]){
        const ray=new T.Ray(new T.Vector3(x+dx,y,z+5),new T.Vector3(0,0,-1));
        assert.equal(routes.pick(ray),d.station);
      }
      for(const focus of d.index===1?[...d.sites,summit]:d.sites){
        routes.draw({camera,eye,aim,hero,t:eco?0:3,elapsed:3,view:'site',focus});
        const jewel=scene.getObjectByName('souvenir-'+focus.id);
        assert.ok(jewel.isMesh&&jewel.visible);
        assert.ok(jewel.geometry.hasAttribute('color'));
        assert.ok(eye.distanceTo(aim)>1);
        const direction=jewel.position.clone().sub(eye).normalize();
        assert.equal(routes.pick(new T.Ray(eye,direction)),focus);
      }
    }
  }
  assert.equal(setup(true,false).scene.getObjectByName('souvenir-summit'),undefined);
});
