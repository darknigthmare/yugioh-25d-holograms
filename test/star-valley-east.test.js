import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { valleys,litSeals } from '../src/content/StarValley.js';
import { valleyEast } from '../src/ui/StarValleyEast.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

const places=valleys.slice(3);
function setup(eco){
  const scene=new T.Scene(),pieces=[],labels=[];
  const draw=valleyEast({scene,eco,places,add:(...args)=>pieces.push(args),addLabel:(...args)=>labels.push(args)});
  return {scene,draw,pieces,labels};
}

function box(x1,y1,z1,x2,y2,z2){
  return new T.Box3(new T.Vector3(x1,y1,z1),new T.Vector3(x2,y2,z2));
}

function lanes(x){
  const paths=[
    box(-12.5,.1,-76,12.5,24,-47),
    box(-3,.1,-90,3,24,-76),
    box(-16.5,.1,-63.5,16.5,24,-56.5),
    box(-16.5,.1,-94,16.5,24,-88.5)
  ];
  if(x===54)paths.push(box(-4.23,.1,-47,4.23,24,-40));
  return paths;
}

test('east fields leave the aqueduct, transverse road and all three scans unobstructed through a full animation',()=>{
  const tri=new T.Triangle(),swept=new T.Box3(),extent=new T.Vector3();
  for(const eco of [true,false]){
    const {scene,pieces,labels}=setup(eco);
    for(const [i,place] of places.entries()){
      const {x}=place,paths=lanes(x),root=scene.children[i];
      assert.equal(root.position.x,x);
      const {index,attributes:{position,finish}}=root.children[0].geometry;
      const channels=new Set();
      for(let j=0;j<index.count;j+=3){
        const channel=finish.getW(index.getX(j));
        channels.add(channel);
        tri.a.fromBufferAttribute(position,index.getX(j));
        tri.b.fromBufferAttribute(position,index.getX(j+1));
        tri.c.fromBufferAttribute(position,index.getX(j+2));
        assert.ok(tri.getArea()>1e-8);
        if(Math.max(tri.a.y,tri.b.y,tri.c.y)<.1)continue;
        if(channel===3||channel===9||channel>=16){
          // Full swept bounds, independent of how fast or in which
          // direction the wind turns the blades or bends the stems.
          swept.makeEmpty();
          for(const p of [tri.a,tri.b,tri.c]){
            if(channel>=16){
              const x=channel<32?-8.98:9.18,y=channel<32?7.88:6.45;
              const r=Math.hypot(p.x-x,p.y-y);
              swept.expandByPoint(extent.set(x-r,y-r,p.z));
              swept.expandByPoint(extent.set(x+r,y+r,p.z));
            }else{
              const sway=1.39*Math.max(0,channel===9?p.y:.062*(p.y-2));
              swept.expandByPoint(extent.set(p.x-.24*sway,p.y,p.z-.09*sway));
              swept.expandByPoint(extent.set(p.x+.24*sway,p.y,p.z+.09*sway));
            }
          }
          for(const path of paths)assert.ok(!path.intersectsBox(swept),place.title+' · moving part '+channel);
        }else for(const path of paths)assert.ok(!path.intersectsTriangle(tri),place.title);
      }
      for(const id of [[10,16,32,9],[10,8,3],[10,12,13]][i])assert.ok(channels.has(id));
      const signs=labels.filter(([px])=>Math.abs(px-x)<12);
      assert.equal(signs.length,2);
      for(const [px,y,z,w,h,text,color] of signs){
        assert.equal(text,place.title.toUpperCase());
        assert.equal(color,place.hue);
        const sign=box(px-x-w/2,y-h/2,z,px-x+w/2,y+h/2,z);
        assert.ok(paths.every(path=>!path.intersectsBox(sign)));
      }
      for(const [shape,px,y,z,w,h,d] of pieces){
        if(Math.abs(px-x)>16)continue;
        const k=shape==='box'?.5:1;
        const piece=box(px-x-k*w,y-k*h,z-k*d,px-x+k*w,y+k*h,z+k*d);
        assert.ok(paths.every(path=>!path.intersectsBox(piece)));
      }
    }
  }
});

test('one opaque relief, one instanced garden and one close particle pass fit the mobile and desktop budgets',()=>{
  for(const eco of [true,false]){
    const {scene,draw,pieces}=setup(eco);
    assert.ok(sceneBytes(scene)<(eco?700:1000)*1024);
    assert.equal(scene.children.length,places.length);
    assert.ok(pieces.length<=78);
    const eye=new T.Vector3();
    for(const group of scene.children){
      assert.equal(group.children.length,3);
      const [land,dust,foliage]=group.children;
      assert.ok(land.isMesh&&!land.material.transparent&&dust.isPoints&&!dust.material.depthWrite);
      draw(0,eye.set(group.position.x,2,-64),0,new Set());
      const geometry=land.geometry;
      assert.ok(group.visible&&dust.visible&&foliage.visible);
      const leaves=foliage.geometry;
      assert.ok(leaves.isInstancedBufferGeometry&&foliage.frustumCulled&&!foliage.material.transparent);
      assert.equal(leaves.instanceCount,leaves.attributes.anchor.count);
      assert.ok(leaves.instanceCount<=(eco?850:1900));
      assert.ok(leaves.instanceCount*2+geometry.index.count/3<=(eco?5700:9200));
      assert.equal(geometry.drawRange.count,geometry.index.count);
      assert.ok(geometry.index.count/3<=(eco?4600:7000));
      assert.ok(dust.geometry.attributes.position.count<=(eco?52:126));
      for(const {geometry:g} of group.children){
        for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
        if(g.index)assert.ok(g.index.array.every(v=>v<g.attributes.position.count));
      }
      draw(1,eye.set(0,2,0),0,new Set());
      assert.ok(group.visible&&!dust.visible);
      assert.ok(!foliage.visible||leaves.instanceCount<=200);
      assert.ok(geometry.drawRange.count<geometry.index.count*.75);
      assert.ok(geometry.drawRange.count/3<=(eco?2900:3500));
      draw(1,eye.set(-170,3,12),0,new Set());
      assert.ok(!group.visible);
    }
  }
});

test('seal lamps follow completed trials per passcode, including a frozen scene clock',()=>{
  const {scene,draw}=setup(false);
  const [a,b,c]=places;
  const eye=new T.Vector3(b.x,3,-61.5);
  const state={seals:[...a.steps,...b.steps.slice(0,2)]};
  function check(t,night,progress){
    draw(t,eye,night,litSeals(state));
    for(const [i,group] of scene.children.entries()){
      const [land,dust]=group.children;
      assert.ok(group.visible&&dust.visible);
      assert.equal(land.material.uniforms.night.value,night);
      for(const mesh of [land,dust]){
        assert.equal(mesh.material.uniforms.time.value,t);
        assert.equal(mesh.material.uniforms.ready.value,progress[i]);
      }
    }
  }
  check(0,0,[1,0,0]);
  state.seals.push(...c.steps);
  check(0,.5,[1,0,1]);
  state.seals.push(b.steps[2]);
  check(4.5,1,[1,1,1]);
});


test('wind-driven vegetation stays outside the walkable paths including the tips of every branch',()=>{
  const edge=new T.Vector3(),swept=new T.Box3();
  for(const eco of [true,false]){
    const {scene,draw}=setup(eco);
    for(const group of scene.children){
      const paths=lanes(group.position.x),mesh=group.children[2];
      const {anchor,span,tone}=mesh.geometry.attributes;
      assert.ok([anchor,span,tone].every(a=>a.isInstancedBufferAttribute&&a.count===anchor.count));
      for(let i=0;i<anchor.count;i++){
        const x=anchor.getX(i),y=anchor.getY(i),z=anchor.getZ(i);
        const w=span.getX(i),h=span.getY(i),a=span.getZ(i),tilt=span.getW(i);
        const s=Math.sin(a),c=Math.cos(a),gust=1.45*Math.min(h,1.72);
        assert.ok(w>0&&h>0);
        swept.makeEmpty();
        for(const tip of [0,1])for(const side of [-.5,.5])for(const wind of [-gust,gust]){
          const d=tip*h*Math.sin(tilt);
          swept.expandByPoint(edge.set(x+c*w*side-s*d+.034*wind*tip,y+tip*h*Math.cos(tilt),
            z+s*w*side+c*d+.012*wind*tip));
          assert.ok(mesh.geometry.boundingSphere.containsPoint(edge));
        }
        assert.ok(paths.every(path=>!path.intersectsBox(swept)),group.name+' · '+i);
      }
      const still=anchor.version;
      const eye=new T.Vector3(group.position.x,2,-64);
      for(const t of [0,0,9.42]){
        draw(t,eye,.79,new Set());
        assert.equal(mesh.material.uniforms.time.value,t);
        assert.equal(mesh.material.uniforms.night.value,.79);
        assert.equal(anchor.version,still);
      }
    }
  }
});
