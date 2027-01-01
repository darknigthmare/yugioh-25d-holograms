import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { walkable,approach,routeTo,step,archives,bridges,travelState } from '../src/content/BeaconStory.js';
import { streetMove,accessible } from '../src/content/StarCircuit.js';
import { railStops } from '../src/content/StarTransit.js';
import { limitBeaconOrbit } from '../src/ui/BeaconStage.js';
import { limitMonorailCamera } from '../src/ui/StarCityMonorail.js';

function continuous(p,q,dry){
  for(let i=0;i<=100;i++){
    const u=i/100;
    const r={x:p.x+(q.x-p.x)*u,z:p.z+(q.z-p.z)*u};
    assert.ok(dry(r),JSON.stringify({p,q,r}));
  }
}

test('diagonal movement slides along the Club wall, arcade, pier and museum door',()=>{
  for(const sign of [-1,1]){
    for(const [x,z,dx,dz] of [[6.65,45.91,1.04,.81],[18.59,-2.84,.74,-1.09],
      [56.96,36.42,1.08,.75],[23.4,31.55,1.23,.45]]){
      const p={x:x*sign,z};
      const next=streetMove(p,dx*sign,dz);
      assert.equal(next.x,(x+dx)*sign);
      assert.equal(next.z,z);
      continuous(p,next,accessible);
    }
    const p={x:sign*8.15,z:45.91};
    assert.deepEqual(streetMove(p,.13,.81),{x:p.x+.13,z:p.z+.81});
  }
});

test('island walking and the guide keep the whole segment on the bridge at oblique landfalls',()=>{
  const p={x:15.061025458853692,z:-35.02807751297951};
  assert.ok(walkable(p));
  const next=step(p,.5296998358249749,-.9065969798797009);
  assert.notDeepEqual(next,p);
  continuous(p,next,walkable);
  const start={x:7.8700432470068336,z:-12.429579302668571};
  assert.deepEqual(travelState({version:1,spot:start}).spot,start);
  const path=routeTo(start,archives[2]);
  assert.deepEqual(path.at(-1),approach(archives[2]));
  let last=start;
  for(const to of path){continuous(last,to,walkable);last=to;}
});

test('tight orbits cannot sit inside lighthouse columns or bridge signs at maximum zoom',()=>{
  const eye=new Vector3(),look=new Vector3();
  for(const s of [-1,1]){
    const x=s*3.95,spot={x:s*2.72,z:0};
    assert.ok(walkable(spot));
    eye.set(spot.x+s*6.78,4,0);
    assert.equal(limitBeaconOrbit(eye,look,spot,false,[{x,z:0,r:1.33}]),false);
    assert.ok(Math.abs(eye.x-x)>1);
    eye.set(spot.x-s*6.78,4,0);
    assert.equal(limitBeaconOrbit(eye,look,spot,false,[{x,z:0,r:1.33}]),true);
  }
  for(const {x,z,angle} of bridges){
    const spot={x:x-12.58*Math.sin(angle),z:z-12.58*Math.cos(angle)};
    assert.ok(walkable(spot));
    eye.set(x,5.68,z);
    limitBeaconOrbit(eye,look,spot,true,[]);
    assert.ok(eye.y<5.4);
  }
});

test('free and photo orbits clear every station sign and platform',()=>{
  for(const {station:{x,z}} of railStops)for(const yaw of [-1,1]){
    const spot={x,z:z+5.85*yaw};
    for(const [dx,top] of [[0,4.23],[2.5,4.23],[7.5,6.45]]){
      const eye=new Vector3(x+dx,8.3,z);
      limitMonorailCamera(spot,eye);
      assert.ok(eye.y<top);
    }
  }
  const eye=new Vector3(12,13,16);
  limitMonorailCamera({x:0,z:10},eye);
  assert.equal(eye.y,13);
});
