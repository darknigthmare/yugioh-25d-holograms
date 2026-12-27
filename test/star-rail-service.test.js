import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { railLine, localTrain, expressTrain, railService } from '../src/ui/StarRailService.js';
import { railStops, transitDuration } from '../src/content/StarTransit.js';
import { passerCount, passerPose } from '../src/ui/StarPassers.js';
import { buildMonorail, trainCenter } from '../src/ui/StarCityMonorail.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,`${actual} ≠ ${expected}`);

test('a full round trip calls at every platform in order and interlocks doors with traction',()=>{
  const stops=[];
  let last=localTrain(0);
  for(let i=1;i<=8000;i++){
    const pose=localTrain(i/100);
    assert.ok(Math.abs(pose.x-last.x)<.15);
    if(pose.open||last.open)close(pose.x,last.x);
    if(pose.open===1&&last.open!==1)stops.push([pose.x,pose.dir]);
    assert.ok(pose.open>=0&&pose.open<=1);
    last=pose;
  }
  assert.deepEqual(stops,[[-120,1],[-54,1],[6,1],[54,1],[120,-1],[54,-1],[6,-1],[-54,-1],[-120,1]]);
});

test('each direct service, complete or skipped, feeds the next local departure without moving a save',()=>{
  for(const a of railLine)for(const b of railLine){
    if(a===b)continue;
    const focus={from:a.index,to:b.index},dir=Math.sign(b.station.x-a.station.x);
    const service=railService(a,false),phases=new Set();
    let last=a.station.x;
    for(let i=0;i<=120;i++){
      const t=transitDuration*i/120;
      const pose=service('rail',t,t,a,focus);
      assert.equal(pose.dir,dir);
      assert.ok(dir*(pose.x-last)>=0);
      if(pose.open)assert.ok([a.station.x,b.station.x].includes(pose.x));
      phases.add(pose.phase);
      last=pose.x;
    }
    assert.equal(phases.size,4);
    close(last,b.station.x);
    for(const t of [transitDuration,.04,3]){
      service('rail',t,t,a,focus);
      const landed=service('walk',t+.013,0,b);
      assert.equal(landed.open,1);
      close(landed.x,b.station.x);
      assert.notEqual(service('walk',t+5,0,b).x,b.station.x);
    }
    const reduced=railService(a,true);
    assert.deepEqual(reduced('rail',4,1,a,focus),reduced('rail',0,0,a,focus));
    close(reduced('walk',42,0,b).x,b.station.x);
  }
});

test('a platform cut resolves to open doors, holds while choosing, and leaves the dawn film untouched',()=>{
  for(const zone of railLine){
    const service=railService(railStops[0],false);
    service('station',1,0,zone);
    const waiting=service('station',4,3,zone);
    close(waiting.x,zone.station.x);
    assert.equal(waiting.open,1);
    assert.deepEqual(service('station',50,49,zone),waiting);
    assert.deepEqual(service('walk',50,0,zone),waiting);
    const film=service('dawn',50,0,zone,null,{rail:127});
    assert.equal(film.x,127);
    assert.equal(film.open,0);
  }
});

test('platforms leave the line and pedestrian axes free, with doors and bidirectional lights in three train draws',()=>{
  const counts=[];
  for(const eco of [true,false]){
    const train=new T.Group(),scene=new T.Scene(),solids=[];
    function add(shape,x,y,z,w,h,d,color,yaw=0,light=false,tilt=0){
      const ext=shape==='box'||shape==='tile'?.5:1;
      const box=new T.Box3(new T.Vector3(-ext,-.5,-ext),new T.Vector3(ext,.5,ext));
      const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
      solids.push(box.applyMatrix4(m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)));
    }
    const update=buildMonorail(add,train,railStops,railStops.map(()=>0xffed94),()=>{},scene,eco);
    const cursor=scene.getObjectByName('Live line map');
    const lights=train.getObjectByName('Monorail lights');
    const fittings=train.getObjectByName('Monorail fittings');
    assert.equal(cursor.count,5);
    assert.equal(train.children.length,3);
    const route={from:1,to:2};
    update(expressTrain(route,0));
    const first=new T.Box3().setFromObject(train);
    const open=fittings.instanceMatrix.array.slice();
    const lamps=lights.instanceColor.array.slice();
    const track=new T.Box3(new T.Vector3(-145,first.min.y,first.min.z),new T.Vector3(145,first.max.y,first.max.z));
    assert.ok(first.min.y>7.83);
    assert.ok(!solids.some(box=>box.intersectsBox(track)),JSON.stringify([track,solids.find(box=>box.intersectsBox(track))]));
    for(const {station:{x},index} of railLine){
      const radius=index>=3?3:17.6;
      const walk=new T.Box3(new T.Vector3(index?x-radius:-radius,.11,index>=3?-47:-17.6),
        new T.Vector3(index?x+radius:radius,2.2,0));
      assert.ok(!solids.some(box=>box.intersectsBox(walk)));
    }
    const posts=solids.filter(box=>box.max.y>.11&&box.min.y<=2.2);
    const spot=new T.Vector3();
    for(let i=0;i<passerCount;i++)for(let t=0;t<45;t+=.25){
      const p=passerPose(i,t);
      spot.set(p.x,1,p.z);
      assert.ok(posts.every(box=>box.distanceToPoint(spot)>.38));
    }
    update(expressTrain(route,3));
    close(train.position.x+trainCenter,0);
    for(const [i,d] of railLine.entries())close(cursor.instanceMatrix.array[i*16+12],d.station.x);
    const closed=fittings.instanceMatrix.array;
    let left=0,right=0;
    for(let i=12;i<closed.length;i+=16){
      if(open[i]-closed[i]>.33)right++;
      if(open[i]-closed[i]<-.33)left++;
    }
    assert.ok(left>=8&&left===right);
    update(expressTrain({from:2,to:1},0));
    assert.notDeepEqual(lights.instanceColor.array,lamps);
    update(expressTrain(route,0),{x:0,y:1,z:53});
    assert.ok(!cursor.visible);
    update(expressTrain(route,0),{x:6,y:1,z:6});
    assert.ok(cursor.visible);
    counts.push(fittings.count+lights.count);
  }
  assert.ok(counts[0]<counts[1]*.7);
});
