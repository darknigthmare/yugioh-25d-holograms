import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { architecture,pavingFace,visibleBatches } from '../src/ui/StarArchitecture.js';
import { posters } from '../src/content/StarPosters.js';
import { allVenues,loadouts,playableDecks,freshCircuit,drills,encodeCircuit,readCircuit,circuitRevision } from '../src/content/StarCircuit.js';
import { exercises } from '../src/content/StarPractice.js';
import { clubHall } from '../src/ui/StarClubHall.js';
import { workshops } from '../src/content/StarWorkshops.js';
import { schools } from '../src/content/StarWalkways.js';
import { trainingCourt,courtPanel } from '../src/ui/StarArcades.js';
import { benchCamera,schoolLights } from '../src/ui/StarSummoning.js';
import { readFileSync } from 'node:fs';

test('club doors, exercise courts and signposts use the same local tournament as the cards',()=>{
  assert.equal(posters.length,12);
  for(const [i,v] of allVenues.entries()){
    const {card,copies,icon,src}=posters[i];
    for(const [key] of loadouts){
      const {opponent:d}=playableDecks('city-'+v.index+'-'+key);
      const n=[...d.mainDeck,...d.extraDeck||[]].filter(c=>c.id===card.id).length;
      assert.ok(n>0&&n===copies);
    }
    for(const path of [icon,src]){
      assert.ok(path.startsWith('/cards/'));
      assert.equal(readFileSync(new URL('../public'+path,import.meta.url)).readUInt16BE(),0xffd8);
    }
  }
  assert.deepEqual(drills,exercises.map(e=>e.id));
  const state=freshCircuit(),empty=encodeCircuit(state),revision=circuitRevision(state);
  assert.ok(!empty.includes('practice'));
  const all=JSON.stringify({...JSON.parse(empty),practice:drills});
  const restored=readCircuit(all);
  assert.equal(circuitRevision(restored),revision);
  assert.deepEqual(restored,{...state,practice:drills});
  assert.equal(encodeCircuit(restored),all);
  for(const bad of [false,null,{},'no',[drills[0],drills[0]],[1],['unknown'],[...drills,'one-more']]){
    assert.equal(readCircuit(JSON.stringify({...JSON.parse(all),practice:bad})),null);
  }
});

test('one batch preserves colors and footprints while changing visible instances and shadow casters',()=>{
  const geometry={box:new T.BoxGeometry(),tile:pavingFace()};
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,355);
  const a=architecture(scene,geometry,new T.MeshBasicMaterial(),new T.MeshStandardMaterial(),new T.MeshStandardMaterial(),{point(){}});
  a.add('box',0,0,-12,1,1,1,0xff0000);
  a.add('box',0,0,9,1,1,1,0x00ff00);
  a.add('box',0,0,-162,1,1,1,0x0000ff);
  a.add('box',0,0,-139,1,1,120,0xeeeeee);
  a.add('tile',0,-.1,-3,1,.2,1,0x999999);
  const draw=a.finish(),[boxes,tiles]=scene.children;
  assert.equal(scene.children.length,2);
  draw(camera,false);
  assert.equal(boxes.count,2);
  assert.ok(tiles.visible&&!tiles.castShadow&&tiles.receiveShadow);
  const color=new T.Color(),matrix=new T.Matrix4();
  boxes.getColorAt(0,color);
  assert.equal(color.getHex(),0xff0000);
  boxes.getMatrixAt(1,matrix);
  assert.equal(matrix.elements[14],-139);
  tiles.getMatrixAt(0,matrix);
  const p=new T.Vector3().fromBufferAttribute(tiles.geometry.attributes.position,0);
  assert.ok(Math.abs(p.applyMatrix4(matrix).y)<1e-6);
  const version=boxes.instanceMatrix.version;
  draw(camera,false);
  assert.equal(boxes.instanceMatrix.version,version);
  draw(camera,true);
  assert.equal(boxes.count,3);
  assert.equal(boxes.instanceMatrix.updateRanges[0].count,48);
  camera.rotation.y=Math.PI;
  draw(camera,false);
  assert.equal(boxes.count,1);
  boxes.getColorAt(0,color);
  assert.equal(color.getHex(),0x00ff00);
  assert.ok(!tiles.visible);
  camera.rotation.y=0;draw(camera,true);
  assert.equal(boxes.count,3);
  boxes.getColorAt(0,color);
  assert.equal(color.getHex(),0xff0000);
});

test('block culling matches per-object visibility including long spans and off-camera shadows',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,355);
  const list=Array.from({length:1159},(_,i)=>{
    const x=(i*17%169)-84,y=i%23,z=i%51-20;
    return {x,y,z,shade:!!(i%2),range:10+i%174,radius:i%76===0?66:.38+i%12,
      matrix:new T.Matrix4().makeTranslation(x,y,z),color:new T.Color(i+1)};
  });
  const draw=visibleBatches(scene,[{geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial(),list}]);
  const mesh=scene.children[0],color=new T.Color(),matrix=new T.Matrix4(),vp=new T.Matrix4();
  const sphere=new T.Sphere(),frustum=new T.Frustum();
  for(let f=0;f<18;f++){
    camera.position.set(45*Math.sin(f),1.85+f,-15+f);
    camera.rotation.y=f*1.14;
    camera.aspect=f%2?1.66:.46;
    camera.updateProjectionMatrix();
    for(const level of [0,2,3])for(const shadows of [false,true]){
      draw(camera,shadows,level);
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const expected=new Set();
      list.forEach(({x,y,z,shade,range,radius},i)=>{
        sphere.center.set(x,y,z);sphere.radius=radius;
        const d=sphere.center.distanceTo(camera.position);
        if(d<=range*(1-.12*level)+radius&&(frustum.intersectsSphere(sphere)||shadows&&shade&&d<21+radius))expected.add(i);
      });
      assert.equal(mesh.count,expected.size);
      for(let j=0;j<mesh.count;j++){
        mesh.getColorAt(j,color);
        const id=color.getHex()-1;
        assert.ok(expected.delete(id));
        mesh.getMatrixAt(j,matrix);
        assert.ok(list[id].matrix.equals(matrix));
      }
    }
  }
});

test('the door to the square and both court passages are free from beams and display cases',()=>{
  const obstacles=[];
  const hall=clubHall({scene:new T.Scene(),eco:false,addLabel(){},add(shape,x,y,z,w,h,d,color,yaw=0,light=false,tilt=0){
    const r=shape==='box'||shape==='tile'?.5:1;
    const e=new T.Vector3(w*r,h*(shape==='star'?1:.5),d*(shape==='star'?.105:r));
    const a=new T.Box3(e.clone().negate(),e);
    obstacles.push(a.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ')).setPosition(x,y,z)));
  }});
  function clear(x,z,w,d,height){
    const test=new T.Box3(new T.Vector3(x-w/2,.12,z-d/2),new T.Vector3(x+w/2,height,z+d/2));
    const hit=obstacles.find(box=>test.intersectsBox(box));
    assert.ok(!hit,JSON.stringify({test,hit}));
  }
  clear(0,20,3.05,6,2.7);
  clear(0,29.85,27.54,3.78,4.91);
  clear(0,34.2,24.3,23.89,2.25);
  for(const side of [-1,1]){
    const p={x:33*side,z:28};
    const ray=new T.Ray(new T.Vector3(p.x,1.58,p.z),new T.Vector3(0,0,-1));
    assert.equal(hall.pick(ray,p).kind,'school');
  }
});

const benchFor=({deck,target},won=false)=>({
  ...schools[+(deck>=3)],bench:{deck,card:Number(target.id),won}
});

test('each of the six workshop projections stays clear of the board throughout the summon',()=>{
  const eye=new T.Vector3(),aim=new T.Vector3(),camera=new T.PerspectiveCamera();
  const scene=new T.Scene(),show=schoolLights(scene,false,false,()=>{});
  const modes=new Set();
  for(const w of workshops.filter(w=>w.number===1)){
    const focus=benchFor(w,true);
    for(const [width,height,side] of [[320,612,false],[390,844,false],[742,390,true],[609,372,false],
      [840,840,true],[840,850,false],[795,705,false],[1180,720,true],[2560,1080,true]]){
      camera.fov=width/height<.84?65:57;
      camera.updateProjectionMatrix();
      benchCamera(camera,eye,aim,focus,width,height);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const p=aim.clone().project(camera);
      assert.ok(Math.abs(p.x-(side?.62:0))<1e-6);
      assert.ok(Math.abs(p.y-(side?.08:.72))<1e-6);
      assert.ok(eye.z<39.74&&Math.abs(eye.x-focus.x)<8.78);
      for(const time of [0,.38,.8,1.22,1.6,6.1]){
        show.draw(focus,time,height);
        const card=scene.getObjectByName('Workshop · card');
        modes.add(card.material.uniforms.mode.value);
        card.updateWorldMatrix(true,false);
        const vertices=card.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++){
          p.fromBufferAttribute(vertices,i).applyMatrix4(card.matrixWorld).project(camera);
          assert.ok(Math.abs(p.x)<.985&&Math.abs(p.y)<.985&&Math.abs(p.z)<1);
          assert.ok(side?p.x>.26:p.y>.4);
        }
      }
    }
  }
  assert.equal(modes.size,6);
  show.draw(null);
  assert.equal(scene.children.length,0);
});

test('workshops load just the target JPEG, keep it still in reduced motion and drop all resources on exit',()=>{
  const before=globalThis.Image,images=[];
  globalThis.Image=class {constructor(){images.push(this);}};
  try{
    const scene=new T.Scene();
    for(const school of schools)trainingCourt({scene,add(){},label(){},school,eco:true});
    let ready=0;
    const show=schoolLights(scene,true,true,()=>ready++);
    assert.equal(images.length,0);
    show.draw(benchFor(workshops[0]),0,390);
    const stale=images[0].onload;
    show.draw(benchFor(workshops[2]),0,390);
    stale();
    assert.equal(ready,0);
    const card=scene.getObjectByName('Workshop · card');
    assert.equal(card.visible,false);
    const {map,uniforms}=card.material;
    for(const w of workshops){
      const school=schools[+(w.deck>=3)];
      show.draw(benchFor(w),0,390);
      assert.equal(scene.getObjectByName(courtPanel(school)).visible,false);
      const img=images.at(-1);
      assert.equal(img.src,w.target.src);
      assert.equal(readFileSync(new URL('../public'+img.src,import.meta.url)).readUInt16BE(),0xffd8);
      if(!card.visible)img.onload();
      assert.equal(card.visible,true);
      assert.equal(map.image,img);
      show.draw(benchFor(w,true),0,390);
      card.updateMatrix();
      const first=card.matrix.clone();
      show.draw(benchFor(w,true),7.4,390);
      card.updateMatrix();
      assert.ok(first.equals(card.matrix));
      assert.equal(uniforms.bloom.value,0);
      assert.equal(uniforms.t.value,0);
      assert.equal(uniforms.success.value,1);
    }
    assert.equal(images.length,8);
    assert.equal(ready,6);
    const group=scene.getObjectByName('Workshop · light well');
    let disposed=0,triangles=0,points=0;
    group.traverse(o=>{
      if(!o.geometry)return;
      if(o.isPoints)points+=o.geometry.attributes.position.count;
      else triangles+=o.geometry.index.count/3;
      o.geometry.addEventListener('dispose',()=>disposed++);
      o.material.addEventListener('dispose',()=>disposed++);
    });
    assert.equal(points,72);
    assert.ok(triangles<=96);
    map.addEventListener('dispose',()=>disposed++);
    const late=images.at(-1).onload;
    show.draw(null);show.draw(null);
    late();
    assert.equal(ready,6);
    assert.equal(disposed,11);
    assert.equal(scene.children.length,2);
    assert.ok(scene.children.every(o=>o.visible));
  }finally{if(before)globalThis.Image=before;else delete globalThis.Image;}
});
