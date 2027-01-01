import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { tank,lagoon } from '../src/content/StarAquarium.js';
import { marine } from '../src/ui/StarMarine.js';
import { rayPoint } from '../src/ui/StarMarineLife.js';
import { breach,sprayOrigin } from '../src/ui/StarMarineOrca.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(eco){
  const scene=new T.Scene(),update=marine(scene,eco);
  const root=scene.children[0];
  const get=label=>root.getObjectByName(label);
  return {root,update,get};
}
const {lerp,smoothstep}=T.MathUtils;

test('a distant stadium allocates no animal geometry, and wakes at the correct reduced-motion pose',()=>{
  for(const eco of [true,false]){
    const {root,update,get}=setup(eco);
    update(0,{near:false,show:3.3});
    update(5,{distance:80});
    assert.equal(root.visible,false);
    assert.equal(root.children.length,0);
    update(6,{distance:32});
    assert.equal(root.children.length,1);
    update(7,{distance:30,reduced:true});
    const yellow=get('Chirurgiens jaunes');
    assert.equal(yellow.visible,false);
    update(9,{distance:26,reduced:true});
    assert.equal(yellow.visible,true);
    const ray=get('Raies léopards');
    assert.equal(ray.visible,!eco);
    update(11,{distance:16,reduced:true});
    assert.equal(ray.visible,true);
    const p=new T.Matrix4();
    for(const school of [yellow,ray,get('Banc du grand bassin')]){
      for(let i=0;i<school.count;i++){
        school.getMatrixAt(i,p);
        assert.ok(p.elements[13]>.31);
      }
    }
    const version=yellow.instanceMatrix.version;
    update(54,{distance:16,reduced:true});
    assert.equal(yellow.instanceMatrix.version,version);
    assert.equal(get('Orque').material.uniforms.seconds.value,0);
    assert.equal(get('Souffle et embruns'),undefined);
    update(89,{distance:65});
    assert.equal(root.visible,false);
    assert.equal(yellow.instanceMatrix.version,version);
    update(91,{distance:16,reduced:true});
    assert.equal(root.visible,true);
    assert.equal(yellow.instanceMatrix.version,version);
  }
});

test('both breaths emerge from the moving blowhole, with a ballistic apex and continuous surface crossings',()=>{
  const delta=.0001;
  for(const t of [2.35,4.25]){
    const a=breach(t-delta),b=breach(t+delta);
    assert.ok(Math.abs((b.y-a.y)/(2*delta)+9.81*(t-3.3))<.003);
    assert.ok(Math.abs((b.x-a.x)/(2*delta)-3.74)<.003);
    assert.ok(Math.abs((b.pitch-a.pitch)/(2*delta)+.425)<.004);
  }
  assert.ok(Math.abs(breach(3.3).x)<1e-8);
  assert.ok(Math.abs(breach(3.3).y-4.4267625)<1e-6);
  for(const t of [2.47,2.7,3.3,3.84,4.13]){
    const acceleration=(breach(t-delta).y+breach(t+delta).y-2*breach(t).y)/(delta**2);
    assert.ok(Math.abs(acceleration+9.81)<1e-5);
  }
  const p=new T.Vector3();
  for(const t of [.588,.734,.819,6.254,6.342,6.485]){
    sprayOrigin(t,'blow',p);
    assert.ok(p.y>0&&p.y<.2);
  }
  const {update,get}=setup(false);
  update(9,{show:.653});
  const {origin}=get('Souffle et embruns').geometry.attributes;
  const seen=new Set();
  for(let i=0;i<origin.count;i++){
    const t=origin.getW(i);
    if(!(t<.82||t>6.25))continue;
    sprayOrigin(t,'blow',p);
    assert.ok(p.distanceTo(new T.Vector3().fromBufferAttribute(origin,i))<.00001);
    seen.add(t<1?'first':'second');
  }
  assert.equal(seen.size,2);
});

// Replay the shader's station interpolation at the actual mesh vertices.
// A rigid bounding box misses both the fluke stroke and the folded fins.
function swimmer(mesh){
  const {position,section}=mesh.geometry.attributes;
  const {spine:{value:path},fold:{value:fold}}=mesh.material.uniforms;
  const v=new T.Vector3();
  return function sample(){
    mesh.updateMatrix();
    let floor=Infinity,top=-Infinity,edge=0;
    for(let i=0;i<position.count;i++){
      const part=section.getX(i),k=section.getY(i),j=Math.floor(k),n=j*4,t=k-j;
      const x=lerp(path[n],path[n+4],t),y=lerp(path[n+1],path[n+5],t);
      const u=lerp(path[n+2],path[n+6],t),w=lerp(path[n+3],path[n+7],t);
      v.fromBufferAttribute(position,i);
      v.x-=(k-14)*.2;
      if(part===2){
        const s=Math.sign(v.z),a=s*fold.x*smoothstep(Math.abs(v.z),.35,1.24);
        const b=v.y+.2,c=v.z-s*.385;
        v.y=-.2+b*Math.cos(a)-c*Math.sin(a);
        v.z=s*.385+c*Math.cos(a)+b*Math.sin(a);
      }else if(part===3)v.y+=v.z*v.z*fold.y;
      v.set(x+v.x*u-v.y*w,y+v.y*u+v.x*w,v.z).applyMatrix4(mesh.matrix);
      const d=((v.x-tank.x)/tank.rx)**2+((v.z-tank.z)/tank.rz)**2;
      edge=Math.max(edge,d);
      floor=Math.min(floor,v.y);
      top=Math.max(top,v.y);
    }
    return {floor,top,edge};
  };
}

test('the swimming arc, flukes, pectorals and diving snout all remain inside the glass above the sand',()=>{
  for(const eco of [true,false]){
    const {update,get}=setup(eco);
    update(0);
    const sample=swimmer(get('Orque'));
    for(const show of [false,true]){
      for(let i=0;i<=120;i++){
        const t=i*(show?8:15.9)/120;
        update(t,{show:show?t:null});
        const {floor,top,edge}=sample();
        assert.ok(edge<.951,edge);
        assert.ok(floor>tank.floor+.153,floor);
        assert.ok(top<8.93,top);
        if(show&&Math.abs(t-3.3)<.2)assert.ok(floor>tank.surface+2.35);
      }
    }
  }
});

test('numbered poses can be scrubbed in either direction under reduced motion',()=>{
  const {update,get}=setup(false);
  function pose(t){
    update(16,{show:t,night:.75,reduced:true});
    const animal=get('Orque');
    const {uniforms}=animal.material;
    assert.equal(uniforms.night.value,.75);
    assert.equal(get('Coraux et laminaires').material.uniforms.t.value,t);
    assert.equal(get('Raies léopards').material.uniforms.t.value,t);
    const wave=get('Vagues de surface');
    return [animal.position.toArray(),animal.quaternion.toArray(),Array.from(uniforms.spine.value),
      Array.from(get('Raies léopards').instanceMatrix.array),wave.visible,
      {...wave.geometry.drawRange},...get('Ombres sur le sable').geometry.attributes.frame.array];
  }
  const a=pose(.7),b=pose(3.3),c=pose(4.46);
  assert.notDeepEqual(a,b);
  assert.notDeepEqual(c,b);
  update(64,{show:null});
  assert.equal(get('Vagues de surface').visible,false);
  assert.equal(get('Souffle et embruns').visible,false);
  assert.deepEqual(pose(4.46),c);
  assert.deepEqual(pose(.7),a);
  assert.deepEqual(pose(3.3),b);
  update(64,{show:NaN});
  assert.equal(get('Souffle et embruns').visible,false);
  assert.equal(get('Orque').material.uniforms.seconds.value,64);
});

test('both reefs stay within the acrylic even at maximum kelp sway, and schools do not stack',()=>{
  for(const eco of [false,true]){
    const {update,get}=setup(eco);
    update(0);
    const {position,pigment}=get('Coraux et laminaires').geometry.attributes;
    for(let i=0;i<position.count;i++){
      const pool=position.getZ(i)>26?tank:lagoon;
      const bend=Math.max(0,pigment.getW(i)-3)/250;
      const x=(Math.abs(position.getX(i)-pool.x)+.094*bend)/pool.rx;
      const z=(Math.abs(position.getZ(i)-pool.z)+.029*bend)/pool.rz;
      assert.ok(x*x+z*z<.976);
      assert.ok(position.getY(i)<pool.surface-.4);
    }
    const yellow=get('Chirurgiens jaunes'),fish=get('Banc du grand bassin'),rays=get('Raies léopards');
    assert.equal(yellow.geometry,fish.geometry);
    assert.equal(yellow.count+fish.count,eco?35:52);
    assert.equal(rays.count,eco?1:2);
    const matrix=new T.Matrix4();
    for(let i=0;i<=180;i++){
      update(.313*i);
      for(const school of [yellow,fish,rays]){
        const pool=school===yellow?lagoon:tank;
        const positions=[];
        for(let j=0;j<school.count;j++){
          school.getMatrixAt(j,matrix);
          const p=new T.Vector3().setFromMatrixPosition(matrix);
          if(school===rays){
            const target=rayPoint(.313*i,j);
            assert.ok(target.distanceTo(p.clone().add(school.position))<1e-5);
          }
          assert.ok(Math.hypot(p.x/pool.rx,p.z/pool.rz)<.948);
          assert.ok(p.y>pool.floor+.281&&p.y<pool.surface-.28);
          for(const q of positions)assert.ok(p.distanceToSquared(q)>(school===rays?1.7:.031));
          positions.push(p);
        }
      }
    }
  }
});

test('each tank group is batched, with capped memory, triangles and no draw far from the tanks',()=>{
  for(const eco of [true,false]){
    const {root,update,get}=setup(eco);
    update(0,{show:4.56});
    const bytes=sceneBytes(root);
    assert.ok(bytes<(eco?210:710)*1024,bytes);
    assert.equal(root.children.length,8);
    const tri=new T.Triangle();
    for(const mesh of root.children){
      const {geometry:g}=mesh;
      assert.equal(g.groups.length,0);
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      if(g.attributes.normal)for(let k=0;k<g.index.count;k+=3){
        tri.setFromAttributeAndIndices(g.attributes.position,g.index.getX(k),g.index.getX(k+1),g.index.getX(k+2));
        assert.ok(tri.getArea()>1e-10,mesh.name);
      }
    }
    let peak=0;
    for(let frame=0;frame<=160;frame++){
      update(frame,{show:frame/20});
      let triangles=0;
      root.traverseVisible(mesh=>{
        if(!mesh.geometry)return;
        const {index,drawRange,instanceCount}=mesh.geometry;
        triangles+=Math.min(index.count,drawRange.count)/3*(instanceCount??mesh.count??1);
      });
      peak=Math.max(peak,triangles);
    }
    assert.ok(peak<(eco?13800:49000),peak);
    assert.equal(sceneBytes(root),bytes);
    assert.equal(get('Orque').material.transparent,false);
    for(const name of ['Vagues de surface','Souffle et embruns']){
      const mesh=get(name);
      assert.equal(mesh.material.depthWrite,false);
      assert.ok(mesh.renderOrder>0&&mesh.renderOrder<4);
    }
    update(11,{near:false});
    let calls=0;
    root.traverseVisible(o=>{if(o.isMesh)calls++;});
    assert.equal(calls,0);
  }
});
