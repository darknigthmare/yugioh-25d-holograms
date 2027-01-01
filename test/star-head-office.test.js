import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { railStops,transitDuration } from '../src/content/StarTransit.js';
import { freshCircuit } from '../src/content/StarCircuit.js';
import { flightScene,flightPath } from '../src/ui/StarAirship.js';
import { createHeadOffice } from '../src/ui/StarHeadOffice.js';
import { plinths } from '../src/ui/StarHeadOfficeDragons.js';
import { screen,plinth } from '../src/ui/StarHeadOfficeMaterial.js';
import { officePass } from '../src/ui/StarCityRoutes.js';
import { expressTrain } from '../src/ui/StarRailService.js';
import { cameraView,movePhoto,viewpoints } from '../src/ui/StarCamera.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(eco){
  const scene=new T.Scene();
  const controller=createHeadOffice(scene,eco);
  const [tower,statues]=scene.children;
  return {scene,controller,tower,statues};
}

function triangles(mesh,check){
  const {index,attributes:{position}}=mesh.geometry;
  const triangle=new T.Triangle();
  for(let i=0;i<index.count;i+=3){
    triangle.a.fromBufferAttribute(position,index.getX(i)).applyMatrix4(mesh.matrixWorld);
    triangle.b.fromBufferAttribute(position,index.getX(i+1)).applyMatrix4(mesh.matrixWorld);
    triangle.c.fromBufferAttribute(position,index.getX(i+2)).applyMatrix4(mesh.matrixWorld);
    check(triangle);
  }
}

const sun=new T.Vector3(.5,.4,-.78).normalize();

test('the office, helipad and three castings fit two draws at all distances',()=>{
  for(const eco of [true,false]){
    const {scene,controller,tower,statues}=setup(eco);
    const bytes=sceneBytes(scene);
    assert.ok(bytes<(eco?330:580)*1024,bytes);
    assert.equal(scene.children.length,2);
    assert.ok(tower.isMesh&&statues.isInstancedMesh);
    assert.equal(statues.count,3);
    const {uniforms}=tower.material;
    assert.equal(statues.material.uniforms,uniforms);
    const v=new T.Vector3();
    for(const mesh of [tower,statues]){
      const {geometry:g}=mesh;
      const {normal,position,finish}=g.attributes;
      assert.equal(normal.count,position.count);
      assert.equal(finish.count,position.count);
      assert.equal(g.groups.length,0);
      assert.ok(g.index.array instanceof Uint16Array);
      assert.ok(g.index.array.every(i=>i<position.count));
      assert.ok(position.array.every(Number.isFinite));
      for(let i=0;i<normal.count;i++){
        assert.ok(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.01);
      }
      triangles(mesh,t=>assert.ok(t.getArea()>1e-8));
    }
    const angles=new Set();
    for(const d of [14,51,116]){
      const eye=statues.boundingSphere.center.clone().add(new T.Vector3(0,0,d));
      controller.update(7,eye,.63,true,sun,false);
      const n=tower.geometry.drawRange.count/3+statues.geometry.drawRange.count;
      assert.ok(n<(eco?14000:29000),n);
      if(d===116)assert.ok(n<(eco?9200:10900),n);
      angles.add(statues.geometry.drawRange.start);
      assert.equal(uniforms.clock.value,7);
      assert.equal(uniforms.dusk.value,.63);
      assert.equal(uniforms.wet.value,1);
      assert.deepEqual(uniforms.sun.value,sun);
    }
    assert.equal(angles.size,eco?2:3);
    controller.update(13,v,0,false,sun,true);
    assert.equal(uniforms.clock.value,0);
    assert.equal(uniforms.wet.value,0);
    assert.equal(sceneBytes(scene),bytes);
    controller.dispose();
    assert.ok(scene.children.every(mesh=>!mesh.visible));
  }
});

test('both feet of each casting touch the corresponding base through every LOD',()=>{
  for(const eco of [true,false]){
    const {tower,statues}=setup(eco);
    const m=new T.Matrix4(),p=new T.Vector3(),base=tower.geometry.attributes;
    const {attributes:{position},index,userData:{ranges}}=statues.geometry;
    const centres=[];
    for(let i=0;i<base.position.count;i++){
      if(base.finish.getW(i)===plinth)centres.push(new T.Vector3().fromBufferAttribute(base.position,i));
    }
    for(const [j,{x,y,z,angle}] of plinths.entries()){
      statues.getMatrixAt(j,m);
      const origin=new T.Vector3().setFromMatrixPosition(m);
      assert.ok(centres.some(v=>v.distanceTo(origin)<1e-4));
      assert.ok(origin.distanceTo(new T.Vector3(x,y,z))<1e-4);
      assert.ok(Math.abs(Math.atan2(m.elements[8],m.elements[10])-angle)<1e-5);
      for(const [start,count] of ranges){
        const feet=[Infinity,Infinity];
        let top=-Infinity;
        for(let i=start;i<start+count;i++){
          p.fromBufferAttribute(position,index.getX(i));
          const side=Number(p.x>0);
          p.applyMatrix4(m);
          feet[side]=Math.min(feet[side],p.y);
          top=Math.max(top,p.y);
          // Keep the wings clear of the glass wall and the lift canopies.
          assert.ok(p.z> -25.585+(p.y-18.214)*.059+.17);
          if(Math.abs(p.x-32.73)<4.126&&p.y<22.79)assert.ok(p.z> -24.409);
        }
        assert.ok(feet.every(h=>Math.abs(h-y)<1e-4)&&top-y>6.25);
      }
    }
  }
});

test('simultaneous venue and photo cameras share only the immutable casting data',()=>{
  const {statues,controller}=setup(false);
  controller.update(1,new T.Vector3(-120,3,14),0,false,sun,false);
  const photo=setup(false),g=statues.geometry,h=photo.statues.geometry;
  assert.notEqual(g,h);
  assert.notEqual(g.drawRange.start,h.drawRange.start);
  assert.notEqual(statues.material,photo.statues.material);
  assert.notEqual(statues.instanceMatrix.array,photo.statues.instanceMatrix.array);
  assert.equal(g.index.array,h.index.array);
  assert.notEqual(g.index,h.index);
  for(const [name,a] of Object.entries(g.attributes)){
    const b=h.attributes[name];
    assert.notEqual(a,b);
    assert.equal(a.array,b.array);
  }
  controller.dispose();
  g.dispose();
  assert.ok(photo.statues.visible);
  assert.ok(h.index.count>0);
});

const box=(x,y,z,u,h,d)=>new T.Box3(new T.Vector3(x,y,z),new T.Vector3(u,h,d));

test('the road, tunnel, railway, footpath and landing surface remain clear',()=>{
  for(const eco of [false,true]){
    const {tower}=setup(eco);
    const passage=[
      box(18,6.53,-18.611,47,10.458,-13.7),
      box(29.189,6.65,-28.448,47,10.834,-20.221),
      box(23.16,6.617,-28.13,29.24,10.26,-20.48),
      box(46.43,.2,-45.22,61.93,6.321,-28.7),
      box(18,.12,-13.7,47,5.451,6.1),
      box(27.71,56.32,-33.95,37.75,69,-23.953)
    ];
    triangles(tower,t=>assert.ok(!passage.some(bound=>bound.intersectsTriangle(t))));
  }
});

test('the four propellers clear the setback across the complete 164 s airship orbit',()=>{
  const {tower}=setup(false);
  const city=box(19.9,38,-36.05,45.55,60,-16.5);
  const recess=box(19.9,42,-33.779,45.55,47.5,-16.5);
  const behind=box(19,38,-78,46,61,city.min.z);
  const notch=box(19,42,-78,46,47.5,recess.min.z);
  triangles(tower,t=>assert.ok(!behind.intersectsTriangle(t)&&!notch.intersectsTriangle(t)));
  const air=flightScene(new T.Scene(),freshCircuit(),false,false,[]);
  const origin=new T.Vector3(),m=new T.Matrix4(),bound=new OBB();
  air.light(0,0,sun,origin);
  air.root.updateMatrixWorld(true);
  // Two conservative boxes, verified against the actual meshes. The fan
  // housing is the widest part, with blades that spin inside the rim.
  const body=box(-8,-3.39,-30.18,8,21.73,30.18);
  const fans=box(-11.39,-.63,-8.51,11.39,2.88,8.51);
  const contains=(box,t)=>box.containsPoint(t.a)&&box.containsPoint(t.b)&&box.containsPoint(t.c);
  air.root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(!mesh.isInstancedMesh){
      triangles(mesh,t=>assert.ok(contains(body,t)||contains(fans,t)));
      return;
    }
    const v=new T.Vector3();
    const length=mesh.geometry.attributes.position;
    let r=0;
    for(let i=0;i<length.count;i++)r=Math.max(r,v.fromBufferAttribute(length,i).length());
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      v.setFromMatrixPosition(m);
      assert.ok(Math.abs(v.x)+r<fans.max.x&&Math.abs(v.z)+.06<fans.max.z);
      assert.ok(v.y+r<fans.max.y&&v.y-r>fans.min.y);
    }
  });
  let close=0;
  for(let i=0;i<1640;i++){
    const yaw=flightPath(i/10,origin);
    m.makeRotationY(yaw).setPosition(origin);
    assert.ok(!bound.fromBox3(body).applyMatrix4(m).intersectsBox3(city));
    bound.fromBox3(fans).applyMatrix4(m);
    if(bound.intersectsBox3(city)){
      close++;
      assert.ok(bound.center.y-bound.halfSize.y>recess.min.y);
      assert.ok(bound.center.y+bound.halfSize.y<recess.max.y);
      assert.ok(!bound.intersectsBox3(recess));
    }
  }
  assert.ok(close>0);
});

function landmarks({tower,statues}){
  const vertices=[];
  const {position,finish}=tower.geometry.attributes;
  for(let i=0;i<position.count;i++){
    if(finish.getW(i)===screen&&position.getZ(i)>-17){
      vertices.push(new T.Vector3().fromBufferAttribute(position,i));
    }
  }
  assert.equal(vertices.length,4);
  const m=new T.Matrix4(),p=statues.geometry.attributes.position;
  for(let i=0;i<statues.count;i++){
    statues.getMatrixAt(i,m);
    for(let j=0;j<p.count;j++)vertices.push(new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(m));
  }
  return vertices;
}

function visible(camera,eye,aim,vertices){
  camera.position.copy(eye);
  camera.lookAt(aim);
  camera.updateMatrixWorld();
  const p=new T.Vector3();
  return vertices.every(v=>{
    p.copy(v).project(camera);
    return Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1;
  });
}

test('office photo frames all three statues and the full sign, including square tablets',()=>{
  assert.equal(viewpoints.filter(([id])=>id==='office').length,1);
  const vertices=landmarks(setup(false));
  const eye=new T.Vector3(),aim=eye.clone();
  for(const aspect of [.36,.4,.46,.74,.84,.85,.86,1,1.109,1.111,1.3,1.777,2.4]){
    const camera=new T.PerspectiveCamera(57,aspect,.1,440);
    assert.ok(cameraView('office',eye,aim,aspect<.85,aspect));
    movePhoto(camera,0,0,aspect,1);
    assert.ok(visible(camera,eye,aim,vertices),aspect);
  }
});

test('one shot on each of 12 direct trips over the viaduct, no detour on the 8 others',()=>{
  const vertices=landmarks(setup(true));
  const eye=new T.Vector3(),aim=eye.clone();
  let passes=0,total=0;
  for(const [from,a] of railStops.entries())for(const [to,b] of railStops.entries()){
    if(from===to)continue;
    total++;
    const ride={from,to},times=[];
    for(let i=0;i<=1200;i++){
      const t=transitDuration*i/1200;
      if(officePass(ride,t,false,eye,aim))times.push(t);
    }
    const crosses=(a.station.x-32.73)*(b.station.x-32.73)<0;
    assert.equal(times.length>0,crosses);
    if(!crosses)continue;
    passes++;
    assert.ok(Math.abs(times.length*transitDuration/1200-1.368)<.006);
    assert.ok(times.at(-1)-times[0]<1.369);
    const angles=[times[0],times[Math.floor(times.length/2)],times.at(-1)];
    for(const aspect of [.37,.44,.69,.84,1,1.44,2.39]){
      const phone=aspect<.84;
      const camera=new T.PerspectiveCamera(phone?65:57,aspect,.1,440);
      for(const t of angles){
        assert.ok(officePass(ride,t,phone,eye,aim,aspect));
        assert.ok(visible(camera,eye,aim,vertices),aspect);
        const pose=expressTrain(ride,t);
        assert.equal(pose.open,0);
        assert.equal(pose.dir,Math.sign(b.station.x-a.station.x));
      }
    }
  }
  assert.equal(total,20);
  assert.equal(passes,12);
});
