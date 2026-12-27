import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveBuffer, frameSummary, gpuTimer, resolutionLimit, resolutionMode } from '../src/ui/ArenaBenchmark.js';

test('frame timings include dropped frames and use the 95th percentile by rank', () => {
  const values = [120,40,...Array(18).fill(10)];
  assert.deepEqual(frameSummary(values), {frames:20,elapsedMs:340,fps:58.8,p95Ms:40,slowPercent:10});
  assert.equal(values[0],120);
  for (const invalid of [[],[0],[NaN],[10,-5],[Infinity]]) assert.equal(frameSummary(invalid),null);
});

test('WebGL resolution has a local opt-in cap and survives blocked storage', () => {
  assert.equal(resolutionLimit({localStorage:{getItem:()=> 'eco'}}),1);
  assert.equal(resolutionLimit({localStorage:{getItem:()=> 'standard'}}),1.5);
  assert.equal(resolutionLimit({get localStorage(){throw new Error('blocked');}}),1.5);
  assert.equal(resolutionLimit(),1.5);
});

test('adaptive resolution bounds 4K rendering and avoids flicker as effects finish', () => {
  const win = {localStorage:{getItem:()=> 'adaptive'}};
  assert.equal(resolutionMode(win),'adaptive');
  assert.equal(resolutionLimit(win),1.5);
  assert.equal(resolutionMode({localStorage:{getItem:()=> 'unknown'}}),'standard');
  assert.equal(resolutionMode({get localStorage(){throw new Error('blocked');}}),'standard');
  let busy = false;
  const ratios = [0,3,4,6,3,1,0].map(count=>{
    const state = adaptiveBuffer(390,604,2,count,busy);
    busy = state.busy;
    return state.ratio;
  });
  assert.deepEqual(ratios,[1.5,1.5,1,1,1,1,1.5]);
  assert.equal(adaptiveBuffer(3840,2160,2,0,false).ratio,.5);
  assert.ok(adaptiveBuffer(3840,2160,2,6,false).ratio < .4);
  assert.equal(adaptiveBuffer(390,604,.85,0,false).ratio,.85);
});

test('benchmark exercises twelve public anchors and six poses with no card identities or running match', async () => {
  const { Scene } = await import('three');
  const { RealDuelScene3D } = await import('../src/ui/RealDuelScene3D.js');
  const { setupArenaPulses, updateArenaPulses } = await import('../src/ui/ArenaBenchmark.js');
  const scene = new RealDuelScene3D();
  scene.scene = new Scene();
  try {
    assert.deepEqual(setupArenaPulses(scene), {occupiedZones:12,reactingZones:6});
    const zones = [...scene._fieldHolograms.values()];
    assert.ok(zones.every(z => z.publicCardId===''));
    assert.deepEqual(zones.filter(z=>z.zoneType==='extra').map(z=>z.zoneIndex), [0,1]);
    for (const side of ['player','opponent']) {
      const owned = zones.filter(z=>z.owner===side);
      assert.equal(owned.length,6);
      assert.equal(owned.filter(z=>scene._monsterPoses.has(z.object)).length,3);
    }
    updateArenaPulses(scene,440,false);
    assert.equal(scene.active,false);
    assert.equal(scene.running,false);
    scene.updateFieldHolograms([]);
    assert.equal(scene._monsterPoses.size,0);
    assert.equal(scene._fieldHolograms.size,0);
  } finally { scene.dispose(); }
});

test('benchmark reactions loop each 900 ms and freeze at 46% with reduced motion', async () => {
  const { updateArenaPulses } = await import('../src/ui/ArenaBenchmark.js');
  const samples = [];
  const scene = {_monsterPoses:new Map([[0,{animation:{update:p=>samples.push(p)}}]])};
  for (const t of [0,450,900,1125]) updateArenaPulses(scene,t,false);
  for (const t of [0,450,900,1125]) updateArenaPulses(scene,t,true);
  assert.deepEqual(samples,[0,.5,0,.25,.46,.46,.46,.46]);
});

test('grouped reactions use a single lower-resolution burst only in Adaptive, then restore the buffer', async () => {
  const { RealDuelScene3D } = await import('../src/ui/RealDuelScene3D.js');
  const { Scene } = await import('three');
  const view = new RealDuelScene3D({adaptiveResolution:true, windowRef:{devicePixelRatio:1}});
  let ratio = 1;
  const changes = [];
  view.scene = new Scene();
  view.renderer = {getPixelRatio:()=>ratio, setDrawingBufferSize(w,h,r){ changes.push([w,h,r]);ratio=r; }};
  view._width=1440;
  view._height=800;
  const zones=Array.from({length:5}, (_,zoneIndex)=>({owner:'player',zoneType:'main',faceUp:true,zoneIndex,card:{}}));
  view.updateFieldHolograms(zones);
  for (const zone of zones) {
    assert.ok(view._startMonsterPose(zone,'summon',0,900));
    view._resizeAdaptiveBuffer();
  }
  assert.equal(changes.length,1);
  assert.ok(Math.abs(ratio**2 - .6)<1e-10);
  view._updateMonsterPoses(450);
  view._resizeAdaptiveBuffer();
  view._updateMonsterPoses(920);
  view._resizeAdaptiveBuffer();
  assert.deepEqual(changes[1],[1440,800,1]);
  assert.equal(changes.length,2);
  assert.equal(view._busyBuffer,false);
  view.adaptiveResolution=false;
  for (const zone of zones) view._startMonsterPose(zone,'summon',1000,900);
  assert.equal(view._resizeAdaptiveBuffer(),false);
  assert.equal(changes.length,2);
  view.clearCombatEffects();
  view.updateFieldHolograms([]);
});

test('GPU timers never stall on pending work and invalidate disjoint samples', () => {
  for (const gl of [null,{}, {getExtension(){throw Error('disabled');}}]) assert.equal(gpuTimer(gl),null);
  function fixture() {
    const gl = {
      created:0, disposed:new Set(), active:null, available:false, disjoint:false,
      QUERY_RESULT_AVAILABLE:1, QUERY_RESULT:2,
      getExtension:name => name==='EXT_disjoint_timer_query_webgl2' && {TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4},
      getParameter(key){assert.equal(key,4); return this.disjoint;},
      createQuery(){return ++this.created;},
      beginQuery(type,q){assert.equal(type,3); assert.equal(this.active,null); this.active=q;},
      endQuery(type){assert.equal(type,3); assert.ok(this.active); this.active=null;},
      getQueryParameter(q,key){
        if (key===1) return this.available;
        assert.ok(this.available);
        return q*1e6;
      },
      deleteQuery(q){assert.ok(!this.disposed.has(q)); this.disposed.add(q);}
    };
    return gl;
  }
  const gl=fixture(), timer=gpuTimer(gl);
  for(let i=0;i<32;i++) {timer.begin(); timer.end();}
  assert.equal(gl.created,4);
  gl.available=true;
  timer.begin();timer.end();
  assert.deepEqual(timer.summary(),{frames:5,p95Ms:5});
  assert.equal(gl.disposed.size,5);
  const interrupted=gpuTimer(gl);
  for(let i=0;i<4;i++){interrupted.begin();interrupted.end();}
  gl.disjoint=true;
  assert.equal(interrupted.summary(),null);
  gl.disjoint=false;
  const cancelled=gpuTimer(gl);
  cancelled.begin();cancelled.dispose();cancelled.dispose();
  assert.equal(gl.active,null);
  assert.equal(gl.created,gl.disposed.size);
});

test('identical public updates skip duplicate draws without losing movement, concealment or a new occupant', async () => {
  const { RealDuelScene3D } = await import('../src/ui/RealDuelScene3D.js');
  const { Scene } = await import('three');
  const view = new RealDuelScene3D();
  view.scene = new Scene();
  view.root = {dataset:{}};
  let draws = 0;
  view.render = ()=>{draws++;};
  const zone = {owner:'player',zoneType:'main',faceUp:true,zoneIndex:0,card:{id:'89631139'},key:'slot'};
  const other = {...zone,zoneIndex:1,key:'fixed'};
  const update = patch=>view.updateFieldHolograms([{...zone,...patch},other]);
  for(const patch of [{},{worldPosition:[1,1,1]},{position:'defense'},{owner:'opponent'},
    {zoneIndex:2},{card:{id:'46986414'}},{faceUp:false}]) {
    const before = draws;
    update(patch);
    update(patch);
    assert.equal(draws,before+1);
  }
  assert.equal(view._fieldHolograms.size,1);
  assert.equal(view._pulseBatches.length,0);
  view.updateFieldHolograms([]);
  view.updateFieldHolograms([]);
  assert.equal(draws,8);
  assert.equal(view.root.dataset.fieldEffectAnchors,'[]');
});

test('adaptive quality rejects isolated stalls, drops on sustained RAF or render cost and recovers one step at a time', async () => {
  const { AdaptiveQuality } = await import('../src/ui/ArenaBenchmark.js');
  const controller = new AdaptiveQuality();
  let time = 0;
  const samples = (count, interval, cpu = 7) => {
    for (let i=0; i<count; i++) controller.sample(time += interval, cpu);
    return controller.level;
  };
  samples(1,16);
  samples(2,42);
  samples(1,1200);
  assert.equal(samples(2,42),0);
  assert.equal(samples(1,42),1);
  assert.equal(samples(4,32,28),2);
  assert.equal(samples(4,64),3);
  assert.equal(samples(40,30),3);
  for (const before of [3,2,1]) {
    assert.equal(samples(22,20),before);
    assert.equal(samples(2,20),before-1);
  }
  assert.equal(samples(50,16),0);
  samples(4,40);
  controller.reset();
  assert.equal(controller.level,0);
  assert.equal(samples(3,60),0);
});

test('adaptive quality reaches the last step after three consecutive sub-10 FPS frames and gradually recovers',async()=>{
  const { AdaptiveQuality }=await import('../src/ui/ArenaBenchmark.js');
  const controller=new AdaptiveQuality();
  let now=0;
  const render=ms=>controller.sample(now+=ms,12);
  for(const ms of [16,1300,800,16,610,1080,17,100,140,11000,16,800,1200])render(ms);
  assert.equal(controller.level,0);
  render(930);
  assert.equal(controller.level,3);
  for(let i=0;i<24;i++)render(20);
  assert.equal(controller.level,2);
  for(const ms of [133,154,120])render(ms);
  assert.equal(controller.level,2,'first frame after a resize is unmeasured');
  render(128);
  assert.equal(controller.level,3);
  controller.reset();
  for(const ms of [16,200,140])render(ms);
  controller.reset();
  for(const ms of [16,170,135])render(ms);
  assert.equal(controller.level,0);
});

test('continuous very slow frames lower detail, isolated tab switches and invalid costs do not',async()=>{
  const { AdaptiveQuality }=await import('../src/ui/ArenaBenchmark.js');
  const quality=new AdaptiveQuality();
  let time=0;
  for(let i=0;i<15;i++)quality.sample(time+=i%2?1240:17,9);
  for(let i=0;i<18;i++)quality.sample(time+=13000,9);
  for(let i=0;i<18;i++)quality.sample(time+=1300,NaN);
  assert.equal(quality.level,0);
  for(let i=0;i<15;i++)quality.sample(time+=1200,12);
  assert.equal(quality.level,3);
  for(let i=0;i<85;i++)quality.sample(time+=18,12);
  assert.equal(quality.level,0);
});

test('one animated effect adapts without touching camera, CSS or static quality', async () => {
  const { RealDuelScene3D } = await import('../src/ui/RealDuelScene3D.js');
  const view = new RealDuelScene3D({adaptiveResolution:true, windowRef:{devicePixelRatio:2}});
  let ratio = 1.5;
  const changes = [];
  view._width=390;
  view._height=800;
  view._createScene();
  const projection = view.camera.projectionMatrix.clone();
  view.renderer = { getPixelRatio:()=>ratio,
    setDrawingBufferSize(w,h,r){ changes.push([w,h,r]);ratio=r; }, render(){} };
  try {
    for (let i=0; i<14; ++i) view.renderAnimation(i*45,1);
    assert.deepEqual(changes,[[390,800,1.25],[390,800,1],[390,800,.8]]);
    assert.equal(view.shaftSamples,2);
    assert.equal(view.bloomEnabled,false);
    for (let i=0; i<96; ++i) view.renderAnimation(630+i*16,1);
    assert.deepEqual(changes.slice(3),[[390,800,1],[390,800,1.25],[390,800,1.5]]);
    assert.equal(view.bloomEnabled,true);
    assert.equal(view.shaftSamples,3);
    for (let i=0; i<14; ++i) view.renderAnimation(2400+i*45,1);
    assert.equal(ratio,.8);
    view.render();
    assert.equal(ratio,1.5);
    assert.equal(view.running,false);
    assert.deepEqual(view.camera.projectionMatrix,projection);
    view.adaptiveResolution=false;
    for (let i=0; i<14; ++i) view.renderAnimation(3200+i*45,1);
    assert.equal(ratio,1.5);
  } finally { view.dispose(); }
});
