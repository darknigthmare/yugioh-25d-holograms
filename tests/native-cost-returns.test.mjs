import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCostReturns } from '../scripts/audit-native-cost-returns.mjs';
import { createCostReturnTracker } from '../src/core/native/NativeCostReturns.js';
import { createChainCheckpointTracker, validDecisionCheckpoint, sameChainTransition } from '../src/core/native/NativeDecisionCheckpoint.js';
import { OcgMessageType as M } from '../src/core/native/vendor/ocgcore/index.js';
import { DuelHUD } from '../src/ui/DuelHUD.js';

test('Successive payments resume at the confirmed return or the interrupted link, including partial picks',async()=>{
  const results=await auditCostReturns();
  assert.equal(results.length,12);
  assert.deepEqual(results.filter(r=>!r.passed),[]);
  assert.equal(results.filter(r=>r.linked).length,8);
  assert.equal(results.reduce((sum,r)=>sum+r.checkpoints,0),700);
  assert.equal(results.reduce((sum,r)=>sum+r.partials,0),64);
  assert.equal(results.reduce((sum,r)=>sum+r.payments,0),144);
});

const loc=(controller,location,sequence,position=1)=>({controller,location,sequence,position});
const move=(from,to,reason)=>({type:M.MOVE,from,to,reason,get card(){assert.fail('Private identity');}});
const chain=(type,chain_size)=>({type,chain_size});
const summon=ref=>({type:M.SPSUMMONING,...ref,get code(){assert.fail('Unneeded identity');}});
const success={type:M.SPSUMMONED};

test('Only public confirmed returns in the same Chain are linked, even when a hidden removal compacts the pile',()=>{
  const cost=createCostReturnTracker(),checkpoint=createChainCheckpointTracker();
  let offset=0;
  const observe=msg=>[cost(msg,M),checkpoint(msg,M,offset++,0)];
  for (const n of [1,2]) {
    observe(chain(M.CHAINING,n));
    observe(move(loc(0,16,2),loc(0,32,n,5),128));
    observe(chain(M.CHAINED,n));
  }
  observe(chain(M.CHAIN_SOLVING,2));
  observe(move(loc(0,32,0,8),loc(0,1,0,8),64));
  for (const zone of [3,0]) {
    const target=loc(0,4,zone);
    observe(move(loc(0,32,0,5),target,2048));
    observe(summon(target));
  }
  const [receipt,point]=observe(success);
  assert.deepEqual(receipt,{link:2,bySide:[[1,2],[]]});
  assert.ok(Object.isFrozen(receipt.bySide[0]));
  assert.deepEqual(point,{chain:1,link:2,stage:'costReturn',offset:12});
  assert.ok(validDecisionCheckpoint({transition:point}));
  assert.ok(!validDecisionCheckpoint({transition:{...point,sequence:1}}));
  assert.ok(!sameChainTransition({...point,stage:'paid'},point));
  assert.deepEqual(observe(success),[undefined,null]);
});

test('Failed attempts, private removals, stale piles and non-cost banishments cannot claim a return',()=>{
  const field=loc(0,4,0);
  for (const fault of ['faceDown','differentSide','effect','late','stale','negated','replaced','hidden','unconfirmed','chainEnd']) {
    const observe=createCostReturnTracker();
    const emit=msg=>observe(msg,M);
    emit(chain(M.CHAINING,1));
    if (fault==='late') emit(chain(M.CHAINED,1));
    emit(move(loc(0,16,2),loc(0,32,0,fault==='faceDown'?8:5),fault==='effect'?64:128));
    emit(chain(M.CHAINED,1));
    emit(chain(M.CHAIN_SOLVING,1));
    if (fault==='stale') emit({type:M.REMOVE_CARDS,cards:[loc(0,32,0)]});
    emit(move(loc(Number(fault==='differentSide'),32,0,5),field,2048));
    if (fault!=='unconfirmed') emit(summon({...field,position:fault==='hidden'?8:1}));
    if (fault==='negated') emit(chain(M.CHAIN_DISABLED,1));
    if (fault==='replaced') emit(move(field,loc(0,16,2),64));
    if (fault==='chainEnd') emit({type:M.CHAIN_END});
    assert.equal(emit(success),undefined,fault);
  }
});

test('The detached recap shows the resolving link and only validated payment links once',()=>{
  const base={type:'native-field-return',group:1,sourceZone:'banished',sourceSide:'player',linkNumber:3,
    hidden:false,faceDown:false,resolved:true,summoned:true,
    slots:[0,1].map(zoneIndex=>({owner:'player',zoneType:'main',zoneIndex})),get card(){assert.fail('Card read');}};
  for (const [links,caption] of [[[1,2],' · Maillon 3 · Coût des Maillons 1 et 2'],[[2],' · Maillon 3 · Coût du Maillon 2'],
    [[1,1],''],[[2,1],''],[[1,2,3],''],[[1,256],''],[[0],''],[['1'],''],[null,'']]) {
    const hud=new DuelHUD({createElement:()=>({})},true);
    const captions=[];
    hud.writeCaption=(kind,title)=>captions.push(title);
    for(let i=0;i<2;i++) hud.handle(Object.create(base,{costLinks:{value:links}}),true);
    assert.deepEqual(captions,['2 Invocations Spéciales depuis le bannissement'+caption]);
    assert.deepEqual(hud.recap.timeline.rows.map(r=>r.title),captions);
  }
});
