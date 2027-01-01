import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {duelTower,towerBase,liftY} from '../src/ui/StarDuelTower.js';
import {liftHeight,replayAscent} from '../src/content/StarAscent.js';
import {titleScene} from '../src/ui/StarCityTitle.js';

function setup(eco,reduced){
  const scene=new T.Scene();
  const tower=duelTower(scene,eco,reduced,[]);
  const camera=new T.PerspectiveCamera(59,16/9,.06,525);
  const eye=new T.Vector3(),aim=eye.clone(),sun=new T.Vector3(.5,.4,-.79).normalize();
  const actor=()=>({root:new T.Object3D(),update(t){this.time=t;},duelPose(value,params){this.console=params;}});
  const hero=actor(),people=Array.from({length:12},()=>({actor:actor()}));
  function draw(t){
    tower.draw(t,.15,sun,eye);
    scene.updateMatrixWorld(true);
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    assert.ok(eye.distanceTo(aim)>1.5);
    assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    const result=[];
    for(let i=0;i<4;i++){
      const m=new T.Matrix4();
      tower.lifts.getMatrixAt(i,m);
      assert.ok(Math.abs(m.determinant()-1)<1e-5);
      const p=new T.Vector3().setFromMatrixPosition(m);
      assert.ok(Math.abs(Math.hypot(p.x,p.z)-17.42)<1e-4);
      result.push(p.applyMatrix4(tower.root.matrixWorld));
    }
    return result;
  }
  return {tower,eye,aim,camera,hero,people,draw};
}
const ratios=[320/820,390/820,.86,1,16/9,2.38];

test('the approach shows four cabins attached to independent rails and feet on the chosen deck',()=>{
  for(const eco of [true,false]){
    const {tower,eye,aim,camera,hero,draw}=setup(eco,false);
    for(const ratio of ratios){
      const last=[-71,-71,-71,-71];
      camera.aspect=ratio;
      for(let j=0;j<=148;j++){
        const t=j/20;
        tower.arrival(t,camera,eye,aim,hero,t);
        const p=draw(t);
        for(let i=0;i<4;i++){
          const y=p[i].y-towerBase.height;
          assert.ok(Math.abs(y-liftY(t,i))<1e-5);
          assert.ok(y>=last[i]-1e-6&&y<0);
          last[i]=y;
        }
        assert.ok(hero.root.position.distanceTo(p[0].add(new T.Vector3(0,.068,0)))<1e-5);
        assert.equal(hero.console.lp,8000);
        if(t>=2.23&&t<5.24){
          const face=hero.root.position.clone().add(new T.Vector3(0,1.52,0)).project(camera);
          assert.ok(Math.abs(face.x)<.65&&Math.abs(face.y)<.8&&face.z<1);
        }
      }
      assert.ok(last.every(h=>Math.abs(h+.2)<1e-5));
    }
  }
});

test('each observer follows the correct LP cabin with and without motion',()=>{
  for(const reduced of [true,false]){
    const {tower,eye,aim,camera,hero,people,draw}=setup(reduced,reduced);
    const match=replayAscent([1,2]),from=match.seats.map(()=>-71);
    for(const ratio of ratios)for(let observer=0;observer<4;observer++){
      camera.aspect=ratio;
      const previous=from.slice();
      for(const dt of [0,.15,.4,.58,1.1,1.43,1.53,2.6]){
        tower.race({match,observer,from},camera,eye,aim,hero,people,3,dt);
        const positions=draw(dt);
        for(const [i,p] of positions.entries()){
          const seat=match.seats[i],h=p.y-towerBase.height,target=liftHeight(seat);
          const actor=i?people[seat.host].actor:hero;
          assert.ok(h>=previous[i]-1e-5&&h<=target+1e-5);
          previous[i]=h;
          if(reduced||dt>=1.53)assert.ok(Math.abs(h-target)<1e-5);
          assert.ok(actor.root.position.distanceTo(p.add(new T.Vector3(0,.068,0)))<1e-5);
          assert.equal(actor.console.lp,seat.lp);
          assert.deepEqual(actor.console.occupied,seat.card?[2]:[]);
          if(observer===i){
            const face=actor.root.position.clone().add(new T.Vector3(0,1.6,0)).project(camera);
            assert.ok(Math.abs(face.x)<.89&&Math.abs(face.y)<.86&&face.z<1);
          }
        }
      }
    }
  }
});

test('summit geometry loads only nearby, reuses its buffers and leaves no stale race poses',()=>{
  const {tower,eye,aim,camera,hero,people,draw}=setup(false,false);
  const roof=()=>tower.root.getObjectByName('Tour de Duel · arène');
  eye.set(0,2,0);
  aim.copy(tower.root.position);
  draw(0);
  assert.equal(roof(),undefined);
  tower.race({match:replayAscent([]),observer:0},camera,eye,aim,hero,people,1);
  assert.ok(draw(1).every(p=>Math.abs(p.y-13)<1e-5));
  const top=roof();
  assert.ok(top.visible);
  eye.set(0,2,0);
  assert.ok(draw(2).every(p=>Math.abs(p.y-83.8)<1e-5));
  assert.equal(top.visible,false);
  const revision=tower.lifts.instanceMatrix.version;
  tower.draw(3,.23,new T.Vector3(0,.8,-.4),tower.root.position);
  assert.equal(top,roof());
  assert.equal(top.visible,true);
  assert.equal(tower.lifts.instanceMatrix.version,revision);
});
test('the three championship shots share a single podium and keep the actors and trophy in frame',()=>{
  for(const eco of [true,false]){
    const {tower,eye,aim,camera,hero,people}=setup(eco,false);
    const scene=new T.Scene();
    const prize=titleScene(scene,tower.lifts.material,eco);
    const world=new T.Vector3();
    const inside=(p,label)=>{
      const v=world.copy(p).project(camera);
      assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,label+' '+v.toArray());
    };
    for(const aspect of ratios)for(const finalist of [4,6,7])for(const cut of [0,1,2]){
      camera.aspect=aspect;
      camera.fov=aspect<.84?65:57;
      camera.updateProjectionMatrix();
      for(let i=0;i<=24;i++){
        const u=i/24;
        const label='aspect '+aspect+' cut '+cut+' phase '+u;
        prize({u,cut,finalist},camera,eye,aim,hero,people,u*5,false);
        const [podium]=scene.children;
        assert.equal(scene.children.length,1);
        assert.equal(podium.children.length,2);
        assert.equal(podium.visible,true);
        assert.equal(podium.children[1].visible,cut!==1);
        assert.equal(people[finalist].ready,false);
        camera.position.copy(eye);
        camera.lookAt(aim);
        camera.updateMatrixWorld(true);
        const at=(p,h)=>world.copy(p).setY(p.y+h);
        inside(at(podium.position,1.837),label+' gem');
        inside(at(podium.position,.84),label+' base');
        inside(at(hero.root.position,1.748),label+' champion');
        inside(at(people[finalist].actor.root.position,1.748),label+' challenger');
      }
    }
    prize(null);
    assert.equal(scene.children[0].visible,false);
    const [cup,confetti]=scene.children[0].children;
    assert.equal(cup.material,tower.lifts.material);
    assert.equal(confetti.count,eco?104:328);
    assert.ok(cup.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(confetti.instanceMatrix.array.every(Number.isFinite));
  }
});
