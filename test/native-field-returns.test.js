import { resolveDuelSoundCue } from '../src/ui/DuelSoundCues.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Scene } from 'three';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import { endTurn, makeSession, perform } from '../scripts/native-field-audit-harness.mjs';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { createPublicCombatVisual } from '../src/ui/PublicDuelVisuals.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';
import { RealDuelView } from '../src/ui/RealDuelView.js';

import { publicSummonSound } from '../src/ui/SummonSounds.js';

const inputs = await loadNativeAuditInputs();
const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
function eventsFor(messages, playerController = 0) {
  const ctx = createNativeVisualContext({ playerController, getCardMetadata: id => inputs.resources.metadata.get(id) });
  return messages.flatMap(m => translateNativeVisualEvents(m, ctx).events);
}

function viewFixture(t) {
  const documentRef = { hidden: false };
  const windowRef = { performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  const view = new RealDuelView({ documentRef, windowRef, enable3D: false });
  const scene = new RealDuelScene3D({ documentRef, windowRef });
  scene.scene = new Scene();
  scene.camera = new PerspectiveCamera();
  scene.renderer = { render() {} };
  scene.active = true;
  view.scene3D = scene;
  view.gameState = {};
  view.active = true;
  t.after(() => view.dispose());
  return { view, scene };
}

// Number of public monsters on either side. Use the actual native selection
// and placement prompts (including the Fusion cost for Dimension Explosion).
const returns = [
  ...[1,2,3,4,5].flatMap(n=>[[23557835,n,0],[23557835,n,6-n],[27174286,n,0]]),
  [23557835,5,5],[23557835,0,4],[23557835,3,2,2],[23557835,5,3,3],
  [1896112,1,1],[31550470,2,0],[9622164,2,0],[36261276,0,0],[22959079,0,0]
];
async function playReturn([code,n,other,occupied=0]) {
  const s = await makeSession(inputs,core,'field return '+code);
  try {
    const ids = [89631139,46986414,91152256,74677422,70781052];
    for (let i=0;i<n;i++) s.add(ids[i],0,32,0,1);
    for (let i=0;i<other;i++) s.add(ids[i],1,32,0,1);
    for (let i=0;i<occupied;i++) s.add(91152256,0,4,i);
    if (code===1896112) s.add(23995346,0,4,0);
    if (code===9622164) s.add(91152256,0,2);
    if (!n && !other) s.add(46986414,0,4,2);
    if ([27174286,31550470,36261276].includes(code)) s.add(code,0,8,2,8);
    else s.add(code,0,2);
    s.baseDecks().start();
    perform(s,'activate',code);
    if (!n && !other) { endTurn(s); endTurn(s); }
    return s.messages;
  } finally { s.duel.close(); }
}

for (const [index,fixture] of returns.entries()) {
  test('public field return '+index+' · '+fixture[0]+' in the native engine',async t=>{
    const [code,n,other,occupied=0] = fixture;
    const messages = await playReturn(fixture);
    const moves = messages.filter(m=>m.type===50 && m.from.location===32 && m.to.location===4);
    const summoned = Boolean(n || other);
    const count = [31550470,9622164].includes(code) || !summoned ? 1 : Math.min(n,5-occupied)+other;
    assert.equal(moves.length,count);
    for (const viewer of [0,1]) {
      const events = eventsFor(messages, viewer);
      const groups = events.filter(e=>e.type==='native-field-return');
      const summons = events.filter(e=>e.type==='summon' && e.nativeReturnGrouped);
      assert.equal(summons.length,summoned ? count : 0);
      assert.ok(summons.every(e=>e.summonType==='special' && !publicSummonSound(e) && !createPublicCombatVisual(e,{})));
      const {view,scene} = viewFixture(t);
      const side = i=>i===viewer?'player':'opponent';
      const destinations = moves.map(m=>({faceUp:true,zoneType:'main',owner:side(m.to.controller),zoneIndex:m.to.sequence,card:{}}));
      view.gameState.getMonsterEntries = owner => destinations.filter(place => place.owner === owner);
      assert.equal(groups.length,new Set(moves.map(m=>m.from.controller)).size);
      for (const e of groups) {
        const slots = moves.filter(m=>side(m.from.controller)===e.sourceSide)
          .map(m=>({owner:side(m.to.controller),zoneType:'main',zoneIndex:m.to.sequence}));
        assert.deepEqual(e.slots,slots);
        assert.equal(e.summoned,summoned);
        assert.equal(e.card,undefined);
        const profile = !summoned ? 'field-reentry' : slots.length===1 ? 'field-release' : 'field-wave';
        const visual = createPublicCombatVisual(e,{});
        assert.deepEqual(visual.source,{owner:e.sourceSide,zoneType:'banished'});
        assert.deepEqual(visual.destructionSlots,slots);
        assert.equal(visual.profile,profile);
        assert.equal(resolveDuelSoundCue(e).id,'mass-'+profile);
        assert.equal(view.playAnimation(e),true);
        assert.equal(view.playAnimation({...e}),false);
        const effect = scene._combatEffects.at(-1);
        assert.equal(effect.profile.id,profile);
        const trails = effect.group.getObjectByName('return-trails');
        const portals = effect.group.getObjectByName('return-portals');
        assert.equal(portals.count,slots.length*2);
        assert.equal(!!effect.group.getObjectByName('return-columns'),summoned);
        effect.update(.2);
        const before = trails.instanceMatrix.array.slice();
        effect.update(.65);
        assert.notDeepEqual(before,trails.instanceMatrix.array);
        assert.ok(trails.instanceMatrix.array.every(Number.isFinite));
      }
      assert.equal(scene._combatEffects.length,groups.length);
      assert.equal(scene._monsterPoses.size,count);
      scene.clearCombatEffects();
      assert.equal(scene._monsterPoses.size,0);
    }
  });
}

test('return receipts reject hidden origins, costs, incomplete or stale summons, negation and forged addresses',()=>{
  const from = {controller:0,location:32,position:1,sequence:4};
  const to = {controller:1,location:4,position:1,sequence:1};
  const move = {type:50,card:46986414,reason:2048,from,to};
  const start = {...to,type:62,code:46986414};
  const finish = {type:63};
  const receipts = packets=>eventsFor(packets).filter(e=>e.type==='native-field-return');
  for (const messages of [[move],[move,start],[move,finish],[move,{...start,code:89631139},finish],
    [move,start,{...move,from:to,to:from},finish],[move,start,{type:11},finish],
    [move,{...start,position:8},finish],[move,start,{...move,card:89631139},finish],
    ...[0,128,64|128,2048|128,2048|0x4000000].map(reason=>[{...move,reason},start,finish]),
    ...[2048,64].map(reason=>[{...move,reason,from:{...from,position:8}},start,finish])]) {
    assert.equal(receipts(messages).length,0);
  }
  const [event] = receipts([move,start,finish,finish]);
  assert.equal(event.sourceSide,'player');
  assert.equal(event.slots[0].owner,'opponent');
  const [slot] = event.slots;
  const fail = ()=>{ throw Error('private data read'); };
  for (const patch of [{group:0},{hidden:true,get slots(){return fail();}},{sourceSide:'unknown'},
    {summoned:1},{resolved:false},{negated:true},{slots:[slot,slot]},{slots:[{...slot,zoneType:'hand'}]},
    {slots:[{...slot,zoneIndex:5}]},{slots:[{...slot,faceDown:true,get zoneIndex(){return fail();}}]}]) {
    const invalid=Object.defineProperty(Object.defineProperties({...event},Object.getOwnPropertyDescriptors(patch)),'card',{get:fail});
    assert.equal(createPublicCombatVisual(invalid,{}),null);
    assert.equal(resolveDuelSoundCue(invalid),null);
  }
});

// Genuine simultaneous Special Summons. Keep the two visible piles separate
// and never derive a batch from the number of cards that were targeted.
const revivals = [
  ...[2,3,4,5].flatMap(n => [[54447022,n],[74845897,n],[77778835,n]]),
  [96383838,3],[6214163,2],
  ...[1,2,3].flatMap(occupied => [[54447022,5-occupied,occupied],[74845897,5,occupied],
    [77778835,5,occupied],[6214163,2,occupied]]),
  [96383838,3,1],[96383838,3,2]
];

async function playRevival([code,n,occupied=0]) {
  const s = await makeSession(inputs,core,'GY '+code);
  try {
    const ids = code===74845897 ? [373085,816427,1533292,1662004,2377034]
      : code===96383838 ? [756652,1929294,2830619]
        : code===77778835 ? [76812113,76812113,76812113,91932350,91932350]
          : [89631139,46986414,91152256,74677422,70781052];
    for (let i=0;i<n;i++) s.add(ids[i],0,16,0,1);
    for (let i=0;i<occupied;i++) s.add(91152256,0,4,i);
    if (code===43434803) s.add(89631139,1,16,0,1);
    if ([6214163,77778835].includes(code)) {
      s.add(91152256,0,2);
      s.add(code,0,8,2,8);
    } else s.add(code,0,2);
    s.baseDecks().start();
    perform(s,'activate',code,{select:p => p.selects.map(v=>v.code)});
    return s.messages;
  } finally { s.duel.close(); }
}

for (const [index,fixture] of revivals.entries()) {
  test('simultaneous GY revivals '+index+' · '+fixture[0]+' in the native engine', async t => {
    const messages = await playRevival(fixture);
    const [code,n,occupied=0] = fixture;
    const count = code===6214163 ? 2 : Math.min(n,5-occupied);
    const moves = messages.filter(m=>m.type===50 && m.from.location===16 && m.to.location===4);
    assert.equal(moves.length,count);
    for (const viewer of [0,1]) {
      const events = eventsFor(messages,viewer);
      const groups = events.filter(e=>e.type==='native-field-return');
      const summons = events.filter(e=>e.type==='summon' && e.nativeRevivalConfirmed);
      assert.equal(summons.length,count);
      assert.ok(summons.every(e=>e.nativeReturnGrouped && !publicSummonSound(e) && !createPublicCombatVisual(e,{})));
      const owner = viewer===0?'player':'opponent';
      const slots = moves.map(m=>({owner,zoneIndex:m.to.sequence,zoneType:'main'}));
      assert.equal(groups.length,1);
      const [event] = groups;
      assert.deepEqual(event.slots,slots);
      assert.equal(event.sourceZone,'graveyard');
      assert.equal(event.sourceSide,owner);
      assert.equal(event.card,undefined);
      const profile = count===2?'revival-pair':'revival-wave';
      const visual = createPublicCombatVisual(event,{});
      assert.deepEqual(visual.source,{owner,zoneType:'graveyard'});
      assert.deepEqual(visual.returnSlots,slots);
      assert.equal(visual.profile,profile);
      assert.equal(resolveDuelSoundCue(event).id,'mass-'+profile);
      const {view,scene}=viewFixture(t);
      view.gameState.getMonsterEntries = side => side===owner ? slots.map(slot=>({...slot,card:{}})) : [];
      assert.ok(view.playAnimation(event));
      assert.equal(view.playAnimation({...event}),false);
      assert.equal(scene._combatEffects.length,1);
      assert.equal(scene._monsterPoses.size,count);
      const [effect]=scene._combatEffects;
      assert.equal(effect.group.getObjectByName('revival-rays').count,6*count);
      assert.equal(effect.group.getObjectByName('revival-seals').count,2*count);
      const trails=effect.group.getObjectByName('revival-streams');
      effect.update(.26);
      const start=trails.instanceMatrix.array.slice();
      effect.update(.54);
      assert.ok(trails.instanceMatrix.array.every(Number.isFinite));
      assert.notDeepEqual(start,trails.instanceMatrix.array);
      scene.clearCombatEffects();
      assert.equal(scene._monsterPoses.size,0);
    }
  });
}

test('single and concealed GY summons keep their individual visibility and sound', async () => {
  for (const fixture of [[83764718,1],[54447022,1],[43434803,1]]) {
    const events = eventsFor(await playRevival(fixture));
    assert.ok(!events.some(e=>e.type==='native-field-return'));
    const summons = events.filter(e=>e.type==='summon');
    if (fixture[0]===43434803) {
      assert.equal(summons.length,2);
      assert.ok(summons.every(e=>!e.card && !publicSummonSound(e) && !e.nativeRevivalConfirmed));
    } else {
      assert.equal(summons.length,1);
      assert.equal(publicSummonSound(summons[0]),'revival');
      assert.equal(createPublicCombatVisual(summons[0],{}).profile,'revival');
    }
  }
});

test('public GY receipts require the same confirmation, distinct zones and matching origins', () => {
  const packets = (sequence,controller=0,reason=2048,position=1) => {
    const to={controller,position:1,sequence,location:4};
    return [{type:50,card:46986414,reason,from:{controller,location:16,sequence,position},to},
      {...to,type:62,code:46986414}];
  };
  const finish={type:63};
  const groups = messages=>eventsFor(messages).filter(e=>e.type==='native-field-return');
  for (const suffix of [[finish,...packets(1)],packets(1,1),packets(0),packets(1,0,128),
    packets(1,0,2048,8),[...packets(1),{type:11}],[packets(1)[0],{...packets(1)[1],code:89631139}]]) {
    assert.equal(groups([...packets(0),...suffix,finish]).length,0);
  }
  const both=groups([...packets(0),...packets(1),...packets(1,1),...packets(0,1),finish,finish]);
  assert.deepEqual(both.map(e=>e.sourceSide),['player','opponent']);
  for (const patch of [{sourceZone:'deck'},{sourceZone:null},{summoned:false},{slots:both[0].slots.slice(0,1)}]) {
    const event={...both[0],...patch};
    assert.equal(createPublicCombatVisual(event,{}),null);
    assert.equal(resolveDuelSoundCue(event),null);
  }
});

// One successful summon can pull from two different public piles. The third
// card in some of these sessions comes from the hand, outside that signal.
const mixedReturns = [
  ...[57815601,19326613].flatMap(code=>[0,1,2,3].flatMap(occupied=>
    [false,true].map(reverse=>[code,2,1,occupied,reverse]))),
  ...[2,3,4].flatMap(n=>Array.from({length:n-1},(_,i)=>
    Array.from({length:6-n},(_,occupied)=>[27781371,n,i+1,occupied])).flat()),
  [19326613,2,1,0,false,true],[19326613,2,1,2,true,true]
];

async function playMixed([code,n,graveyardCount,occupied,reverse=false,hand=false]) {
  const s = await makeSession(inputs,core,'mixed summon '+code);
  try {
    const ids = code===57815601 ? [40907115,49885567] : code===19326613
      ? [86937530,52022648] : [59323650,95718355,96540807,22938501];
    if (reverse) ids.reverse();
    const side = code===27781371 ? 1 : 0;
    for (let i=0;i<occupied;i++) s.add(91152256,side,4,i);
    for (let i=0;i<n;i++) s.add(ids[i],side,i<graveyardCount?16:32,0,1);
    if (hand) s.add(65953423,side,2);
    if (code===19326613) s.add(code,side,2);
    else s.add(code,side,8,2,side ? 1 : 8);
    s.baseDecks().start();
    if (side) endTurn(s,{chainCodes:[code]});
    else perform(s,'activate',code,{respond(prompt,C) {
      if (prompt.type===C.OcgMessageType.SELECT_UNSELECT_CARD) {
        return {type:C.OcgResponseType.SELECT_UNSELECT_CARD,index:prompt.select_cards.length ? 0 : null};
      }
    }});
    return s.messages;
  } finally { s.duel.close(); }
}

for (const [index,fixture] of mixedReturns.entries()) {
  test('simultaneous public origins '+index+' · '+fixture[0],async t=>{
    const [code,n,grave,,,hand] = fixture;
    const messages = await playMixed(fixture);
    const moves = messages.filter(m=>m.type===50 && m.to.location===4);
    assert.equal(moves.length,n+Number(!!hand));
    assert.equal(messages.filter(m=>m.type===63).length,1);
    for (const viewer of [0,1]) {
      const owner = (code===27781371 ? 1 : 0) === viewer ? 'player':'opponent';
      const events = eventsFor(messages,viewer);
      const groups = events.filter(e=>e.type==='native-field-return');
      const summons = events.filter(e=>e.type==='summon');
      assert.equal(groups.length,1);
      const [group] = groups;
      assert.equal(group.graveyardCount,grave);
      assert.equal(group.sourceSide,owner);
      const slots = [16,32].flatMap(loc=>moves.filter(m=>m.from.location===loc)
        .map(m=>({owner,zoneIndex:m.to.sequence,zoneType:'main'})));
      assert.equal(slots.length,n);
      assert.deepEqual(group.slots,slots);
      assert.equal(summons.filter(e=>e.nativeReturnGrouped).length,n);
      assert.ok(summons.filter(e=>e.nativeReturnGrouped).every(e=>!publicSummonSound(e) && !createPublicCombatVisual(e,{})));
      assert.equal(summons.filter(e=>!e.nativeReturnGrouped).length,Number(!!hand));
      const visual = createPublicCombatVisual(group,{});
      assert.deepEqual(visual.source,{owner,zoneType:'graveyard'});
      assert.deepEqual(visual.banishedSource,{owner,zoneType:'banished'});
      assert.equal(visual.profile,'mixed-return');
      assert.equal(resolveDuelSoundCue(group).id,'mass-mixed-return');
      const {view,scene}=viewFixture(t);
      view.gameState.getMonsterEntries = side=>side===owner ? slots.map(slot=>({...slot,card:{}})) : [];
      assert.ok(view.playAnimation(group));
      assert.equal(view.playAnimation({...group}),false);
      const [fx] = scene._combatEffects;
      assert.equal(scene._combatEffects.length,1);
      const streams = fx.group.getObjectByName('return-streams');
      assert.equal(streams.count,16*n);
      fx.update(0);
      const pos = i => streams.instanceMatrix.array[(16*i)*16+14] + fx.group.position.z;
      const sign = owner==='player' ? 1 : -1;
      for(let i=0;i<n;i++) assert.ok(Math.abs(pos(i)-sign*(i<grave?3.4:1.24))<1e-5);
      fx.update(.44);
      assert.ok(streams.instanceMatrix.array.every(Number.isFinite));
      assert.equal(fx.group.getObjectByName('return-halos').count,2*n);
      scene.clearCombatEffects();
      assert.equal(fx.group.children.length,0);
    }
  });
}

test('mixed returns reject invalid pile boundaries and ignore solitary or concealed origins',()=>{
  const move = (location,sequence,position=1) => {
    const to={controller:0,position:1,sequence,location:4};
    return [{type:50,card:46986414,reason:2048,from:{controller:0,location,sequence,position},to},
      {...to,type:62,code:46986414}];
  };
  const end={type:63};
  const groups = messages=>eventsFor(messages).filter(e=>e.type==='native-field-return');
  const [event]=groups([...move(16,0),...move(32,1),end]);
  for(const patch of [{graveyardCount:0},{graveyardCount:2},{graveyardCount:1.2},{graveyardCount:null},
      {summoned:false},{negated:true},{sourceZone:'banished'},{slots:[event.slots[0],event.slots[0]]}]) {
    const bad={...event,...patch,get card(){assert.fail('card read');}};
    assert.equal(createPublicCombatVisual(bad,{}),null);
    assert.equal(resolveDuelSoundCue(bad),null);
  }
  for(const middle of [[end,...move(32,1)],move(32,1,8),move(2,1),move(32,0),[...move(32,1),{type:11}]]) {
    assert.ok(groups([...move(16,0),...middle,end]).every(e=>!e.graveyardCount));
  }
});
