import test from 'node:test';
import assert from 'node:assert/strict';
import { staticStreet } from '../src/ui/CampaignIdle.js';
import { bearing,markerImage } from '../src/ui/StarCompass.js';
import { duelSites } from '../src/content/StarCircuit.js';

test('static reduced-motion frames stop after settling and resume for every camera control',()=>{
  const canvas=new EventTarget();
  const idle=staticStreet(canvas,[]),route=[{x:2,z:5}];
  function settle(...args){
    assert.equal(idle.skip('walk',...args),false);
    assert.equal(idle.skip('walk',...args),false);
    assert.equal(idle.skip('walk',...args),true);
  }
  const p={x:4,z:5};
  settle(p,0,1);
  p.z+=.1;
  settle(p,0,1);
  settle(p,.1,1);
  settle(p,.1,2);
  settle(p,.1,2,.5);
  settle(p,.1,2,.5,route);
  settle(p,.1,2,.5,[...route]);
  for(const view of ['profile','versus','table','film','photo']){
    assert.equal(idle.skip(view,p,0,1),false);
    settle(p,0,1);
  }
  idle.invalidate();
  settle(p,0,1);
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  settle(p,0,1);
  idle.dispose();
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(idle.skip('walk',p,0,1),true);
});

test('both loading and missing local illustrations wake a stationary frame',async()=>{
  for(const success of [true,false]){
    let finish;
    const image=new Promise((ok,no)=>{finish=success?ok:no;});
    const idle=staticStreet(new EventTarget(),[image]);
    const frame=()=>idle.skip('walk',{x:0,z:0},0,1);
    assert.deepEqual([frame(),frame(),frame()],[false,false,true]);
    finish();
    await Promise.resolve();
    assert.equal(frame(),false);
    idle.dispose();
  }
});

test('the compass follows the next turn, includes the whole remaining path and ignores zero-length legs',()=>{
  const start={x:0,z:0},east={x:3,z:0},north={x:3,z:-4};
  assert.deepEqual(bearing(start,[start,east,north],0),{metres:7,angle:90});
  assert.deepEqual(bearing(start,[east,north],-Math.PI/2),{metres:7,angle:0});
  assert.deepEqual(bearing(east,[east,north],-Math.PI/2),{metres:4,angle:-90});
  assert.deepEqual(bearing(north,[north],Math.PI),{metres:0,angle:null});
  assert.deepEqual(bearing(start,[{x:0,z:-.5}],0),{metres:.5,angle:null});
  assert.deepEqual(bearing(start,[],0),{metres:0,angle:null});
  assert.equal(duelSites.length,18);
  for(const v of duelSites)assert.match(markerImage(v),/^\/cards\//);
});
