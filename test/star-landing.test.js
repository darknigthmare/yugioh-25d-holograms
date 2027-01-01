import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { land,landingArea,landingStops,islandTarget,moveAshore,pierHint,onLanding,landingPoint } from '../src/content/StarLanding.js';
import { duelTower,towerBase } from '../src/ui/StarDuelTower.js';

test('the service pier offers continuous movement along both arms without leaving the deck',()=>{
  let seed=488;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  assert.ok(Math.abs(landingArea-509.3008)<1e-6);
  const keys=new Set();
  for(const reduced of [true,false]){
    const p=land();
    assert.ok(onLanding(p));
    for(let i=0;i<180;i++){
      p.x=rand()*54-27;p.z=rand()*20-33;
      Object.assign(p,landingPoint(p.x,p.z));
      assert.ok(onLanding(p));
      const goal=landingStops[i%3];
      islandTarget(p,goal);
      for(let j=0;j<800&&p.aim;j++){
        const old={x:p.x,z:p.z};
        const t=.017+rand()*.16;
        moveAshore(p,Math.min(t,.15),t,keys,null,reduced);
        assert.ok(Math.hypot(p.x-old.x,p.z-old.z)<=4.77*t+.0001);
        assert.ok(onLanding(p));
        for(let k=1;k<4;k++)assert.ok(onLanding({x:old.x+(p.x-old.x)*k/4,z:old.z+(p.z-old.z)*k/4}));
      }
      assert.equal(p.aim,null);
      assert.equal(p.destination,null);
      assert.equal(pierHint(p).post,goal);
      assert.equal(pierHint(p).near,true);
      assert.ok(pierHint(p).distance<.00001);
    }
    for(let i=0;i<9000;i++){
      const v=rand()*6.28;
      moveAshore(p,.125,.125,keys,{x:Math.cos(v),z:Math.sin(v)},reduced);
      assert.ok(onLanding(p));
    }
  }
});

test('manual movement interrupts a two-stage trip and a tap outside the pier clears both legs',()=>{
  const keys=new Set(['z']),p=land();
  islandTarget(p,landingStops[2]);
  assert.ok(p.aim&&p.destination);
  moveAshore(p,.143,.143,keys,null,false);
  assert.equal(p.aim,null);
  assert.equal(p.destination,null);
  islandTarget(p,landingStops[1]);
  islandTarget(p,{x:0,z:-35});
  assert.equal(p.aim,null);
  assert.equal(p.destination,null);
  assert.ok(onLanding(p));
});

test('the expanded island is streamed near the tower, buffered once and hidden across the harbour',()=>{
  for(const eco of [true,false]){
    const tower=duelTower(new T.Scene(),eco,false,[]);
    const view=new T.Vector3(),sun=new T.Vector3(.69,.45,-.77).normalize();
    const draw=()=>tower.draw(0,.15,sun,view);
    const dock=()=>tower.root.getObjectByName('Ancienne base · quai des finales');
    draw();
    assert.equal(dock(),undefined);
    view.set(51,4,-234);
    draw();
    const base=dock();
    const {index,attributes:{position}}=base.geometry;
    assert.ok(index.count/3<=(eco?9400:13000));
    const a=new T.Vector3(),b=a.clone(),c=a.clone(),v=a.clone();
    const triangle=new T.Triangle(a,b,c);
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(position,index.getX(i));
      b.fromBufferAttribute(position,index.getX(i+1));
      c.fromBufferAttribute(position,index.getX(i+2));
      assert.ok(triangle.getArea()>1e-6,'island triangle '+i/3);
      triangle.getMidpoint(v);
      if(v.y+towerBase.height>3.32&&v.y+towerBase.height<5.13){
        assert.ok(!onLanding(v),'obstruction '+v.toArray());
      }
    }
    view.set(0,0,0);draw();
    assert.equal(base.visible,false);
    view.copy(tower.root.position);draw();
    assert.equal(base.visible,true);
    assert.equal(base,dock());
  }
});
