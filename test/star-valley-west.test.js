import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { valleyWest } from '../src/ui/StarValleyWest.js';
import { valleys,litSeals } from '../src/content/StarValley.js';
import { accessible } from '../src/content/StarWalkways.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

const places=valleys.slice(0,3);
function basin(eco){
  const scene=new T.Scene(),obstacles=[],labels=[];
  function add(shape,x,y,z,w,h,d,color,angle=0,light=false,tilt=0){
    assert.ok([x,y,z,w,h,d,color,angle,tilt].every(Number.isFinite));
    const r=shape==='box'||shape==='tile'?.5:1;
    const ry=['rock','leaf','orb'].includes(shape)?1:.5;
    const e=new T.Vector3(w*r,h*ry,d*r);
    const box=new T.Box3(e.clone().negate(),e);
    box.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,angle,0,'YXZ')).setPosition(x,y,z));
    obstacles.push({shape,box});
  }
  const draw=valleyWest({scene,add,addLabel:(...args)=>labels.push(args),eco,places});
  return {scene,obstacles,labels,draw};
}

for(const eco of [true,false])test('the western courts and links stay clear of monuments · '+(eco?'eco':'standard'),()=>{
  const {scene,obstacles,labels}=basin(eco);
  for(const place of places){
    const x=place.x;
    assert.ok(accessible(place.stand));
    const corridors=[[-12.5,12.5,-76,-47],[x===-94?-12.5:-17,17,-63,-57],[-3,3,-89,-76],[-17,17,-93,-89]];
    if(x===-54)corridors.push([-3,3,-47,-38]);
    const testBoxes=[];
    for(const [a,b,c,d] of corridors){
      const walk=new T.Box3(new T.Vector3(x+a,.1,c),new T.Vector3(x+b,4.24,d));
      const hit=obstacles.find(p=>walk.intersectsBox(p.box));
      assert.ok(!hit,JSON.stringify({x,walk,hit}));
      testBoxes.push(walk.translate(new T.Vector3(-x,0,0)));
    }
    const sign=labels.find(([u])=>u===x);
    assert.equal(sign?.[5],place.title.toUpperCase());
    const mesh=scene.getObjectByName(place.title);
    const {position,normal,finish}=mesh.geometry.attributes;
    assert.equal(position.count,finish.count);
    assert.equal(position.count,normal.count);
    assert.ok(position.array.every(Number.isFinite));
    const tri=new T.Triangle(),point=new T.Vector3(),sweep=new T.Box3();
    const {index}=mesh.geometry;
    const {axis}=scene.getObjectByName('Drift · '+place.title).material.uniforms;
    let centre=false;
    for(let i=0;i<index.count;i+=3){
      tri.a.fromBufferAttribute(position,index.getX(i));
      tri.b.fromBufferAttribute(position,index.getX(i+1));
      tri.c.fromBufferAttribute(position,index.getX(i+2));
      assert.ok(tri.getArea()>1e-8);
      if(Math.max(tri.a.y,tri.b.y,tri.c.y)<.1){
        if(Math.hypot(tri.c.x,tri.c.z-place.z)<.001&&tri.c.y>0)centre=true;
        continue;
      }
      if(finish.getW(index.getX(i))===7){
        // Full swept area of the two sluice wheels, the rose window
        // and the mine hoist, including both directions of rotation.
        sweep.makeEmpty();
        for(const v of [tri.a,tri.b,tri.c]){
          const cx=Math.sign(v.x)*axis.value.x,cy=axis.value.y,r=Math.hypot(cx-v.x,cy-v.y);
          sweep.expandByPoint(point.set(cx-r,cy-r,v.z));
          sweep.expandByPoint(point.set(cx+r,cy+r,v.z));
        }
        for(const b of testBoxes)assert.ok(!b.intersectsBox(sweep),place.title);
      }else{
        for(const b of testBoxes)assert.ok(!b.intersectsTriangle(tri),place.title+' · '+i);
      }
    }
    assert.ok(centre);
  }
});

test('the quarry clears the aqueduct vista and its lit seal returns on foot',()=>{
  const {scene,draw}=basin(true);
  const [crypt,sea,quarry]=places;
  const eye=new T.Vector3(-3.71,6.7,-80.9);
  const seals=[...quarry.steps,...sea.steps.slice(0,2)];
  const passed=litSeals({seals});
  const land=scene.getObjectByName(quarry.title);
  const dust=scene.getObjectByName('Drift · '+quarry.title);
  draw(0,eye,.8,passed,true);
  assert.ok(!land.visible&&!dust.visible);
  for(const p of [crypt,sea])assert.ok(scene.getObjectByName(p.title).visible);
  draw(0,eye,.8,passed);
  assert.ok(land.visible&&dust.visible);
  const u=dust.material.uniforms;
  assert.equal(u.hour.value,0);
  assert.equal(u.complete.value,1);
  assert.equal(u.phase.value,.8);
  const compile={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
  land.material.onBeforeCompile(compile);
  assert.equal(compile.uniforms.complete,u.complete);
  draw(7.5,eye,.2,litSeals({seals:sea.steps}));
  assert.equal(u.hour.value,7.5);
  assert.equal(u.complete.value,0);
  assert.equal(scene.getObjectByName('Drift · '+sea.title).material.uniforms.complete.value,1);
});

test('far cameras drop the detailed paving and particles without allocating new buffers',()=>{
  for(const eco of [true,false]){
    const {scene,draw,obstacles}=basin(eco);
    const eye=new T.Vector3(0,2,0),passed=new Set();
    const before=sceneBytes(scene);
    assert.ok(before<(eco?1100:1750)*1024);
    assert.ok(obstacles.length<680);
    assert.equal(scene.children.length,2*places.length);
    for(const place of places){
      const land=scene.getObjectByName(place.title);
      const dust=scene.getObjectByName('Drift · '+place.title);
      assert.ok(land.isMesh&&dust.isPoints&&!dust.material.depthWrite);
      const {geometry:g}=land;
      assert.ok(g.index.count/3<(eco?8100:12000));
      draw(0,eye.set(place.x,2,-63),0,passed);
      assert.ok(land.visible&&dust.visible);
      assert.equal(g.drawRange.count,g.index.count);
      draw(1,eye.set(0,2,0),0,passed);
      assert.ok(land.visible&&!dust.visible);
      assert.ok(g.drawRange.count<g.index.count*.5);
      assert.ok(g.drawRange.count/3<(eco?3200:3800));
      draw(2,eye.set(115,2,0),0,passed);
      assert.ok(!land.visible&&!dust.visible);
      assert.equal(sceneBytes(scene),before);
    }
  }
});
