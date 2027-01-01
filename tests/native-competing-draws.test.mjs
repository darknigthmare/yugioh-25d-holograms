import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCompetingDraws } from '../scripts/audit-native-competing-draws.mjs';
import { createNativeTurnEffects } from '../src/core/native/NativeTurnEffects.js';
import { liveDrawSource } from '../src/core/native/NativeRemovalProtection.js';
import { OcgMessageType as M, OcgQueryFlags, OcgHintType } from '../src/core/native/vendor/ocgcore/index.js';

test('Competing replacements, disabled continuous effects and Penalty Game! never cause an avoidable deck-out',async()=>{
  const results=await auditCompetingDraws();
  assert.deepEqual(results.filter(r=>!r.passed || r.deckOut),[]);
  const family=kind=>results.filter(r=>r.trial.family===kind);
  assert.equal(family('competition').length,156);
  assert.equal(family('interrupt').length,40);
  assert.equal(family('penalty').length,48);
});

test('Penalty Game! needs the public draw choice on the right link and a successful resolution',()=>{
  const code=967928;
  const block={type:M.HINT,hint_type:OcgHintType.OPSELECTED,hint:BigInt(code)<<20n,player:1};
  const link={type:M.CHAINING,triggering_location:8,code,triggering_controller:1,description:0n,chain_size:1};
  const turn=player=>({type:M.NEW_TURN,player});
  const phase=phase=>({type:M.NEW_PHASE,phase});
  for (const [choice,stop,blocked] of [
    [block,null,true],[block,M.CHAIN_NEGATED,false],[block,M.CHAIN_DISABLED,false],
    [{...block,player:0},null,false],[{...block,hint_type:OcgHintType.SELECTMSG},null,false],
    [{...block,hint:block.hint+1n},null,false],[null,null,false]
  ]) {
    const effects=createNativeTurnEffects();
    const emit=(...messages)=>messages.forEach(m=>effects.observe(m,M));
    emit(turn(1),link);
    if (choice) emit(choice);
    emit({type:M.CHAINED,chain_size:1},block);
    assert.equal(effects.nextDraw(0,2),2);
    if (stop) emit({type:stop,chain_size:1});
    emit({type:M.CHAIN_SOLVED,chain_size:1},{type:M.CHAIN_END});
    assert.equal(effects.nextDraw(0,2),blocked?0:2);
    assert.equal(effects.nextDraw(1,2),2);
    emit(turn(0),phase(1));
    assert.equal(effects.pendingDraw(0,2),blocked?0:2);
    emit(phase(2));
    assert.equal(effects.pendingDraw(0,2),null);
    assert.equal(effects.nextDraw(0,2),2);
    emit(turn(1),link,block,{type:M.CHAINED,chain_size:1},{type:M.CHAIN_SOLVED,chain_size:1},
      {...link,code:35316708},{type:M.CHAIN_SOLVED,chain_size:1});
    assert.equal(effects.nextDraw(0,2),0);
    emit(turn(0),phase(2),turn(1));
    assert.equal(effects.nextDraw(0,2),2);
    emit(link,block,{type:M.CHAIN_SOLVED,chain_size:1});
    effects.reset();
    assert.equal(effects.nextDraw(0,2),2);
  }
});

test('A replacement reads only its face-up slot and requires the same enabled source',()=>{
  const spell={controller:1,location:8,sequence:1,code:88851326};
  const zones={spells:[{position:8},{position:1}],monsters:[]};
  const card={code:spell.code,status:0x400,position:1,isPublic:true};
  const runtime={constants:{OcgQueryFlags},queryCard({controller,location,sequence,flags}){
    assert.deepEqual([controller,location,sequence],[1,8,1]);
    assert.equal(flags,OcgQueryFlags.CODE|OcgQueryFlags.ALIAS|OcgQueryFlags.POSITION|OcgQueryFlags.STATUS);
    return card;
  }};
  const offered=ref=>liveDrawSource(runtime,1,zones,ref);
  assert.ok(offered(spell));
  assert.equal(offered({...spell,sequence:0}),false);
  assert.equal(offered({...spell,code:27979109}),false);
  card.status|=1;
  assert.equal(offered(spell),false);
  card.status=0x400;
  card.isPublic=false;
  assert.equal(offered(spell),false);
});
