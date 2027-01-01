import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { schools,arcadeZ,arcadeHalfWidth,onArcade } from '../src/content/StarWalkways.js';
import { trainingCourt,limitArcadeCamera } from '../src/ui/StarArcades.js';
import { harbourBridges } from '../src/ui/StarBridges.js';

function setup(eco,local=false){
  const scene=new T.Scene(),obstacles=[],floor=[],labels=[],signs=[],seaward=[];
  function add(shape,x,y,z,w,h,d,tint,yaw=0,light=false,tilt=0){
    assert.ok([x,y,z,w,h,d,tint,yaw,tilt].every(Number.isFinite));
    assert.ok(w>0&&h>0&&d>0);
    const r=shape==='box'||shape==='tile'?.5:1;
    const dy=['orb','leaf','rock','star'].includes(shape)?1:.5;
    const min=new T.Vector3(-w*r,-h*dy,shape==='star'?-.105*d:-d*r);
    const box=new T.Box3(min,min.clone().negate());
    box.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ')).setPosition(x,y,z));
    if(local){
      assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<=50.7001,JSON.stringify(box));
      assert.ok(Math.min(Math.abs(box.min.x),Math.abs(box.max.x))>=13.6999,JSON.stringify(box));
      assert.ok(box.min.z>=19&&box.max.z<=45,JSON.stringify(box));
    }
    if(shape==='tile')floor.push(box);
    if(z>43)seaward.push({shape,x,y,z,tint,light,box});
    if(box.max.y>.11&&box.min.y<5)obstacles.push(box);
  }
  const addLabel=(x,y,z,w,h,text,tint,yaw=0)=>{
    labels.push(text);
    signs.push({x,y,z,w,h,text,tint,yaw});
  };
  if(local)for(const school of schools)trainingCourt({scene,add,school,eco,label:addLabel});
  else harbourBridges({scene,add,addLabel,eco});
  return {scene,obstacles,labels,floor,signs,seaward};
}

test('the arcades connect both terraces to the club with five metres of clearance',()=>{
  const {obstacles,floor}=setup(false);
  for(const s of [-1,1]){
    function clear(a,b,z1,z2){
      const region=new T.Box3(new T.Vector3(s>0?a:-b,.111,z1),new T.Vector3(s>0?b:-a,4.999,z2));
      const hit=obstacles.find(o=>o.intersectsBox(region));
      assert.ok(!hit,JSON.stringify({region,hit}));
    }
    clear(13.7,51.2,arcadeZ-arcadeHalfWidth,arcadeZ+arcadeHalfWidth);
    clear(13.7,14,arcadeZ-2.15,arcadeZ+2.15);
    clear(24.3,41.7,21.5,39.6);
    for(let i=14;i<51;i++){
      const point=new T.Vector3(s*i,-.023,arcadeZ);
      assert.ok(floor.some(o=>o.distanceToPoint(point)<.025));
    }
  }
});

test('both schools use one translucent mesh each and name their three techniques',()=>{
  for(const eco of [true,false]){
    const {scene,labels}=setup(eco,true);
    assert.equal(scene.children.length,2);
    for(const school of schools){
      const display=scene.getObjectByName('Projection · '+school.title);
      assert.ok(display.isMesh&&display.material.transparent);
      assert.equal(display.material.depthWrite,false);
      assert.ok(display.geometry.attributes.position.array.every(Number.isFinite));
      assert.equal(display.geometry.attributes.color.itemSize,4);
      assert.ok(labels.includes(school.title.toUpperCase()));
      for(const skill of school.skills.split(' · '))assert.ok(labels.includes(skill.toUpperCase()));
    }
  }
});

test('camera cannot cross the presentation wall, seating or gallery columns',()=>{
  for(const s of [-1,1])for(const [x,z] of [[33,24.83],[33,38.2],[32,29.85],[26,29.85],[44,29.85]]){
    const p={x:s*x,z};
    assert.ok(onArcade(p));
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,eye=new T.Vector3(p.x+7.2*Math.sin(a),4.6,p.z+7.2*Math.cos(a));
      limitArcadeCamera(p,eye);
      assert.ok(eye.z>=21.31&&eye.z<=39.74);
      if(Math.abs(Math.abs(eye.x)-33)>8.86&&Math.abs(eye.x)<50.7)
        assert.ok(Math.abs(eye.z-arcadeZ)<2.02);
    }
  }
});

test('both schools remain readable from the ferry, with lateral marks and a view between the stands',()=>{
  for(const eco of [true,false]){
    const {seaward,signs}=setup(eco,true);
    for(const {x,title} of schools){
      const sign=signs.find(o=>o.x===x&&o.z>44&&o.text===title.toUpperCase());
      assert.ok(sign&&sign.yaw===0&&sign.z<=45);
      assert.ok(sign.y-sign.h/2>-.6&&sign.y+sign.h/2<1.6);
      const a=new T.Vector3(x,sign.y,sign.z);
      const sightline=new T.Ray(a,new T.Vector3(0,0,1));
      const atSea=seaward.filter(o=>Math.abs(o.x-x)<15);
      assert.ok(!atSea.some(o=>sightline.intersectsBox(o.box)));
      const clearView=new T.Box3(new T.Vector3(x-1.6,1.61,43),new T.Vector3(x+1.6,4.2,45));
      assert.ok(!atSea.some(o=>o.box.intersectsBox(clearView)));
      const beacons=atSea.filter(o=>o.light&&Math.abs(o.x-x)>10&&o.y>0);
      assert.equal(beacons.length,2);
      assert.deepEqual(beacons.sort((a,b)=>a.x-b.x).map(o=>o.tint),[0xff6046,0x75ffd2]);
      // Include the last row of seats and its canopy, with fewer parts in eco mode.
      assert.ok(atSea.length<=(eco?110:140),'limit instances on the water side of each court');
    }
  }
});
