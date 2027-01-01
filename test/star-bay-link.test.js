import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as T from 'three';
import {linkCamera,sailingPose,sailingTime,westBerth} from '../src/ui/BayLink.js';
import {bowStation} from '../src/content/StarFerries.js';
import {chartHit,chartCamera} from '../src/ui/BeaconChart.js';
import {stops,approach,pier,walkable} from '../src/content/BeaconStory.js';
import {stores,storefronts,visitStore,counterProducts} from '../src/ui/StarStores.js';
import {PRODUCTS} from '../src/sealed/Products.js';
import {getLocalCardImagePath} from '../src/LocalCardImagePaths.js';
import {freshCircuit,gate,accessible,readCircuit,encodeCircuit} from '../src/content/StarCircuit.js';
import {docks} from '../src/content/StarWalkways.js';
import {beacons,marks,channel,berths,launchAt,seaCourse,steer,afloat,arrivedMark,
  nextLeg,seaGoal,rangeTo,seaCamera,approachAngle} from '../src/content/StarSea.js';
import {closestBerth,planJourney} from '../src/content/StarJourney.js';
import {lockSignal,sounding} from '../src/content/StarSoundings.js';
import {harbour} from '../src/ui/StarHarbour.js';
import {waterways} from '../src/ui/StarWaterways.js';

test('the chart targets all seventeen island stops at any scale, including the return pier',()=>{
  assert.equal(stops.length,17);
  for(const [w,h] of [[320,680],[390,844],[800,390],[1440,810]]){
    for(const d of stops)for(const zoom of [.75,1,1.3,1.85]){
      const foot=approach(d);
      assert.ok(walkable(foot));
      for(const focus of [null,d]){
        const camera=chartCamera(w,h,foot,focus,zoom);
        const point={x:d.x*camera.scale+camera.ox,y:d.z*camera.scale+camera.oy};
        assert.ok(point.x>0&&point.x<w&&point.y>0&&point.y<h);
        assert.equal(chartHit(point,camera),d);
        assert.equal(chartHit({x:1e5,y:1e6},camera),undefined);
      }
    }
  }
  assert.ok(Math.abs(approach(pier).z-12.18)<.00001);
  assert.ok(accessible(gate(westBerth)));
});
test('both crossing cameras track a launch heading out to sea, with a fixed reduced-motion shot',()=>{
  for(const island of [false,true])for(const aspect of [.4,1,2.1])for(const reduced of [true,false])
    for(const deck of [null,true,false]){
    const eye=new T.Vector3(),aim=eye.clone(),total=sailingTime(reduced);
    assert.deepEqual(sailingPose(island,-8),sailingPose(island,0));
    assert.deepEqual(sailingPose(island,4),sailingPose(island,1));
    let last=-Infinity,previous;
    for(let i=0;i<=200;i++){
      const {pose}=linkCamera(eye,aim,aspect,island,i*total/200,reduced,deck);
      assert.ok([...eye,...aim].every(Number.isFinite));
      // The water in the archipelago is 2.37 m below the island streets.
      // The camera is sometimes at passenger head height on a scaled launch.
      assert.ok(eye.y>(island?-2.37+1.25:-1.24+1.25)&&eye.distanceTo(aim)>4);
      if(deck===true||deck===null&&!reduced&&i/200>.67){
        assert.ok(Math.abs(eye.x-pose.x-Math.sin(pose.yaw)*bowStation*(pose.scale||1))<.00001);
        assert.ok(Math.abs(eye.z-pose.z-Math.cos(pose.yaw)*bowStation*(pose.scale||1))<.00001);
      }
      assert.ok(pose.z>=last&&pose.progress>=0&&pose.progress<=1);
      assert.equal(island?walkable(pose):accessible(pose),false);
      if(reduced&&previous)assert.deepEqual(eye,previous);
      previous=eye.clone();
      last=pose.z;
    }
  }
});
test('an aborted passage returns to the departure menu and a stale choice cannot issue a ticket from town',()=>{
  const state=freshCircuit(),saved=[];
  let view,point,count=0;
  const ui=waterways({state,show:n=>view=n,travel:p=>point=p,walk:()=>view='walk',button:id=>id,
    save:()=>saved.push(state.spot),layer:{querySelector:()=>({})},reduced:false,has3D:()=>true,
    face(){},toIslands:()=>count++});
  assert.equal(ui.command('islands','dock',westBerth),false);
  assert.equal(count,0);
  ui.command('to-strait','map');
  assert.equal(point,westBerth);
  state.spot=gate(point);
  assert.ok(ui.interact(point));
  assert.equal(view,'dock');
  ui.command('islands',view,point);
  assert.equal(view,'strait');
  ui.sail(.2);
  ui.command('cancel-voyage',view);
  assert.equal(count,0);
  assert.equal(view,'dock');
  ui.command('islands',view,point);
  ui.sail(sailingTime(false));
  assert.equal(count,1);
  assert.deepEqual(saved,[gate(point),gate(point)]);
});
test('each of the six shops responds at its own counter, with genuine product artwork from the catalogue',()=>{
  const state=freshCircuit(),scene=new T.Scene(),signs=[];
  const pick=storefronts(scene,()=>{},(...args)=>signs.push(args),true,[]);
  assert.equal(new Set(stores.map(s=>s.id)).size,6);
  assert.equal(signs.length,6);
  for(const shop of stores){
    const p=gate(shop);
    assert.ok(accessible(p));
    const ray=new T.Ray(new T.Vector3(p.x,1.61,p.z),new T.Vector3(0,0,1));
    assert.equal(pick(ray,p),shop);
    assert.equal(pick(ray,{x:120,z:0}),undefined);
    assert.match(visitStore(shop,state,key=>key),/browse/);
  }
  for(const id of counterProducts){
    const product=PRODUCTS.find(p=>p.id===id);
    assert.ok(product.name&&product.count>0);
    const path=getLocalCardImagePath(product.artworkId,'cropped');
    assert.ok(path&&existsSync('public'+path),id);
  }
});
function randomGenerator(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function checkPassage(sea,to,random,slow){
  assert.ok(afloat(sea.pose));
  const len=rangeTo(sea,to),first=nextLeg(sea,to);
  assert.ok(seaCourse(sea,to));
  assert.equal(legDistance(sea),len);
  assert.equal(sea.target,first);
  let at=null;
  for(let f=0;f<250&&!at;f++){
    at=steer(sea,slow?.45:random()*.45+.01);
    assert.ok(afloat(sea.pose));
    assert.equal(sea.blocked,false);
    assert.ok(sea.pose.speed>=0&&sea.pose.speed<=1);
  }
  assert.equal(at,to);
  assert.equal(arrivedMark(sea),to);
  assert.equal(sea.pose.speed,0);
  assert.equal(sea.speed,0);
  assert.equal(sea.destination,null);
  assert.equal(sea.target,null);
  function legDistance(s){return rangeTo(s,s.destination);}
}

test('every one of the 100 water routes works with all ten initial headings and speeds',()=>{
  const random=randomGenerator(840);
  assert.equal(marks.length,10);
  assert.equal(new Set(marks.map(m=>m.id)).size,10);
  for(const from of marks)for(const to of marks)for(let k=0;k<10;k++){
    const sea=launchAt(westBerth);
    Object.assign(sea.pose,{x:from.x,z:from.z,yaw:sea.course=k/5*Math.PI});
    sea.speed=k===0?-7:k===9?18:random()*25-7;
    checkPassage(sea,to,random,k%2);
  }
  const sea=launchAt(docks[2]);
  assert.ok(rangeTo(sea,channel)>Math.hypot(channel.x-sea.pose.x,channel.z-sea.pose.z)+30);
  assert.notEqual(nextLeg(sea,channel),channel);
  assert.ok(Math.abs(approachAngle(sea.pose,nextLeg(sea,channel)))<=Math.PI);
  assert.ok(seaCourse(sea,channel));
  assert.equal(seaCourse(sea,{...channel}),false);
  assert.equal(sea.destination,channel);
  steer(sea,.42,0,-1);
  assert.equal(sea.destination,null);
  assert.ok(sea.pose.yaw>0);
  seaCourse(sea,channel);
  steer(sea,.15,-1);
  assert.equal(sea.destination,null);
  assert.equal(sea.target,null);
  assert.equal(launchAt({}),null);
});

test('the pilot recovers 2,000 approaches from open water including reversing against a wall',()=>{
  const random=randomGenerator(3049);
  for(let i=0;i<2000;i++){
    const sea=launchAt(docks[i%3]),p=sea.pose;
    do{
      p.x=random()*296-148;
      p.z=random()*108+61;
    }while(!afloat(p));
    if(i%50===0){p.x=-79;p.z=168;}
    p.yaw=(2*random()-1)*Math.PI;
    sea.speed=random()*25-7;
    checkPassage(sea,marks[i%10],random,false);
  }
});

test('manual navigation keeps a safe waterline and a visible camera after 100,000 helm inputs',()=>{
  const random=randomGenerator(243),eye=new T.Vector3(),aim=eye.clone();
  const sea=launchAt(westBerth);
  steer(sea,Infinity,1);
  assert.equal(sea.pose.speed,0);
  for(let i=0;i<100000;i++){
    steer(sea,random()*.45,3*random()-1,random()*2-1);
    const p=sea.pose;
    assert.ok(afloat(p));
    assert.ok(p.x>=-148&&p.x<=148&&p.z>=61&&p.z<=169);
    if(p.z>99)assert.ok(p.x>=-79&&p.x<=-37);
    sea.deck=i%2===0;
    seaCamera(eye,aim,i%3?.45:1.75,sea);
    assert.ok(Number.isFinite(eye.length()+aim.length()));
    assert.ok(eye.y>=1.38&&eye.distanceTo(aim)>6);
    assert.ok(eye.z>55&&eye.x>=-157&&eye.x<=157);
    if(eye.z>=103)assert.ok(eye.x>=-84&&eye.x<=-32);
  }
});

test('six signals require their actual location and current DEF, and preserve the tournament ledger',()=>{
  const sea=launchAt(westBerth),state=freshCircuit(),original=JSON.parse(encodeCircuit(state));
  assert.equal(sounding(channel),null);
  for(const v of beacons){
    const exercise=sounding(v);
    assert.equal(exercise.result,[0,300,500,1600,1600,1800][v.index]);
    assert.equal(new Set(exercise.options).size,3);
    assert.equal(lockSignal(state,sea,v,exercise.result),false);
    Object.assign(sea.pose,{x:v.x,z:v.z});
    assert.equal(seaGoal(sea,state),v);
    for(const n of exercise.options.filter(n=>n!==exercise.result))assert.equal(lockSignal(state,sea,v,n),false);
    assert.equal(lockSignal(state,sea,v,String(exercise.result)),false);
    assert.equal(lockSignal(state,sea,v,exercise.result),true);
    assert.equal(lockSignal(state,sea,v,exercise.result),true);
    assert.equal(state.sounding.length,v.index+1);
    assert.deepEqual(readCircuit(encodeCircuit(state)).sounding,state.sounding);
  }
  assert.deepEqual(JSON.parse(encodeCircuit(state)),{...original,sounding:beacons.map(v=>v.id)});
  assert.equal(seaGoal(sea,state),channel);
  for(const sounding of [['0'],[beacons[0].id,beacons[0].id],[-1],[null],null,1,[channel.id],state.sounding.concat('7')]){
    assert.equal(readCircuit(JSON.stringify({...original,sounding})),null);
  }
});

test('the harbour remembers the last pier and rejects stale commands from another pier or screen',()=>{
  const state=freshCircuit(),saved=[];
  let view='dock',focus=westBerth,other;
  const ui=harbour({state,show:(v,_,p)=>{view=v;focus=p;},travel:v=>other=v,button:id=>id,
    save:()=>saved.push(encodeCircuit(state)),has3D:()=>false,layer:{querySelector:()=>null},face(){},
    backToDock:p=>{view='dock';focus=p;},toIslands:()=>{view='isles';}});
  const action=id=>ui.command('sea-'+id,view,focus);
  action('open');
  assert.equal(view,'dock');
  ui.command('sea-open','map');
  assert.equal(other,closestBerth(state));
  const route=planJourney(state,other,'foot');
  for(const p of docks)assert.ok(planJourney(state,p,'foot').metres>=route.metres);
  state.spot=gate(westBerth);
  action('open');
  const stale=focus;
  assert.equal(view,'sea-chart');
  action('mark-9');
  assert.equal(view,'sea-stop');
  assert.deepEqual(state.spot,gate(westBerth));
  assert.ok(ui.back(view));
  assert.equal(view,'sea-chart');
  action('mark-8');
  assert.equal(focus,berths[2].dock);
  assert.equal(view,'dock');
  action('open');
  assert.equal(view,'sea-chart');
  ui.command('sea-islands','sea-stop',stale);
  assert.equal(view,'sea-chart');
  action('mark-0');
  action('islands');
  assert.equal(view,'sea-stop');
  action('exit');
  assert.equal(view,'dock');
  assert.equal(focus,docks[2]);
  assert.deepEqual(state.spot,gate(docks[2]));
  assert.equal(saved.length,4);
  assert.deepEqual(state.history,[]);
});
