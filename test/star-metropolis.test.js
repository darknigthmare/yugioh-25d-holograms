import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { venues, freshCircuit, gate } from '../src/content/StarCircuit.js';
import { valleys } from '../src/content/StarValley.js';
import { quayZ } from '../src/content/StarWalkways.js';
import { buildMetropolis } from '../src/ui/StarMetropolis.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(eco=false,progress={}) {
  const scene=new T.Scene(),pieces=[],labels=[];
  function add(shape,x,y,z,w,h,d,color,yaw=0,lit=false,tilt=0) {
    const wide=['tile','box'].includes(shape)?.5:1;
    const tall=['leaf','rock','orb','star'].includes(shape)?1:.5;
    // The star uses an extruded .12 m plate with a .045 m bevel on either face.
    const p=new T.Vector3(w*wide,h*tall,d*(shape==='star'?.105:wide));
    const bounds=new T.Box3(p.clone().negate(),p)
      .applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ')))
      .translate(new T.Vector3(x,y,z));
    pieces.push({shape,x,y,z,w,h,d,color,lit,bounds});
  }
  function addLabel(x,y,z,width,height,text,color,yaw){
    labels.push({x,y,z,width,height,text,color,yaw});
  }
  const state={...freshCircuit(),...progress};
  const {update,limitCamera}=buildMetropolis({add,addLabel,scene,state,eco});
  return {scene,pieces,labels,update,limitCamera,state};
}

test('the eight dais centres, approaches, doors, rail and bridge clearances remain unobstructed',()=>{
  const {pieces}=setup();
  function clear(x,z,w,d,y=.11,top=2.24) {
    const region=new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,top,z+d/2));
    const obstacle=pieces.find(p=>p.bounds.intersectsBox(region));
    assert.equal(obstacle,undefined,JSON.stringify({region,obstacle}));
  }
  for(const v of venues.slice(0,8)){
    const {x,z}=v;
    assert.ok(pieces.some(p=>p.shape==='tube'&&p.x===x&&p.z===z&&p.w>=3.2));
    clear(x,z,2.4,2.4);
    clear(gate(v).x,gate(v).z,.64,.64);
  }
  for(const s of [-1,1]){
    clear(s*20,0,14,6.8);
    clear(s*20,quayZ,9,6.4);
  }
  clear(0,-20,6.8,14);
  clear(0,-16,61,1.82,7.83,9.17);
});

test('both lighting budgets share the central slab, sign directions and working hall entrances',()=>{
  const full=setup(),eco=setup(true);
  assert.deepEqual(full.labels,eco.labels);
  assert.ok(eco.pieces.length<full.pieces.length);
  for(const {pieces,labels} of [full,eco]){
    assert.ok(pieces.some(({bounds})=>bounds.containsPoint(new T.Vector3(0,-2,0))));
    for(const {bounds,color,w,h,d} of pieces){
      assert.ok([...bounds.min,...bounds.max,color].every(Number.isFinite));
      assert.ok(w>0&&h>0&&d>0);
    }
    const sign=name=>labels.find(p=>p.text===name);
    assert.ok(sign('MARCHÉ DE NUIT').x<0&&sign('GALERIE DES CARTES').x>0);
    assert.equal(sign('LES FONTAINES'),undefined);
    assert.ok(sign('GARE AÉRIENNE').x>0&&sign('JARDIN SUSPENDU').x<0);
    assert.ok(sign('PORT DES LANTERNES').x<0&&sign('JARDINS DE VERRE').x>0);
    const returns=labels.filter(l=>l.text==='CENTRE');
    assert.equal(returns.length,2);
    for(const label of returns){
      assert.equal(label.z,quayZ);
      assert.ok(label.x*Math.sin(label.yaw)>18.6);
    }
    for(const label of labels.filter(l=>l.text!=='CENTRE')){
      assert.ok(label.x*Math.sin(label.yaw)+label.z*Math.cos(label.yaw)<0);
    }
  }
});

test('the ten lights of the arena and the eight platform rims follow actual progress',()=>{
  const lights=pieces=>pieces.filter(p=>p.shape==='star'&&p.w===.288);
  for(const stars of [1,2,7,10]){
    const crown=lights(setup(false,{stars}).pieces);
    assert.equal(crown.length,10);
    assert.equal(crown.filter(p=>p.lit).length,stars);
  }
  const winner={stars:10,fragments:[0,1,2,3,4,5],semi:true,champion:true};
  const before=setup(),after=setup(false,winner);
  const text=o=>o.labels.map(l=>l.text);
  assert.ok(text(before).includes('2/10 ÉTOILES')&&text(before).includes('FRAGMENTS 0/6'));
  assert.ok(text(after).includes('10/10 ÉTOILES')&&text(after).includes('FRAGMENTS 6/6'));
  const rims=({pieces})=>pieces.filter(p=>p.shape==='tube'&&p.lit&&p.w===2.99).map(p=>p.color);
  assert.equal(rims(after).length,8);
  assert.equal(new Set(rims(after)).size,1);
  assert.notDeepEqual(rims(after),rims(before));
});

test('a steep walk camera stays below all three lintels and avoids walls and ticket gates',()=>{
  const {pieces,limitCamera}=setup();
  const solids=pieces.filter(p=>p.bounds.max.y>1.5&&p.bounds.min.y<5);
  const target=new T.Vector3(),ray=new T.Ray();
  // Sweep through both edges of all three 6.8 m wide doorways in either
  // direction, from the square and from inside, at desktop and phone zoom.
  for(const [x,z] of [[1,0],[-1,0],[0,-1]])for(const across of [-3.35,0,3.35]) {
    for(const depth of [15,17.6,18.3,19.5,23,25])for(const direction of [-1,1]){
      const p={x:x*depth+z*across,z:z*depth-x*across};
      for(const range of [5.85,7.2*1.63])for(const pitch of [-.33,0,.78]){
        const eye=new T.Vector3(p.x+x*range*direction,1.6+range*(.37+pitch),p.z+z*range*direction);
        limitCamera(p,eye);
        if(depth>17||direction===1)assert.ok(eye.y<=4.4);
        ray.origin.set(p.x,1.6,p.z);
        ray.direction.subVectors(eye,ray.origin).normalize();
        const blocker=solids.find(o=>ray.intersectBox(o.bounds,target)&&
          ray.origin.distanceTo(target)<=ray.origin.distanceTo(eye));
        assert.equal(blocker,undefined,JSON.stringify({p,eye,blocker}));
      }
    }
  }
  const eye=new T.Vector3(3.65,4.2,-16);
  limitCamera({x:3.65,z:-12},eye);
  assert.ok(eye.z>-14.35);
  const outside=new T.Vector3(88,10,8);
  limitCamera({x:94,z:8},outside);
  assert.deepEqual(outside.toArray(),[88,10,8]);
});

test('the animated astrolabe, clock and spray are stable on a frozen clock and culled in other districts',()=>{
  for(const eco of [false,true]){
    const {scene,update}=setup(eco);
    const crown=scene.getObjectByName('Astrolabe');
    const dial=scene.getObjectByName('Synchronized clocks');
    const drops=scene.getObjectByName('Fountain spray');
    const dome=scene.getObjectByName('Tournament dome');
    assert.ok(new T.Box3().setFromObject(dome).min.y>8);
    assert.ok(drops.isInstancedMesh);
    const sample=t=>{
      update(t,{x:0,z:10},'walk',.01);
      return [crown.rotation.y,dial.instanceMatrix.array[1],drops.instanceMatrix.array[13]];
    };
    const first=sample(0);
    assert.deepEqual(first,sample(0));
    const later=sample(.46);
    for(let i=0;i<2;i++){
      const inside=new T.Matrix4(),outside=new T.Matrix4();
      dial.getMatrixAt(i,inside);dial.getMatrixAt(i+2,outside);
      const hand=m=>new T.Vector3().setFromMatrixColumn(m,1).normalize();
      assert.ok(hand(inside).distanceTo(hand(outside))<.00001);
    }
    assert.ok(later.every((v,i)=>Number.isFinite(v)&&v!==first[i]));
    for(let i=0;i<drops.count;i++){
      const m=new T.Matrix4();
      drops.getMatrixAt(i,m);
      const p=new T.Vector3().setFromMatrixPosition(m);
      assert.ok(drops.boundingSphere.containsPoint(p));
      assert.ok(p.y>=.9&&p.y<=2.9);
    }
    update(4,{x:120,z:0},'walk',.01);
    assert.equal(crown.parent.visible,false);
    update(4,{x:120,z:0},'rail',.01);
    assert.equal(crown.parent.visible,true);
  }
});

test('only semi-finalists and champions get the single-batch display, with a quiet interval and a static reduced-motion frame',()=>{
  assert.equal(setup().scene.getObjectByName('Rooftop fireworks'),undefined);
  for(const champion of [false,true]){
    const {scene,update}=setup(champion,{semi:true,champion});
    const burst=scene.getObjectByName('Rooftop fireworks');
    assert.ok(burst.isInstancedMesh);
    const show=t=>update(t,{x:0,z:10},'walk',.015);
    show(0);
    assert.ok(!burst.visible);
    show(4.5);
    assert.ok(burst.visible);
    const pose=burst.instanceMatrix.array.slice();
    assert.ok(pose.every(Number.isFinite));
    show(10);
    assert.ok(!burst.visible);
    show(27.5);
    assert.deepEqual(burst.instanceMatrix.array,pose);
  }
});

test('waterfront reliefs fit two draws and leave the monorail, Club, arcade and fountain jets free',()=>{
  const box=(x,y,z,u,v,w)=>new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,v,w));
  const clearances=[
    box(-36,7.82,-16.93,36,9.17,-15.07),
    box(-12.15,.1,22.255,12.15,7.3,46.2),
    box(-50.7,.1,27.59,50.7,7.5,31.98),
    box(-3.4,.1,-28.5,3.4,7.3,0),
    box(-1.54,.1,17.6,1.54,2.95,23),
    box(7.71,.1,17.74,16.75,5.29,20.44)
  ];
  const tri=new T.Triangle();
  for(const eco of [true,false]){
    const {scene,pieces}=setup(eco);
    const panel=scene.children.filter(m=>m.name.endsWith(' bank'));
    assert.equal(panel.length,2);
    assert.equal(panel[0].material,panel[1].material);
    const footprint=panel.reduce((n,m)=>n+sceneBytes(m),0);
    assert.ok(footprint<=(eco?80:94)*1024);
    for(const mesh of panel){
      assert.ok(mesh.isMesh&&mesh.frustumCulled&&!mesh.material.transparent&&!mesh.castShadow);
      const {attributes:{position},index}=mesh.geometry;
      assert.ok(index.count/3<=(eco?1070:1300));
      for(let j=0;j<index.count;j+=3){
        tri.a.fromBufferAttribute(position,index.getX(j));
        tri.b.fromBufferAttribute(position,index.getX(j+1));
        tri.c.fromBufferAttribute(position,index.getX(j+2));
        assert.ok(tri.getArea()>1e-8);
        for(const free of clearances)assert.ok(!free.intersectsTriangle(tri));
      }
    }
    const jets=pieces.filter(p=>p.shape==='coin'&&p.y===2.69&&Math.abs(p.z-19.09)<.001);
    assert.deepEqual(jets.map(p=>p.x),[9.18,12.24,15.31]);
  }
});

test('the north mosaic follows each completed seal and remains visible across the bay at low cost',()=>{
  const {scene,state,update}=setup();
  const north=scene.getObjectByName('Seal mosaic · North bank');
  const south=scene.getObjectByName('Waterfront market · South bank');
  const dome=scene.getObjectByName('Tournament dome');
  const mechanisms=scene.getObjectByName('Astrolabe').parent;
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  north.material.onBeforeCompile(shader);
  const lit=()=>Array.from(shader.uniforms.seals.value);
  function seen(x,z,view='walk',y=1.5){
    update(0,{x,y,z},view);
    return [north.visible,south.visible,dome.visible];
  }
  assert.deepEqual(seen(0,10),[false,false,true]);
  assert.deepEqual(seen(18,30),[false,true,true]);
  assert.deepEqual(seen(58.1,49.05,'photo',32.7),[true,true,true]);
  assert.deepEqual(seen(-120,0),[false,false,false]);
  assert.deepEqual(seen(-120,0,'rail'),[true,false,true]);
  assert.deepEqual(seen(-94,-91),[true,false,true]);
  assert.ok(!mechanisms.visible);
  assert.deepEqual(lit(),[0,0,0,0,0,0]);
  state.seals=[...valleys[2].steps,...valleys[4].steps.slice(0,2)];
  seen(0,-60);
  assert.deepEqual(lit(),[0,0,1,0,0,0]);
  state.seals.push(valleys[4].steps[2]);
  seen(0,-91);
  assert.deepEqual(lit(),[0,0,1,0,1,0]);
  state.seals=valleys.flatMap(v=>v.steps);
  seen(54,-32);
  assert.deepEqual(lit(),[1,1,1,1,1,1]);
});

test('the hanging garden, planters and arena tree crowns share one instanced pass clear of every doorway',()=>{
  for(const eco of [true,false]){
    const {scene,update}=setup(eco);
    const trees=scene.getObjectByName('Branches · Jardin suspendu');
    const g=trees.geometry,{anchor,span}=g.attributes;
    assert.ok(g.isInstancedBufferGeometry&&g.index.count===6);
    assert.ok(sceneBytes(trees)<(eco?15:27)*1024);
    const p=new T.Vector3(),kinds=new Set();
    for(let i=0;i<anchor.count;i++){
      const x=anchor.getX(i),y=anchor.getY(i),z=anchor.getZ(i);
      kinds.add(anchor.getW(i));
      const a=span.getZ(i),w=span.getX(i),h=span.getY(i),tilt=span.getW(i);
      const s=Math.sin(a),c=Math.cos(a);
      for(const d of [-.5,.5])for(const end of [0,1])for(const gust of [-1.45,1.45]){
        const v=end*h*Math.sin(tilt),wind=end*Math.min(h,1.72)*gust;
        p.set(x+c*w*d-s*v+.034*wind,y+end*h*Math.cos(tilt),z+s*w*d+c*v+.012*wind);
        assert.ok(g.boundingSphere.containsPoint(p));
        assert.ok(p.y<7.8&&Math.abs(p.x)>3.4&&Math.abs(p.z)>3.4);
        assert.ok(Math.abs(p.z-quayZ)>3.2);
        if(anchor.getW(i)<4)assert.ok(p.y>2.24);
      }
    }
    assert.ok([0,1,2,5,7].every(i=>kinds.has(i)));
    function sample(t,x){
      update(t,{x:10,z:-10},'walk',.1,.71,new T.Vector3(x,3,-8));
      return [g.instanceCount,trees.material.uniforms.time.value,trees.material.uniforms.night.value];
    }
    assert.deepEqual(sample(0,7),[anchor.count,0,.71]);
    assert.deepEqual(sample(0,7),sample(0,7));
    assert.ok(sample(8,41)[0]<anchor.count*.36);
    assert.ok(trees.visible);
    sample(8,112);
    assert.ok(!trees.visible);
  }
});
