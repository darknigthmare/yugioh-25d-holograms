import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { docks,onPier,nearestDock,schools,terraces } from '../src/content/StarWalkways.js';
import { stores } from '../src/ui/StarStores.js';
import { accessible,pedestrianRoute,gate,allVenues,displays,freshCircuit,encodeCircuit,readCircuit } from '../src/content/StarCircuit.js';
import { crossingTime,crossingPose,taxiPoses } from '../src/content/StarFerries.js';
import { ferryCamera,harbourFleet } from '../src/ui/StarFleet.js';
import { waterways } from '../src/ui/StarWaterways.js';
import { landings } from '../src/ui/StarLandings.js';
import { localGoal,radarZone,radar } from '../src/ui/StarAtlas.js';

test('walk to and from all berths and shops by way of the actual entrances',()=>{
  const state=freshCircuit();
  const doors=[...docks,...stores,...allVenues,...displays,...schools,...terraces];
  for(const a of doors)for(const b of [...docks,...stores]){
    for(const [from,to] of [[gate(a),gate(b)],[gate(b),gate(a)]]){
      const path=pedestrianRoute(from,to);
      assert.deepEqual(path.at(-1),to);
      let p=from;
      for(const q of path){
        const n=Math.max(2,Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)*10));
        for(let i=0;i<=n;i++)assert.ok(accessible({x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n}));
        p=q;
      }
    }
  }
  for(const d of docks){
    state.spot=gate(d);
    assert.ok(onPier(state.spot));
    assert.equal(localGoal(state),d);
    assert.equal(radarZone(state.spot),d.x);
    assert.ok(!radar(state).includes('NaN'));
    assert.equal(nearestDock(state.spot),d);
    assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    assert.equal(accessible({x:d.x,z:54}),false);
  }
  for(const x of [-10.4,-7.2,0,7.2,10.4])assert.equal(accessible({x,z:48}),false);
});

test('each pier has a floor, walkable gangway and interactive sign',()=>{
  const floor=[],obstacles=[];
  const pick=landings({addLabel(){},add(shape,x,y,z,w,h,d){
    if(shape==='tile')floor.push({x,z,w,d});
    if(shape==='box'&&y+h/2>.25&&y-h/2<2.8)obstacles.push({x,z,w,d});
  }});
  function clear(x,z){
    const hit=({x:a,z:b,w,d})=>Math.abs(a-x)<w/2+.033&&Math.abs(z-b)<d/2+.033;
    assert.ok(floor.some(hit),JSON.stringify({x,z,missing:true}));
    assert.ok(!obstacles.some(hit),JSON.stringify({x,z,blocked:true}));
  }
  for(const d of docks){
    for(let i=-9;i<=9;i++)clear(d.x+i,51.57);
    const p=gate(d),forward=new T.Vector3(0,0,1);
    assert.equal(pick(new T.Ray(new T.Vector3(p.x,1.8,p.z),forward),p),d);
    assert.equal(pick(new T.Ray(new T.Vector3(p.x,1.8,p.z),forward.negate()),p),null);
    if(d.x)for(let z=37.23;z<49.28;z+=.25)for(const s of [-1,0,1])clear(d.x+s*2.52,z);
    else for(const s of [-1,1])for(let z=47.28;z<49.3;z+=.17)clear(s*8.34,z);
  }
});

test('all six crossings stay in the channel and honour the reduced-motion camera',()=>{
  for(const from of docks)for(const to of docks){
    if(from===to)continue;
    const duration=crossingTime(from,to), eye=new T.Vector3(), aim=new T.Vector3();
    assert.equal(crossingPose(from,to,0).x,from.x);
    assert.equal(crossingPose(from,to,1).x,to.x);
    for(let j=0;j<=120;j++){
      const p=crossingPose(from,to,j/120);
      assert.ok(p.x>=-60&&p.x<=60&&p.z>=56.44&&p.z<62);
      assert.ok(Math.abs(p.yaw-Math.sign(to.x-from.x)*Math.PI/2)<.3);
      if(Math.abs(from.x-to.x)===120&&Math.abs(p.x)<10)assert.ok(p.z>60);
      for(const portrait of [true,false]){
        const v=ferryCamera('crossing',{from,to,duration},eye,aim,duration*j/120,false,portrait);
        assert.ok(Math.hypot(v.pose.x-p.x,v.pose.z-p.z)<.001);
        assert.ok(eye.z<83&&eye.z>61&&Number.isFinite(aim.y));
      }
    }
    const focus={from,to,duration:2};
    const a=ferryCamera('crossing',focus,eye,aim,0,true,true);
    const b=ferryCamera('crossing',focus,eye,aim,2,true,true);
    assert.deepEqual(a,b);
  }
  const scene=new T.Scene(),render=harbourFleet(scene);
  const c=new T.PerspectiveCamera(57,1.7,.1,399);
  c.position.set(0,3.8,61);c.lookAt(0,0,-12);c.updateMatrixWorld();
  for(let i=0;i<600;i++){
    const t=i*.21,poses=taxiPoses(t);
    for(const p of poses){
      assert.ok(!accessible(p,true));
      assert.ok(Math.abs(p.x)>27);
      assert.ok(Math.abs(p.z+16)>4.78);
    }
    render(c,t,.3);
    const [craft,foam]=scene.children;
    assert.ok(craft.count>0&&craft.count<=9&&foam.count<=6);
    assert.ok(craft.instanceMatrix.array.every(Number.isFinite));
  }
});

test('land once, resume a planned walk, and preserve the berth on late ticks and reload',()=>{
  for(const reduced of [true,false])for(const from of docks)for(const to of docks)if(from!==to){
    const state=freshCircuit();
    state.spot={x:from.x,z:31};
    const history=[],plans=[],bar={};
    const ui=waterways({state,show:view=>history.push(view),walk:()=>history.push('walk'),
      travel:v=>plans.push(v),save:()=>history.push('save'),button:id=>id,layer:{querySelector:()=>bar},
      has3D:()=>true,reduced,face(){}});
    const goal=to.index===0?allVenues[1]:allVenues[to.index===1?8:10];
    assert.ok(ui.route(goal));
    const boarding=plans.shift();
    assert.equal(boarding.kind,'embark');
    assert.equal(boarding.id,from.id);
    // Cancelling the walk does not leave a pending ticket.
    ui.arrive();
    assert.equal(history.length,0);
    state.spot=gate(boarding);
    ui.interact(boarding);
    assert.deepEqual(history,['save','crossing']);
    ui.tick(1);
    assert.equal(bar.value,1);
    assert.deepEqual(readCircuit(encodeCircuit(state)).spot,gate(from));
    if(reduced)ui.tick(2);
    else ui.command('land');
    ui.tick(20);ui.arrive();
    assert.deepEqual(history,['save','crossing','save']);
    assert.deepEqual(plans,[goal]);
    assert.deepEqual(state.spot,gate(to));
    assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    assert.ok(!ui.route(goal));
  }
});
