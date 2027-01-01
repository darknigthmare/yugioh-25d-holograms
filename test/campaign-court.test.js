import test from 'node:test';
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { PerspectiveCamera,Vector3,Vector2 } from 'three';
import { courtPose,courtLens,courtDimensions } from '../src/ui/CampaignCourt.js';
import { venueShot,islandShot } from '../src/ui/CampaignTable.js';
import { campaignScenery } from '../src/ui/CampaignScenery.js';
import { resolveRealDuelCameraPose,REAL_DUEL_CAMERA_PRESET_IDS } from '../src/ui/RealDuelCameraPresets.js';
import { duelSites,tournamentVenues,airSites } from '../src/content/StarCircuit.js';
import { posts,islands } from '../src/content/BeaconStory.js';

const sizes=[[320,400],[390,590],[550,321],[742,391],[1010,735],[1280,600],[1920,970],[2560,1300]];
function camera(id,w,h){
  const pose=resolveRealDuelCameraPose(id,w,h);
  const c=new PerspectiveCamera(pose.fov,w/h,.1,120);
  c.position.set(...pose.position);
  c.lookAt(...pose.target);
  return c;
}
const drawBuffer=()=>{
  const size=new Vector2();
  let ratio=1;
  return {getSize:v=>v.copy(size),getPixelRatio:()=>ratio,
    setDrawingBufferSize(w,h,r){size.set(w,h);ratio=r;}};
};

test('a change in viewport or camera angle preserves the common ground perspective',()=>{
  const out=new PerspectiveCamera(),renderer=drawBuffer();
  const sites=[...duelSites,...tournamentVenues,...airSites,...posts];
  assert.ok(sites.every(site=>Number.isFinite(site.x)&&Number.isFinite(site.z)));
  for(const [w,h] of sizes)for(const id of REAL_DUEL_CAMERA_PRESET_IDS){
    const source=camera(id,w,h);
    const before=source.position.clone(),q=source.quaternion.clone();
    courtLens(renderer,out,source,w,h);
    assert.ok(w*h*renderer.getPixelRatio()**2<=1000001);
    assert.ok(renderer.getPixelRatio()<=1);
    for(const site of sites){
      const onIsland=posts.includes(site);
      const tower=site.locator?.tower;
      const flight=site.flight||tower||site.locator?.air?
        {x:23.22,z:-5.22,deckAngle:-2.7,altitude:tower?84:42}:null;
      const eye=new Vector3(),aim=eye.clone();
      if(onIsland)islandShot(islands[site.region],site,eye,aim);
      else venueShot(site.index,eye,aim);
      const yaw=courtDimensions(site,flight,onIsland).angle??flight?.deckAngle??Math.atan2(eye.x-aim.x,eye.z-aim.z);
      courtPose(site,source,eye,aim,flight,onIsland);
      assert.ok(eye.y>=(flight?.altitude||0)+1);
      if(flight&&!tower)assert.ok(eye.y-flight.altitude<7.2);
      out.position.copy(eye);
      out.lookAt(aim);
      out.updateMatrixWorld(true);
      for(const delta of [[3,-4,-17],[-1.95,-7.2,-11],[0,2.4,-12]]){
        const origin=source.localToWorld(new Vector3(...delta));
        const projection=origin.clone().project(source);
        const point=origin.sub(source.position).applyAxisAngle(new Vector3(0,1,0),yaw)
          .multiplyScalar(.25).add(eye).project(out);
        assert.ok(Math.hypot(point.x-projection.x,point.y-projection.y)<1e-10);
      }
    }
    assert.ok(before.equals(source.position)&&q.equals(source.quaternion));
  }
});

function background(){
  const controller=new AbortController(),calls=[];
  let finish,disposed=0,attached=false;
  const canvas=Object.assign(new EventTarget(),{dataset:{},remove(){attached=false;},setAttribute(){}});
  const layer={ownerDocument:{createElement:name=>(assert.equal(name,'canvas'),canvas)},
    dataset:{baseScene:'true'},appendChild(node){assert.equal(node,canvas);attached=true;}};
  const venue={signal:controller.signal,async open(element,reduced,stop,purpose){
    assert.equal(element,canvas);
    assert.equal(reduced,true);
    assert.equal(purpose,'table');
    stop.addEventListener('abort',()=>disposed++);
    return new Promise(resolve=>{finish=resolve;});
  }};
  const handle=campaignScenery(layer,venue);
  return {handle,venue,layer,canvas,calls,
    async ready(fn=(...args)=>calls.push(args)){
      finish(fn);await new Promise(r=>setImmediate(r));
    },
    leave:()=>controller.abort(),
    check(){
      assert.equal(disposed,1);
      assert.equal(attached,false);
      assert.deepEqual(getEventListeners(venue.signal,'abort'),[]);
      assert.deepEqual(getEventListeners(canvas,'webglcontextlost'),[]);
    }};
}

test('public LP changes repaint the arena without inspecting cards',async()=>{
  const b=background(),c=camera('player',814,520);
  await b.ready();
  const summary={playerLP:8000,opponentLP:3600,get hand(){throw Error('private');}};
  b.handle.paint(c,814,520,summary);
  assert.deepEqual(b.calls[0],[c,814,520,[8000,3600]]);
  b.handle.paint(c,814,520,summary);
  assert.equal(b.calls.length,1);
  b.handle.paint(c,814,520,{playerLP:8000,opponentLP:0});
  assert.deepEqual(b.calls[1][3],[8000,0]);
  b.handle.paint(c,814,520);
  assert.equal(b.calls.length,3);
  assert.equal(b.calls[2].length,3);
  b.leave();b.check();
});

test('the location only renders on a camera change, never under an active Spell',async()=>{
  const b=background();
  const c=camera('player',814,520);
  b.handle.paint(c,800,400);
  b.handle.paint(c,814,520);
  assert.equal(b.calls.length,0);
  await b.ready();
  assert.equal(b.canvas.dataset.ready,'true');
  assert.deepEqual(b.calls,[[c,814,520]]);
  for(let i=0;i<200;i++)b.handle.paint(c,814,520);
  assert.equal(b.calls.length,1);
  c.position.x+=1;
  b.handle.paint(c,814,520);
  b.handle.paint(c,818,520);
  assert.equal(b.calls.length,3);
  b.layer.dataset.baseScene='false';
  b.handle.paint(c,840,590);
  assert.equal(b.calls.length,3);
  b.layer.dataset.baseScene='true';
  b.handle.paint(c,840,590);
  assert.equal(b.calls.length,4);
  b.leave();
  b.handle.close();
  b.check();
  b.handle.paint(c,1024,500);
  assert.equal(b.calls.length,4);
  assert.equal(campaignScenery(b.layer,b.venue),null);
});

test('release during loading, failed render and context loss keep the underlying venue photo',async()=>{
  for(const reason of ['abort','switch','failure','unavailable','loss']){
    const b=background();
    b.handle.paint(camera('overview',840,650),840,650);
    if(reason==='abort')b.leave();
    if(reason==='switch')b.handle.close();
    if(reason==='loss')b.canvas.dispatchEvent(new Event('webglcontextlost'));
    if(reason==='failure')await b.ready(()=>{throw Error('GPU');});
    else if(reason==='unavailable')await b.ready(null);
    else await b.ready();
    b.check();
    assert.equal(b.calls.length,0);
  }
});
