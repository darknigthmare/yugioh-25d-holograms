import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareRecordedDuelSfx,playRecordedDuelSfx,absorptionSfx} from '../src/ui/RecordedDuelSfx.js';
test('the non-musical banish sample loads once, remains optional and releases finished audio nodes',async()=>{
  let fetched=0,decoded=0,started=0,disconnected=0;
  const source={connect(){},disconnect(){disconnected++;},start(t){assert.equal(t,3);started++;}};
  const context={state:'running',currentTime:3,async decodeAudioData(bytes){assert.equal(bytes.byteLength,8);decoded++;return {duration:3.2};},
    createBufferSource(){return source;},createGain(){return {gain:{value:0},connect(){},disconnect(){disconnected++;}};}};
  const fetcher=async path=>{fetched++;assert.equal(path,absorptionSfx.path);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};};
  await Promise.all([prepareRecordedDuelSfx(context,fetcher),prepareRecordedDuelSfx(context,fetcher)]);
  assert.equal(fetched,1);assert.equal(decoded,1);
  assert.equal(playRecordedDuelSfx(context,{}, {id:'equip'}),false);assert.equal(started,0);
  assert.equal(playRecordedDuelSfx(context,{}, {id:'banish'}),true);assert.equal(started,1);
  source.onended();assert.equal(disconnected,2);
});
test('a failed sample is not repeatedly requested and never replaces fallback sound or gameplay',async()=>{
  let requests=0;const context={decodeAudioData(){throw new Error('device');}};
  const fetcher=async()=>{requests++;throw new Error('offline');};
  assert.equal(await prepareRecordedDuelSfx(context,fetcher),null);
  assert.equal(await prepareRecordedDuelSfx(context,fetcher),null);assert.equal(requests,1);
  assert.equal(playRecordedDuelSfx(context,{}, {id:'banish'}),false);
  assert.equal(await prepareRecordedDuelSfx(null),null);
});
