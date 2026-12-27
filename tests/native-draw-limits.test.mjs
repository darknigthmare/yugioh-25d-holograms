import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDrawLimits } from '../scripts/audit-native-draw-limits.mjs';
import { nativeDrawCount } from '../src/core/native/NativeRemovalProtection.js';
import { OcgQueryFlags } from '../src/core/native/vendor/ocgcore/index.js';

test('Native draw limits, recovery interruptions and counterplay in both seats',async()=>{
  const rows=await auditDrawLimits();
  assert.deepEqual(rows.filter(row=>!row.passed || row.deckOut),[]);
  const family=name=>rows.filter(row=>row.trial.family===name);
  assert.equal(rows.length,181);
  assert.equal(family('battle').length,39);
  assert.equal(family('field').length,42);
  assert.equal(family('alternate').length,16);
  assert.equal(family('interrupt').length,64);
  assert.equal(family('interrupt').filter(row=>row.trial.shield).length,32);
  assert.equal(family('defend').length,20);
  assert.equal(family('defend').filter(row=>row.trial.defending).length,10);
});

test('Draw estimates read only public, face-up cards on the requested side',()=>{
  const face={position:1},hidden={position:8};
  const zones={monsters:[hidden,face],spells:[hidden,face,face]};
  const card=(code,status=0x400)=>({code,alias:code,status,position:1,isPublic:true});
  const force=6186304,plasma=83965310,lights=48356796,treasure=17052477;
  let monster=card(plasma,0x401);
  let rows=[card(force),card(lights)];
  const seen=[];
  const runtime={constants:{OcgQueryFlags},queryCard({controller,location,sequence,flags}) {
    assert.equal(controller,1);
    assert.ok(sequence>0);
    assert.equal(flags,OcgQueryFlags.CODE|OcgQueryFlags.ALIAS|OcgQueryFlags.POSITION|OcgQueryFlags.STATUS);
    seen.push(location);
    return location===4 ? monster : rows[sequence-1];
  }};
  const count=()=>nativeDrawCount(runtime,1,zones,1);
  assert.equal(count(),0); // Negating Plasma does not change its name.
  assert.deepEqual(seen,[8,8,4]);
  monster={...monster,isPublic:false};
  assert.equal(count(),1);
  monster={...monster,isPublic:true,position:8};
  assert.equal(count(),1);
  seen.length=0;
  rows=[card(force,0x401),card(treasure,0x401)];
  assert.equal(count(),1);
  rows=[card(lights),card(lights,0x401)];
  assert.equal(count(),2);
  rows=[card(lights,0x401),card(lights,0x401)];
  assert.equal(count(),1);
  rows=[card(lights),{...card(treasure),isPublic:false}];
  assert.equal(count(),1);
  assert.ok(seen.every(location=>location===8));
  assert.equal(nativeDrawCount({},1,zones,3),3);
});
