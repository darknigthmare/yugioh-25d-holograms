import test from 'node:test';
import assert from 'node:assert/strict';
import {auditNativeRulesV49} from '../scripts/audit-native-rules-v49.mjs';

test('native TCG costs and negation interact with banishment, Skill Drain and both Speed Worlds, with exact replays',async()=>{
  const report=await auditNativeRulesV49();
  assert.equal(report.rows.length,8);
  assert.equal(report.rows.filter(row=>row.format==='tcg').length,4);
  assert.equal(report.rows.filter(row=>row.version===1).length,2);
  assert.equal(report.rows.filter(row=>row.version===2).length,2);
  assert.ok(report.rows.every(row=>row.replayed));
});
