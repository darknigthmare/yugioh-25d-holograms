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
