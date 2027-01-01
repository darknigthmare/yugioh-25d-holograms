import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {nativeRidingSpellHarness} from './native-riding-spell-harness.mjs';
import {encodeReplay,decodeReplay} from '../src/core/native/NativeDuelReplay.js';
import {correctNativeRidingScript,NATIVE_RIDING_PANIC_CORRECTION,NATIVE_RIDING_CORRECTION_REVISION} from '../src/core/native/NativeRidingScriptCorrections.js';

export async function nativeRidingPanicAudit(){
  const h=await nativeRidingSpellHarness(),{L}=h,code=100100525,synchro=60800381;
  const original=JSON.parse(await readFile(new URL('../public/native/riding/scripts.json',import.meta.url),'utf8')).scripts['c'+code+'.lua'];
  assert.ok(original.includes(NATIVE_RIDING_PANIC_CORRECTION.before));
  assert.ok(h.resources.scripts.get('c'+code+'.lua').includes(NATIVE_RIDING_PANIC_CORRECTION.after));
  assert.throws(()=>correctNativeRidingScript('c'+code+'.lua',original,'bad-sha'),/Unrecognized/);
  const low=await h.create({own:[63977008,9365703],extra:[synchro],hand:[code,32441317]});
  try{
    low.synchro(synchro);low.cast(32441317,{select:low.selectCard(0,L.MZONE,synchro)});low.until(6);
    assert.equal(low.counts()[0],6);assert.equal(low.prompt.activates.some(c=>c.code===code),false);
    assert.deepEqual(low.r.errors,[]);
  }finally{low.close();}
  const setup={enemy:[63977008,9365703],opponentExtra:[synchro],opponentHand:[code,32441317]},s=await h.create(setup);
  try{
    s.until(1,1);s.synchro(synchro);s.cast(32441317,{select:s.selectCard(1,L.MZONE,synchro)});s.until(7,1);
    assert.equal(s.counts()[1],7);assert.ok(s.prompt.activates.some(c=>c.code===code));
    const before=s.counts()[1];s.cast(code);
    assert.equal(s.counts()[1],before);assert.ok(s.cards(1,L.GRAVE).some(c=>c.code===code));
    const revived=s.cards(1,L.MZONE).find(c=>c.code===synchro);
    assert.ok(revived);assert.equal(revived.attack,0);assert.ok(revived.status&1);s.pass();
    assert.ok(!s.cards(1,L.MZONE).some(c=>c.code===synchro));assert.ok(s.cards(1,L.REMOVED).some(c=>c.code===synchro));
    const record=decodeReplay(encodeReplay(s.decisions)),snapshot=duel=>({life:duel.life(),counters:duel.counts(),monsters:duel.cards(1,L.MZONE),removed:duel.cards(1,L.REMOVED),hand:duel.cards(1,L.HAND),turn:duel.turn});
    const restored=await h.create(setup);
    try{restored.replay(record);assert.deepEqual(snapshot(restored),snapshot(s));assert.equal(encodeReplay(restored.events),encodeReplay(s.events));assert.deepEqual(restored.r.errors,[]);}
    finally{restored.close();}
    assert.deepEqual(s.r.errors,[]);
    return {code,revision:NATIVE_RIDING_CORRECTION_REVISION,sourceSha256:NATIVE_RIDING_PANIC_CORRECTION.sourceSha256,
      references:NATIVE_RIDING_PANIC_CORRECTION.references,refusedAt:6,acceptedAt:7,controller:1,counterCost:0,attack:0,
      properSynchroHistory:true,effectsNegated:true,endPhaseBanished:true,replayed:true,responses:record.length};
  }finally{s.close();}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=await nativeRidingPanicAudit();if(process.argv[2]){await mkdir(process.argv[2],{recursive:true});await writeFile(process.argv[2]+'/native-riding-panic.json',JSON.stringify(report,null,2));}
  console.log(JSON.stringify(report,null,2));
}
