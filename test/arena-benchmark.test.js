import test from 'node:test';
import assert from 'node:assert/strict';
import { frameSummary, resolutionLimit } from '../src/ui/ArenaBenchmark.js';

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
