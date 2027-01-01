import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, PerspectiveCamera } from 'three';
import { posts, beacon, archives, endings, islands } from '../src/content/BeaconStory.js';
import { lightAt,archiveLens } from '../src/ui/BeaconLandscape.js';
import { beaconShot } from '../src/ui/BeaconStage.js';
import { traveller, createTravellerParts } from '../src/ui/BeaconTraveller.js';

test('each of the eight facets on the three archives faces outwards even at eye level',()=>{
  const g=archiveLens(),{position,normal,brass}=g.attributes;
  assert.equal(g.index.count,8*8*3);
  assert.equal(brass.array.filter(m=>m===1).length,8*2*3);
  const p=new Vector3(),n=p.clone();
  for(let i=0;i<position.count;i++){
    n.fromBufferAttribute(normal,i);
    p.fromBufferAttribute(position,i);
    assert.ok(n.dot(p)>0&&Math.abs(n.length()-1)<.00001);
    assert.ok(Math.hypot(p.x,p.z)<=1.00001&&1.61+p.y*.456>1.15);
  }
  g.dispose();
});

test('the 13 progress states advance the light direction and preserve it on reload',()=>{
  let last=lightAt(0);
  assert.equal(last.night,0);
  for(let i=1;i<=posts.length;i++) {
    const current=lightAt(i);
    assert.deepEqual(current,lightAt(i));
    assert.ok(current.night>=last.night && current.night<=1);
    assert.ok(current.sun.y>0 && current.sun.x>last.sun.x);
    assert.ok(Math.abs(current.sun.length()-1)<1e-8);
    last=current;
  }
  assert.equal(last.night,1);
});

function shot(focus,elapsed,portrait,reduced,ending,morning=false) {
  const eye=new Vector3(),target=new Vector3();
  beaconShot(eye,target,focus,elapsed,portrait,reduced,ending,morning);
  assert.ok([...eye,...target].every(Number.isFinite));
  assert.ok(eye.distanceTo(target)>1 && eye.y>0);
  return {eye,target};
}

test('the prologue, 12 victory cutaways and both endings also work as static shots',()=>{
  for(const portrait of [true,false]) {
    const unique=new Set();
    const scenes=[[null],...posts.map(p=>[p]),...Object.keys(endings).map(id=>[beacon,id])];
    for(const [focus,ending] of scenes) {
      const first=shot(focus,0,portrait,false,ending);
      const cut=shot(focus,5,portrait,false,ending);
      assert.notDeepEqual(first,cut);
      assert.deepEqual(shot(focus,0,portrait,true,ending),shot(focus,6,portrait,true,ending));
      if(focus?.mission) unique.add(JSON.stringify(cut));
      if(focus===posts[2]||focus===posts[6]) {
        const archive=archives[focus.region];
        assert.equal(cut.target.x,archive.x);
        assert.equal(cut.target.z,archive.z);
      }
    }
    assert.equal(unique.size,posts.length);
  }
});

test('each rank has its own speaking gesture, stable visor and articulated ankles and wrists',()=>{
  const parts=createTravellerParts();
  const poses=new Set();
  for(let rank=0;rank<4;rank++) {
    const {root,update,leftWrist}=traveller(false,0x3377dd,parts,rank);
    const wrists=root.getObjectsByProperty('name','wrist');
    const ankles=root.getObjectsByProperty('name','ankle');
    const eyes=root.getObjectsByProperty('name','visor');
    assert.equal(wrists.length,2);
    assert.equal(ankles.length,2);
    assert.equal(eyes.length,2);
    assert.equal(wrists[0],leftWrist);
    const idle={phase:0,weight:0};
    update(1.33,idle,true);
    const pose=()=>wrists[1].getWorldPosition(new Vector3()).toArray();
    const raised=pose();
    poses.add(JSON.stringify(raised));
    update(1.33,idle,false);
    assert.ok(raised[1]>pose()[1]);
    assert.deepEqual(eyes.map(eye=>eye.rotation.z),[-.05,.05]);
    update(2.45,{phase:1.55,weight:1},false);
    assert.ok(ankles[0].rotation.x*ankles[1].rotation.x<0);
    update(1.33,idle,true);
    assert.deepEqual(raised,pose());
  }
  assert.equal(poses.size,4);
});

test('the first morning keeps all three light towers in frame during the flight',()=>{
  for(const [w,h] of [[320,844],[390,844],[1024,768],[1920,1080]]) {
    const portrait=w<h;
    const camera=new PerspectiveCamera(portrait?62:51,w/h,.12,390);
    for(const t of [0,1.5,3,4.5,6]) {
      const {eye,target}=shot(beacon,t,portrait,false,'tide',true);
      camera.position.copy(eye);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      for(const {x,z} of islands) {
        const p=new Vector3(x,5.55,z).project(camera);
        assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1);
      }
    }
    assert.deepEqual(shot(beacon,0,portrait,true,'tide',true),shot(beacon,6,portrait,false,'tide',true));
  }
});
