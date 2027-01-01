import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { freshCircuit,encodeCircuit,distance,gate } from '../src/content/StarCircuit.js';
import { railArrival,railStops } from '../src/content/StarTransit.js';
import { boardingZ,platformEdge,platformY,gateZ,gateLanes,escalatorX,flight,topZ,
  stationPosition,stationHeight,stationStep,stationTrain,stationDesk,booking,stairsTop,
  stationArea,inStation,stationSegment,throughStation,displayCards,counterZ,counterGap } from '../src/content/StarStation.js';
import { stationHall,stationCamera,stationPick } from '../src/ui/StarStationHall.js';
import { doorPositions } from '../src/ui/StarCityMonorail.js';
import { createTransitUI } from '../src/ui/StarTransitUI.js';
import { posters } from '../src/content/StarPosters.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
const sides=[-1,1],point=(x,z)=>({x,z});
test('five lanes, three flights, six kiosks and eight doors are mutually accessible without crossing solid walls',()=>{
  const places=[booking,stairsTop,
    ...gateLanes.map(x=>point(x,gateZ)),
    ...[0,-escalatorX,escalatorX].flatMap(x=>[-1,-5,-9].map(z=>point(x,z))),
    ...sides.flatMap(s=>[-1,0,1].map(i=>stationDesk(point(7*s,counterZ+i*counterGap)))),
    ...doorPositions.map(x=>point(x,boardingZ))];
  assert.equal(places.length,30);
  for(const a of places)for(const b of places){
    const path=throughStation(a,b);
    let p=a;
    for(const q of path){
      assert.ok(stationSegment(p,q));
      for(let j=1;j<=20;j++)assert.ok(inStation(point(p.x+(q.x-p.x)*j/20,p.z+(q.z-p.z)*j/20)));
      p=q;
    }
    assert.equal(p,b);
  }
  for(const x of gateLanes)assert.ok(stationSegment(point(x,7),point(x,2)));
  for(const x of [-6,-3.6,-1.2,1.2,3.6,6])assert.ok(!stationSegment(point(x,7),point(x,2)));
  assert.equal(stationSegment(point(0,-1),point(escalatorX,-1)),false);
  assert.deepEqual(throughStation(booking,point(1,platformEdge)),[]);
  assert.equal(inStation({x:NaN,z:0}),false);
  const a=point(0,boardingZ);
  assert.equal(stationStep(a,0,-1),a);
  close(stationHeight(-flight),platformY/2);
  close(stationHeight(topZ),platformY);
  close(stationHeight(1),0);
});

function control(reduced=false,three=true){
  const state=freshCircuit(),log={},fields=new Map();
  const field=s=>{
    if(!fields.has(s))fields.set(s,{focus(){}});
    return fields.get(s);
  };
  const ui=createTransitUI({state,has3D:()=>three,reduced,layer:{querySelector:field},button:id=>id,
    show:(view,html,focus)=>Object.assign(log,{view,html,focus}),
    save:()=>{log.saved=encodeCircuit(state);},face:()=>{},
    travel:point=>{log.target=point;},walk:()=>{log.view='walk';}
  });
  const tick=(keys=[],dt=.05,stick)=>ui.explore(dt,dt,new Set(keys),stick);
  function until(done){
    for(let i=0;i<620&&!done();i++)tick();
    assert.ok(done(),JSON.stringify(log.focus));
  }
  function visit(){
    ui.command('hall-enter');
    assert.equal(log.target.kind,'hall');
    state.spot=gate(log.target);
    ui.interact(log.target);
    assert.equal(log.view,'concourse');
    return log.focus;
  }
  return {state,log,ui,field,tick,until,visit};
}

test('the hall is optional, uses local position and connects to all four express trains in either motion mode',()=>{
  assert.doesNotMatch(control(false,false).ui.menu(),/hall-enter/);
  for(const reduced of [true,false])for(const stop of railStops.slice(1)){
    const {state,log,ui,visit,until,tick}=control(reduced);
    assert.match(ui.menu(),/hall-enter/);
    const p=visit(),origin=encodeCircuit(state);
    ui.command('hall-camera');
    assert.equal(p.first,true);
    tick(['k']);
    assert.ok(p.pitch>0);
    tick(['home']);
    assert.equal(p.pitch,0);
    ui.command('hall-action');
    until(()=>!p.path.length);
    assert.equal(stationArea(p),'Quai central');
    assert.equal(distance(p,stairsTop),0);
    ui.command('hall-action');
    assert.ok(p.menu);
    ui.command('hall-to-'+stop.index);
    until(()=>!p.path.length);
    assert.equal(p.z,boardingZ);
    assert.ok(doorPositions.includes(p.x));
    assert.equal(Math.sign(p.x),stop.index%2?-1:1);
    p.passage=1;
    ui.command('hall-action');
    assert.ok(!p.entering);
    assert.equal(encodeCircuit(state),origin);
    until(()=>stationTrain(p).open===1);
    ui.command('hall-action');
    until(()=>log.view==='rail');
    assert.ok(log.focus.passenger&&!log.focus.north);
    assert.equal(log.saved,origin);
    assert.equal(log.focus.to,stop.index);
    ui.arrive();
    assert.equal(log.view,'walk');
    assert.deepEqual(state.spot,railArrival(stop.index));
    assert.equal(encodeCircuit(state),log.saved);
    assert.doesNotMatch(ui.menu(),/hall-enter/);
  }
});

test('both escalators carry a stationary traveller, directional controls interrupt guidance, leaving cancels boarding',()=>{
  const {ui,log,tick,until,visit,state}=control();
  const p=visit();
  ui.command('hall-action');
  tick();
  tick([], .1,{x:.9,z:0});
  assert.ok(p.x>0&&!p.path.length);
  ui.pick(point(-escalatorX,-.31));
  until(()=>!p.path.length);
  until(()=>p.z===topZ);
  close(p.y,platformY);
  ui.pick(point(escalatorX,topZ+.34));
  until(()=>!p.path.length);
  until(()=>p.z===0);
  close(p.y,0);
  ui.command('hall-return');
  until(()=>!p.path.length);
  assert.equal(distance(p,booking),0);
  ui.pick(point(doorPositions[1],boardingZ));
  until(()=>!p.path.length&&stationTrain(p).open===1);
  ui.command('hall-action');
  ui.command('hall-to-2');
  ui.command('hall-action');
  assert.ok(p.entering);
  ui.leave();
  tick([],2);
  assert.equal(log.view,'walk');
  assert.deepEqual(state.spot,railArrival(0));
});

test('visible kiosks show real public Deck entries, and a free ticket guides through the gates',()=>{
  const {ui,field,until,visit,state}=control();
  const p=visit(),prior=encodeCircuit(state);
  for(const s of sides)for(const [i,id] of displayCards.entries()){
    const origin=new T.Vector3(0,65.6,counterZ+(i-1)*counterGap);
    const desk=stationPick(new T.Ray(origin,new T.Vector3(s,0,0)));
    assert.equal(desk.index,i);
    ui.pick(desk);
    until(()=>!p.path.length);
    if(s<0){
      assert.equal(p.poster,true);
      assert.ok(field('.station-poster').innerHTML.includes(posters[id].icon));
    }else assert.equal(p.menu,true);
    if(s<0||i<2)ui.command('hall-action');
  }
  ui.command('hall-to-3');
  until(()=>!p.path.length);
  assert.equal(p.z,boardingZ);
  assert.ok(doorPositions.includes(p.x));
  assert.equal(p.to,3);
  assert.equal(encodeCircuit(state),prior);
});

test('picking resolves both sloping flights and only the stopped train gives access to all eight doors',()=>{
  let last=-Infinity;
  for(let passage=0;passage<5;passage+=.01){
    const train=stationTrain({passage});
    assert.ok(train.x>=last&&train.x<=0);
    if(train.open>0)close(train.x,0);
    last=train.x;
  }
  for(const z of [11,3.8,-1.7,-5.15,-7.2,-12.1,-16.8]){
    const ray=new T.Ray(new T.Vector3(0,77,z),new T.Vector3(0,-1,0));
    const q=stationPick(ray);
    assert.ok(q);
    close(q.z,z);
  }
  for(const x of doorPositions){
    const ray=new T.Ray(new T.Vector3(x,65+platformY,-14.5),new T.Vector3(0,0,-1));
    assert.equal(stationPick(ray,{open:.99}),undefined);
    assert.deepEqual(stationPick(ray,{open:1}),point(x,boardingZ));
  }
});

test('the hall builds lazily, operates every turnstile, and hides passengers on exit',()=>{
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone(),hero={root:new T.Group(),update(){}};
  const camera=new T.PerspectiveCamera(67,1.66,.08,355);
  const hall=stationHall(scene,true,false);
  const p=stationPosition();
  const draw=()=>hall.draw('concourse',p,camera,eye,aim,hero,3,3,0);
  assert.equal(scene.children.length,0);
  draw();
  const train=scene.getObjectByName('Rame à quai'),fins=scene.getObjectByName('Gare · portillons automatiques');
  assert.equal(train.visible,false);
  assert.equal(fins.count,10);
  const m=new T.Matrix4(),v=new T.Vector3();
  for(const [i,x] of gateLanes.entries()){
    p.x=x;p.z=gateZ;draw();
    for(let j=0;j<5;j++){
      fins.getMatrixAt(j*2,m);
      v.setFromMatrixScale(m);
      assert.equal(v.x<.3,i===j);
    }
  }
  Object.assign(p,stairsTop,{passage:5,y:platformY});
  draw();
  hall.walkers(3,camera,p);
  assert.equal(train.visible,true);
  assert.equal(train.getObjectByName('Gare · reflets des baies').count,20);
  assert.equal(train.getObjectByName('Gare · aménagement des voitures').count,12);
  hall.draw('walk');
  assert.ok(scene.children.every(group=>!group.visible));
  draw();
  assert.equal(scene.getObjectByName('Rame à quai'),train);
});

test('the shoulder camera frames the traveller throughout the climb on phone and desktop',()=>{
  const eye=new T.Vector3(),aim=eye.clone(),hero={root:new T.Group()};
  for(const aspect of [.44,1,1.78,2.4]){
    const camera=new T.PerspectiveCamera(aspect<.85?77:67,aspect,.08,355);
    const p=stationPosition();
    for(const x of [0,-escalatorX,escalatorX])for(let z=12;z> -16;z-=.25)for(const yaw of [0,Math.PI]){
      Object.assign(p,{x,z,yaw,y:stationHeight(z)});
      stationCamera(p,camera,eye,aim,hero);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      if(hero.root.visible)for(const h of [.02,2.06]){
        const v=hero.root.position.clone();
        v.y+=h;
        v.project(camera);
        assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<.98,JSON.stringify({x,z,yaw,aspect,v}));
      }
    }
  }
});

test('les sièges, affiches, portillons et distributeurs laissent passer la caméra en biais',()=>{
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone(),hero={root:new T.Group(),update(){}};
  const camera=new T.PerspectiveCamera(67,1.66,.08,355);
  const hall=stationHall(scene,true,false),p={...stationPosition(),passage:5};
  hall.draw('concourse',p,camera,eye,aim,hero,3,3);
  scene.updateMatrixWorld(true);
  const platform=scene.getObjectByName('Centre · gare haute');
  const objects=[],transform=new T.Matrix4(),ray=new T.Ray(),local=new T.Ray(),hit=eye.clone();
  for(const item of platform.children){
    if(!item.isInstancedMesh||item.material.transparent)continue;
    item.geometry.computeBoundingBox();
    const box=item.geometry.boundingBox;
    for(let i=0;i<item.count;i++){
      item.getMatrixAt(i,transform);
      transform.premultiply(item.matrixWorld);
      objects.push({box,transform:transform.clone(),inv:transform.clone().invert()});
    }
  }
  const positions=[
    [-16.654,-12.031,5.541,-.25],[18.75,-13.376,5.417,.31],
    [10.336,-15.364,5.76,0],[-10.042,-16.116,.097,.52],
    [-5.149,-2.785,6,-.45],[5.549,1.287,2.116,0],
    [-5.35,4.183,3.596,-.25],[7.405,.939,2.872,-.25],
    [-16.365,-14.388,.876,-.25],[15.84,-11.559,2.248,0],
    [-4.498,-8.379,3.686,0],[3.804,8.531,.95,-.25]
  ];
  for(const aspect of [.46,1.76])for(const [x,z,yaw,pitch] of positions){
    camera.aspect=aspect;
    Object.assign(p,{x,z,yaw,pitch,y:stationHeight(z)});
    assert.ok(inStation(p));
    stationCamera(p,camera,eye,aim,hero);
    ray.origin.copy(eye);
    const length=ray.direction.set(x,65.653+p.y,z).sub(eye).length();
    ray.direction.normalize();
    for(const {box,transform,inv} of objects){
      local.copy(ray).applyMatrix4(inv);
      assert.equal(box.containsPoint(local.origin),false);
      if(!local.intersectBox(box,hit))continue;
      assert.ok(hit.applyMatrix4(transform).distanceTo(eye)>=(hero.root.visible?length:.115));
    }
  }
});
