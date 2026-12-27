import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { districts } from '../src/content/StarTransit.js';
import { stationQuays } from '../src/ui/StarQuays.js';

function quays(d,champion,eco){
  const boxes=[],labels=[];
  function add(shape,x,y,z,w,h,depth,tint,yaw=0,light=false,tilt=0){
    assert.ok([x,y,z,w,h,depth,tint,yaw,tilt].every(Number.isFinite));
    assert.ok(w>0&&h>0&&depth>0);
    const scale=shape==='box'?.5:1;
    const min=new T.Vector3(-w,-h,-depth).multiplyScalar(scale);
    const bounds=new T.Box3(min,min.clone().negate());
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
    boxes.push(bounds.applyMatrix4(matrix.setPosition(x,y,z)));
  }
  stationQuays({d,x:d.x,champion,eco,add,label:(x,y,z,w,h,text)=>labels.push(text)});
  return {boxes,labels};
}

test('quays preserve the bridge mouths, train clearance, station vista and champion path',()=>{
  for(const d of districts.slice(1))for(const champion of [true,false]){
    const {x}=d,s=Math.sign(x);
    const {boxes,labels}=quays(d,champion,false);
    const eco=quays(d,champion,true);
    assert.deepEqual(labels,eco.labels);
    assert.equal(new Set(labels).size,4);
    assert.ok(eco.boxes.length<boxes.length);
    function clear(x0,x1,y0,y1,z0,z1){
      const region=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
      const hit=boxes.find(o=>o.intersectsBox(region));
      assert.ok(!hit,JSON.stringify({region,hit}));
    }
    clear(-87,87,-8,24,-64,40);
    clear(-145,145,7.84,9.25,-16.9,-15.1);
    clear(x-17.6,x+17.6,.09,2.24,-17.6,17.6);
    clear(s*98-7,s*98+7,.09,2.24,7.8,14.2);
    clear(x-.39,x+.39,1.35,2.91,-37,-16);
    if(champion&&x<0){
      clear(-102.4,-101,.09,2.24,-3.2,3.2);
      clear(-101,-91,.09,2.24,-6.4,6.4);
    }
  }
});
