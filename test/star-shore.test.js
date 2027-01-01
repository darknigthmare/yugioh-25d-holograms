import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { harbourSky } from '../src/ui/StarHorizon.js';
import { cameraView } from '../src/ui/StarCamera.js';
import { flightPath } from '../src/ui/StarAirship.js';
import { campaignResources } from '../src/ui/CampaignResources.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const cell=new T.Box3(v(-.5,-.5,-.5),v(.5,.5,.5));

function shore(eco){
  const scene=new T.Scene(),sky=harbourSky(scene,eco);
  const mesh=scene.getObjectByName('Far shore');
  assert.ok(mesh?.isInstancedMesh);
  assert.equal(scene.children.filter(o=>o.name===mesh.name).length,1);
  assert.equal(mesh.material.uniforms.noiseMap.value,sky.noise);
  assert.equal(mesh.material.uniforms.lightDir.value,sky.sun);
  assert.equal(mesh.material.defines.ECO,eco);
  assert.ok(mesh.geometry.index.count<=(eco?12:24)*3);
  assert.equal(mesh.castShadow,false);
  const close=campaignResources({domElement:new EventTarget(),dispose(){},
    getContext:()=>({isContextLost:()=>true})},scene,null,sky);
  return {mesh,sky,close};
}

// Take the union of close views. Small objects such as the hanging signs
// have short draw distances and would be absent from a single aerial shot.
function survey(sky,mesh,stations){
  const view=new T.OrthographicCamera(-520,520,520,-520,.1,355);
  view.up.set(0,0,-1);
  const items=new Map(),matrix=new T.Matrix4(),color=new T.Color();
  for(const [x,z,height=75] of stations){
    view.position.set(x,height,z);
    view.lookAt(x,0,z);
    sky.update(0,view,0,false);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const key=matrix.elements.join(',');
      if(items.has(key))continue;
      mesh.getColorAt(i,color);
      const box=cell.clone().applyMatrix4(matrix);
      const {x,y,z}=box.getCenter(v());
      const {x:w,y:h,z:d}=box.getSize(v());
      assert.ok([x,y,z,w,h,d,...color.toArray()].every(Number.isFinite));
      assert.ok(Math.min(w,h,d)>0);
      items.set(key,{box,x,y,z,w,h,d,red:color.r%1,green:color.g});
    }
  }
  return [...items.values()];
}

function checkGround(rows,eco){
  assert.ok(rows.length<(eco?1400:3700));
  const houses=rows.filter(({box,w,h,d})=>Math.abs(box.min.y-.856)<.001&&h>2.69&&Math.min(w,d)>3);
  assert.ok(houses.length>=(eco?220:260));
  // These are the hotel plots of the neighbouring Downtown module.
  const lots=[];
  for(const s of [-1,1])for(const [x,z,w,d] of [[162,-22.3,13.1,12.7],[169,28.6,15.64,9.41],
    [185,-9,14.5,16],[188,13,15.6,11.6]]){
    lots.push(new T.Box3().setFromCenterAndSize(v(x*s,7,z),v(w,18,d)));
  }
  for(const {box,x,z} of houses){
    assert.ok(!lots.some(other=>other.intersectsBox(box)),`Overlapping plot at ${x}, ${z}`);
    lots.push(box);
  }
}

function checkSupports(rows){
  // Conservative support check including suspended shop lights, masts
  // and roof plant. Grow from below sea level, never from another roof.
  const rooted=[],loose=new Set();
  for(const {box} of rows){
    if(box.min.y< -1.24)rooted.push(box);
    else loose.add(box.clone().expandByScalar(.0001));
  }
  for(const support of rooted)for(const obj of loose)if(support.intersectsBox(obj)){
    loose.delete(obj);
    rooted.push(obj);
  }
  assert.equal(loose.size,0);
}

function checkChannel(rows){
  for(const [x,z,width,depth] of [[51,-179,40,122],[-58,151,52,108]]){
    const channel=new T.Box3().setFromCenterAndSize(v(x,36,z),v(width,80,depth));
    assert.ok(!rows.some(({box})=>channel.intersectsBox(box)));
  }
  const signals=rows.filter(({w,h,d,y})=>Math.abs(w-1.36)+Math.abs(d-1.36)+
    Math.abs(h-1.21)+Math.abs(y-5.935)<.001);
  assert.equal(signals.length,4);
  for(const [x,z,red] of [[26.7,-140.46,false],[75.3,-140.46,true],[-88.3,116.46,true],[-27.7,116.46,false]]){
    const lamp=signals.find(o=>Math.hypot(o.x-x,o.z-z)<.001);
    assert.ok(lamp);
    assert.equal(lamp.red>lamp.green,red);
  }
  // Keep the central 85% of both camera views clear all the way to
  // the island, not just the line of sight to the top of the tower.
  for(const portrait of [false,true]){
    const camera=new T.PerspectiveCamera(portrait?65:57,portrait?.46:16/9,.08,355);
    const target=v();
    assert.ok(cameraView('tower',camera.position,target,portrait,camera.aspect));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const vp=new T.Matrix4().makeScale(1/.85,1/.85,1)
      .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const frame=new T.Frustum().setFromProjectionMatrix(vp);
    assert.ok(!rows.some(({box})=>frame.intersectsBox(box)));
  }
}

function checkFlight(rows){
  // Follow the gondola with a conservative 20 × 32 × 56 m volume.
  // Include all floors, rooftop structures and tips of the antennas.
  const ship=new T.Box3(v(-10,-5,-28),v(10,27,28));
  const eye=v(),matrix=new T.Matrix4(),bounds=new T.Box3();
  for(let t=0;t<164;t++){
    const yaw=flightPath(t,eye);
    matrix.makeRotationY(yaw).setPosition(eye);
    bounds.copy(ship).applyMatrix4(matrix);
    assert.ok(!rows.some(({box})=>bounds.intersectsBox(box)),`Ship obstruction at t=${t}`);
  }
}

for(const eco of [false,true]){
  const mode=eco?'Eco':'Standard';
  test('Far shore · '+mode+' · anchored buildings, clear plots, channels and tower',()=>{
    const {mesh,sky,close}=shore(eco);
    const stations=[-159,-60,45,144].flatMap(x=>[-175,-42,48,162].map(z=>[x,z]));
    const rows=survey(sky,mesh,stations);
    checkGround(rows,eco);
    checkSupports(rows);
    checkChannel(rows);
    checkFlight(rows);
    // At the draw distance cutoff a solitary penthouse or antenna
    // used to remain in view after its lobby had already disappeared.
    for(const eye of [[51,-229],[51,-258,153],[-109,-12],[88,-58]]){
      checkSupports(survey(sky,mesh,[eye]));
    }
    close();
  });

  test('Far shore · '+mode+' · bounded airship pass, stable uploads and resource ownership',()=>{
    const {mesh,sky,close}=shore(eco);
    const camera=new T.PerspectiveCamera(57,16/9,.08,355);
    const eye=v(),target=v(),up=v(0,1,0);
    for(let t=0;t<164;t++){
      const angle=flightPath(t,eye);
      camera.position.set(0,1.832,8.35).applyAxisAngle(up,angle).add(eye);
      camera.lookAt(target.set(0,1.41,-2.62).applyAxisAngle(up,angle).add(eye));
      sky.update(t,camera,0,false);
      assert.ok(mesh.visible&&mesh.count>0);
      assert.ok(mesh.count*mesh.geometry.index.count/3<=(eco?5100:15000));
    }
    const version=mesh.instanceMatrix.version,count=mesh.count;
    sky.update(177,camera,.4,true,.45);
    assert.equal(mesh.visible,false);
    sky.update(178,camera,.7,false,.67);
    assert.equal(mesh.visible,true);
    assert.equal(mesh.count,count);
    assert.equal(mesh.instanceMatrix.version,version);
    assert.equal(mesh.material.uniforms.rain.value,.67);
    assert.equal(mesh.material.uniforms.night.value,.7);
    const releases=new Map();
    for(const obj of [mesh,mesh.geometry,mesh.material,sky.noise])
      obj.addEventListener('dispose',()=>releases.set(obj,(releases.get(obj)??0)+1));
    close();close();
    assert.deepEqual([...releases.values()],[1,1,1,1]);
  });
}
