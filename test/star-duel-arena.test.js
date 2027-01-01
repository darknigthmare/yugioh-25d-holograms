import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { createDuelArena,arenaCamera,arenaWalkingCamera } from '../src/ui/StarDuelArena.js';
import { arenaPlace,arenaStations,arenaEntrance,arenaTarget,arenaStep,arenaWalkable,
  arenaPoint,arenaBounds,arenaOperators,arenaVisitStations } from '../src/content/StarDuelArena.js';
import { arenaVisit } from '../src/ui/StarDuelArenaVisit.js';

const idle=new Set();
test('an enlarged projection arena retains human-sized consoles and LP segments',()=>{
  const scene=new T.Scene(),regular=createDuelArena(scene,true),large=createDuelArena(scene,true,{deviceScale:1/3.2});
  large.root.scale.setScalar(3.2);regular.prepare();large.prepare();
  regular.root.updateWorldMatrix(true,true);large.root.updateWorldMatrix(true,true);
  const read=arena=>{
    const surface=arena.root.getObjectByName('Arène · plateforme, pupitres et projecteurs');
    const p=surface.geometry.attributes.position,c=surface.geometry.attributes.color,tint=new T.Color(0x9f3143),box=new T.Box3(),v=new T.Vector3();
    for(let i=0;i<p.count;i++)if(p.getZ(i)>0&&Math.abs(c.getX(i)-tint.r)+Math.abs(c.getY(i)-tint.g)+Math.abs(c.getZ(i)-tint.b)<1e-5)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(surface.matrixWorld));
    assert.ok(!box.isEmpty());return box.getSize(new T.Vector3()).x;
  };
  assert.ok(Math.abs(read(regular)-1.79)<1e-5);assert.ok(Math.abs(read(large)-1.79)<1e-5);
  const a=new T.Matrix4(),b=new T.Matrix4(),x=new T.Vector3(),y=new T.Vector3();
  for(let i=0;i<84;i++){
    const own=regular.root.getObjectByName('Arène · points de vie publics'),other=large.root.getObjectByName('Arène · points de vie publics');
    own.getMatrixAt(i,a);a.premultiply(own.matrixWorld);other.getMatrixAt(i,b);b.premultiply(other.matrixWorld);
    x.setFromMatrixScale(a);y.setFromMatrixScale(b);assert.ok(x.distanceTo(y)<1e-6);
  }
  regular.dispose();large.dispose();
});
test('all four stations remain reachable around the playing surface and the cockpit shells',()=>{
  for(const from of arenaStations)for(const to of arenaStations){
    const p={...arenaEntrance(),x:from.x,z:from.z};
    arenaTarget(p,to);
    for(let i=0;p.aim&&i<2000;i++){
      arenaStep(p,.016,.016,idle,null,false);
      assert.ok(arenaWalkable(p),from.id+' → '+to.id);
    }
    assert.equal(p.aim,null,from.id+' → '+to.id);
    assert.equal(p.destination,null);
    assert.equal(p.selection,to);
    assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.002);
  }
  const p=arenaEntrance();
  arenaTarget(p,arenaStations[1]);
  arenaStep(p,.1,.1,new Set(['w']),null,false);
  assert.equal(p.aim,null);
  assert.equal(p.destination,null);
  arenaTarget(p,{x:0,z:0});
  assert.equal(p.aim,null);
});

test('steering and direct floor taps cannot enter the field, either cockpit, or the dome walls',()=>{
  let seed=5;
  const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
  const p=arenaEntrance();
  for(let i=0;i<12000;i++){
    p.yaw=rng()*2*Math.PI;
    const point=arenaPoint(p.x+(rng()-.5)*12,p.z+(rng()-.5)*12,p);
    assert.ok(arenaWalkable(point));
    arenaStep(p,.016,.016,idle,{x:rng()*2-1,z:rng()*2-1},false);
    assert.ok(arenaWalkable(p));
  }
  assert.ok(Math.abs(p.x)<=arenaBounds.x&&Math.abs(p.z)<=arenaBounds.z);
});

test('each quality mounts exactly twenty fields, ten physical trays per cockpit, and truthful LP',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),eye=new T.Vector3(0,2,0);
    const arena=createDuelArena(scene,eco);
    assert.equal(arena.root.children.length,0);
    arena.draw(0,new T.Vector3(100,50,100));
    assert.equal(arena.root.children.length,0);
    arena.draw(0,eye,{active:true,lp:[8000,2700],occupied:[[0,2],[]],dt:.1});
    assert.deepEqual(arena.lifePoints,[8000,2700]);
    assert.equal(arena.anchors.length,2);
    assert.equal(arena.anchors.flat().length,10);
    assert.equal(arena.spellAnchors.flat().length,10);
    assert.ok(arena.anchors[0].every(a=>a.position.z>0));
    assert.ok(arena.anchors[1].every(a=>a.position.z<0));
    const marks=arena.root.getObjectByName('Arène · vingt emplacements holographiques');
    assert.equal(marks.count,80);
    const actual=new T.Color(),occupied=new T.Color(0xe5ffad);
    marks.getColorAt(0,actual);
    assert.ok(actual.toArray().every((x,i)=>Math.abs(x-occupied.toArray()[i])<1e-6));
    const sizes=[];
    arena.root.traverse(o=>{
      if(!o.isMesh)return;
      sizes.push(o.geometry.attributes.position.count);
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      const positions=o.geometry.attributes.position,index=o.geometry.index;
      for(const i of index?.array||[])assert.ok(i<positions.count);
      const matrix=new T.Matrix4();
      if(o.isInstancedMesh)for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix);assert.ok(matrix.elements.every(Number.isFinite));
      }
    });
    assert.equal(sizes.length,5);
    const count=arena.root.children.length;
    arena.draw(1,eye,{active:true,lp:[0,12000],occupied:[[],[4]]});
    assert.deepEqual(arena.lifePoints,[0,12000]);
    assert.equal(arena.root.children.length,count);
    arena.draw(2,eye,{visit:true,lp:[-1,Number.NaN]});
    assert.deepEqual(arena.lifePoints,[null,null]);
    arena.draw(3,eye,{visit:true,lp:[9999999,undefined]});
    assert.deepEqual(arena.lifePoints,[null,null]);
    const resources=new Set();arena.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
    let disposed=0;for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);
    arena.dispose();arena.dispose();arena.draw(5,eye,{active:true});
    assert.equal(disposed,resources.size);
    assert.equal(scene.children.length,0);
    assert.equal(arena.root.children.length,0);
  }
});

test('station cameras stay finite across phone and desktop and picking resolves the actual station',()=>{
  const scene=new T.Scene(),arena=createDuelArena(scene,true,{reduced:true});
  const eye=new T.Vector3(),aim=new T.Vector3();
  for(const aspect of [320/820,390/820,.86,1,1.77,2.4])for(let shot=0;shot<4;shot++){
    arenaCamera(shot,eye,aim,aspect);
    assert.ok(eye.toArray().every(Number.isFinite));
    assert.ok(aim.toArray().every(Number.isFinite));
    assert.ok(eye.distanceTo(aim)>.9);
    assert.ok(eye.z> -28.81&&eye.z< -18.72,'The station camera must remain in front of the rear wall and behind the entrance panel.');
    const camera=new T.PerspectiveCamera(aspect<.85?77:67,aspect,.06,525);
    camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld(true);
    arena.draw(0,eye,{visit:true,active:true,lp:[2000,4000]});
    assert.ok(arena.root.visible);
    assert.deepEqual(arena.lifePoints,[2000,4000]);
  }
  for(const station of arenaStations){
    const control=station.control||{...station,y:.9};
    const target=new T.Vector3(arenaPlace.x+control.x,control.y,arenaPlace.z+control.z);
    const origin=target.clone().add(new T.Vector3(0,2.5,0));
    assert.equal(arena.pick(new T.Ray(origin,new T.Vector3(0,-1,0))),station);
  }
  const floorRay=new T.Ray(new T.Vector3(arenaPlace.x+4.9,3,arenaPlace.z),new T.Vector3(0,-1,0));
  assert.equal(arena.pick(floorRay),null);
  assert.deepEqual(arena.pick(floorRay,true),{x:4.9,z:0,kind:'floor'});
  arena.draw(0,new T.Vector3(200,2,200));
  assert.equal(arena.pick(new T.Ray(new T.Vector3(0,2,-25),new T.Vector3(0,-1,0))),null);
  arena.dispose();
});

test('walking cameras follow the visitor and keep the eye inside the actual hall',()=>{
  const eye=new T.Vector3(),aim=eye.clone();
  for(const first of [true,false])for(const point of [...arenaStations,arenaEntrance()])
    for(let i=0;i<16;i++)for(const aspect of [.4,.48,1,1.77,2.4]){
      const focus={...point,first,yaw:i*Math.PI/8,pitch:.14};
      const saved=structuredClone(focus);
      arenaWalkingCamera(focus,eye,aim,aspect);
      assert.deepEqual(focus,saved);
      assert.ok(eye.distanceTo(aim)>.9);
      assert.ok(Math.abs(eye.x-arenaPlace.x)<=6.42&&Math.abs(eye.z-arenaPlace.z)<=5.43);
      assert.ok(eye.y>arenaBounds.y+1.6&&eye.y<arenaBounds.y+2.5);
      assert.ok(eye.z> -28.81);
      if(Math.abs(eye.x)>3.76)assert.ok(eye.z< -18.94,'The side aisle must stay behind the entrance pillars.');
      if(first){
        assert.ok(Math.abs(eye.x-arenaPlace.x-point.x)<1e-8);
        assert.ok(Math.abs(eye.z-arenaPlace.z-point.z)<1e-8);
      }
    }
});

test('the visit routes touch and keyboard through the same stations and enforces the final unlock',()=>{
  for(const unlocked of [true,false]){
    const scene={},attrs={},power={setAttribute:(k,v)=>attrs.power=v},view={setAttribute:(k,v)=>attrs.view=v},status={};
    const visit=arenaVisit({
      show:(mode,html,focus)=>Object.assign(scene,{mode,html,focus}),
      walk:()=>scene.mode='walk',button:(id,text)=>'<button data-city="'+id+'">'+text+'</button>',
      layer:{querySelector:s=>s.includes('arena-power')?power:s.includes('arena-view')?view:status},
      has3D:()=>true,canDuel:()=>unlocked,challenge:()=>scene.started=true,reduced:true
    });
    assert.equal(visit.command('arena-power','walk'),false);
    visit.enter();
    assert.equal(scene.mode,'arena');
    assert.ok(scene.html.includes('sea-stick'));
    visit.command('arena-power','arena');assert.equal(scene.focus.active,true);assert.equal(attrs.power,'true');
    visit.command('arena-view','arena');assert.equal(scene.focus.first,true);assert.equal(attrs.view,'true');
    for(const station of arenaStations.slice(0,3)){
      visit.pick(station);
      for(let i=0;scene.focus.aim&&i<2000;i++)visit.tick(scene.focus,.016,.016,idle,null);
      assert.equal(scene.focus.shot,station.shot);
      assert.equal(status.textContent,station.title);
      visit.command('arena-walk','arena');
      visit.tick(scene.focus,.05,.05,new Set(['w']),null);
      assert.equal(scene.focus.shot,-1);
    }
    visit.command('arena-duel','arena');
    assert.equal(!!scene.started,unlocked);
    visit.pick(arenaStations[3]);
    for(let i=0;scene.mode==='arena'&&i<2000;i++)visit.tick(scene.focus,.016,.016,idle,null);
    assert.equal(scene.mode,'walk');
  }
});

test('classic and double arenas put two or four full-size operators behind their desks and restore their street poses',()=>{
  const scene=new T.Scene(),arena=createDuelArena(scene,false,{reduced:true});
  const actors=Array.from({length:4},(_,i)=>({root:new T.Object3D(),update(){},duelPose(t,params){this.lp=params.lp;}}));
  const originals=actors.map((a,i)=>{
    a.root.position.set(i+11,2,i+30);a.root.rotation.y=i*.4;a.root.scale.setScalar(1.1);a.root.visible=!!(i%2);
    return {p:a.root.position.clone(),q:a.root.quaternion.clone(),s:a.root.scale.clone(),visible:a.root.visible};
  });
  for(const variant of ['classic','double','classic']){
    arena.setVariant(variant);arena.draw(0,new T.Vector3(0,4,-20),{visit:true,lp:[8000,4000,3000,2000]});
    const positions=arenaOperators(variant);
    assert.equal(arena.operators.length,variant==='double'?4:2);
    arena.placeActors(actors,0,{active:true,lp:[8000,4000,3000,2000]});
    for(let i=0;i<positions.length;i++){
      const a=actors[i].root,p=positions[i];
      assert.deepEqual(a.position.toArray(),[arenaPlace.x+p.x,p.y,arenaPlace.z+p.z]);
      assert.ok(a.scale.equals(new T.Vector3(1,1,1)));
      const toward=new T.Vector3(-p.x,0,-p.z).normalize();
      assert.ok(new T.Vector3(0,0,1).applyQuaternion(a.quaternion).dot(toward)>.999);
      assert.equal(actors[i].lp,[8000,4000,3000,2000][i]);
    }
    assert.equal(arena.lifePoints.length,positions.length);
    for(const target of arenaVisitStations(variant)){
      const control=target.control||{...target,y:arenaBounds.y+.9};
      const origin=new T.Vector3(arenaPlace.x+control.x,control.y+2.5,arenaPlace.z+control.z);
      assert.equal(arena.pick(new T.Ray(origin,new T.Vector3(0,-1,0)))?.id,target.id);
      const point={...arenaEntrance(),variant};arenaTarget(point,target);
      for(let j=0;point.aim&&j<1500;j++)arenaStep(point,.016,.016,idle,null,true);
      assert.equal(point.aim,null);assert.equal(point.selection,target);
    }
  }
  arena.restoreActors();
  for(let i=0;i<4;i++){
    const a=actors[i].root,p=originals[i];
    assert.ok(a.position.equals(p.p)&&a.quaternion.equals(p.q)&&a.scale.equals(p.s));
    assert.equal(a.visible,p.visible);
  }
  arena.dispose();assert.equal(scene.children.length,0);
});
