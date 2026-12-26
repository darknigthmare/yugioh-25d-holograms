import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptiveBuffer, frameSummary, resolutionLimit, resolutionMode } from '../src/ui/ArenaBenchmark.js';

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
