import test from 'node:test';
import assert from 'node:assert/strict';
import {auditTagClient} from '../scripts/audit-tag-client.mjs';
import {readTagSave,TAG_FORMAT,tagSeatName} from '../src/core/native/NativeTagSession.js';

test('four human seats take native commands, preserve hidden hands and restore a real completed Tag game',async()=>{
  const report=await auditTagClient();
  assert.equal(report.fourParticipants,4);assert.ok(report.attackDeclarations>0);
  assert.equal(report.errors.length,0);assert.ok(report.restored&&report.corruptRejected&&report.incompleteStepRejected);
  assert.equal(report.invalidPromptHashesRejected,6);
});
test('Tag imports bound the input and keep the format distinct from ordinary Duel saves',()=>{
  assert.throws(()=>readTagSave('x'.repeat(2_000_001)));
  assert.throws(()=>readTagSave('{"format":"star-circuit"}'));
  assert.equal(readTagSave(JSON.stringify({format:TAG_FORMAT})).format,TAG_FORMAT);
  assert.equal(tagSeatName(3),'Équipe 2 · B');
});
