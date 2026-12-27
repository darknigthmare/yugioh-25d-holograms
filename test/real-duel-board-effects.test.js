import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { boardEffectKey, publicBoardEffect } from '../src/ui/PublicBoardEffect.js';
import { createBoardEffect3D } from '../src/ui/BoardEffect3D.js';
import { RealDuelView } from '../src/ui/RealDuelView.js';
import { RealDuelScene3D } from '../src/ui/RealDuelScene3D.js';

const loc = (controller, location, sequence, position = 1) => ({ controller, location, sequence, position });
const monster = loc(1,4,6), spell = loc(0,8,3);
const slot = { owner: 'opponent', zoneType: 'extra', zoneIndex: 0 };
const origin = { owner: 'player', zoneType: 'spell', zoneIndex: 3 };
const counter = { type:101, counter_type: 0x103, count:3, ...spell };
const trap = () => { throw new Error('private identity read'); };

function stream() {
  const context = createNativeVisualContext();
  const translate = m => translateNativeVisualEvents(m, context).events[0];
  translate({ type:70, code:17626381, ...spell, chain_size:1 });
  return translate;
}

function fixture() {
  const pending = new Map(), motion = { matches:false }, documentRef = { hidden:false };
  let now = 0, next = 0;
  const windowRef = {
    performance:{ now:() => now }, matchMedia:() => motion,
    requestAnimationFrame(fn) { pending.set(++next, fn); return next; },
    cancelAnimationFrame(n) { pending.delete(n); }
  };
  const view = new RealDuelView({ enable3D:false, documentRef, windowRef });
  const scene = new RealDuelScene3D({ documentRef, windowRef });
  scene.scene = new THREE.Scene();
  scene.camera = new THREE.PerspectiveCamera();
  scene.renderer = { render(){} };
  scene.active = true;
  view.active = true;
  view.scene3D = scene;
  view.gameState = { get playerDeck(){ return trap(); }, get opponentHand(){ return trap(); } };
  view._publicZonePosition = ref => [ref.zoneIndex ?? 7, .62, ref.owner === 'player' ? 4 : -4];
  return { view,scene,pending,motion,documentRef,translate:stream(),
    tick(ms) {
      now += ms;
      const [id, fn] = pending.entries().next().value;
      pending.delete(id); fn(now);
    }
  };
}

test('native board messages expose only confirmed public anchors and bounded quantities', () => {
  const t = stream();
  const target = publicBoardEffect(t({ type:83, cards:[monster] }));
  assert.deepEqual(target, { kind:'target', anchor:slot, linkNumber:1 });
  assert.ok(Object.isFrozen(target) && Object.isFrozen(target.anchor));
  for (const [type, kind] of [[93,'equip'], [96,'target'], [97,'cancel-target']]) {
    const effect = publicBoardEffect(t({ type, card:spell, target:monster }));
    assert.deepEqual(effect,{ kind, source:origin, anchor:slot });
    assert.ok(Object.isFrozen(effect.source));
  }
  for (const [type, kind] of [[101,'counter-add'], [102,'counter-remove']]) {
    assert.deepEqual(publicBoardEffect(t({ ...counter,type })), { kind,anchor:origin,amount:3 });
  }
  for (const [type, kind] of [[75,'negate-activation'],[76,'negate-effect']]) {
    assert.deepEqual(publicBoardEffect(t({ type,chain_size:1 })), { kind, anchor:origin, linkNumber:1 });
  }
  assert.equal(publicBoardEffect(t({ type:73, chain_size:1 })), null);
  const banish = t({ type:50, card:123, from:loc(1,2,9), to:loc(1,32,14) });
  assert.deepEqual(publicBoardEffect({ ...banish, get from(){ return trap(); } }),
    { kind:'banish', anchor:{owner:'opponent',zoneType:'banished'} });
  assert.equal(publicBoardEffect(t({ type:50, card:123, from:spell, to:loc(0,32,0,8) })), null);
  assert.deepEqual(publicBoardEffect(t({type:83,cards:[loc(0,8,7)]})).anchor, { owner:'player',zoneType:'spell',zoneIndex:4 });
});

test('hidden, malformed and private inputs cannot activate the old chain shield or identify a hidden position', () => {
  const { view, scene, translate:t } = fixture();
  const negation = t({ type:75, chain_size:1 });
  const c = t(counter);
  const bad = [
    { ...negation, hidden:true, get card(){ return trap(); } },
    { ...negation, card:{isSetFaceDown:true,get name(){return trap();}} },
    { ...negation, private:true, get card(){return trap();} },
    { ...negation, faceDown:true, get card(){return trap();} },
    { ...negation, negated:false }, { ...negation, stage:'resolved' },
    { ...negation, linkNumber:0 }, { ...negation, negation:'attack' },
    { ...c, count:65536, delta:65536 }, { ...c, delta:0 }, { ...c,counterType:-1 },
    { ...c,zoneIndex:5 }, { ...c, zoneType:'graveyard' },
    { type:'equip', source:{ ...origin, private:true }, to:slot },
    { type:'target',source:origin,to:{ ...slot,zoneIndex:2 } },
    { type:'target',target:'opponent',zoneType:'hand',get zoneIndex(){return trap();} },
    { type:'target',target:'player',zoneType:'deck',get zoneIndex(){return trap();} },
    { type:'move',to:{owner:'player',zoneType:'banished'},get card(){return trap();} }
  ];
  for (const event of bad) {
    assert.equal(publicBoardEffect(event), null);
    assert.equal(view.playAnimation(event), false);
  }
  assert.equal(scene._combatEffects.length,0);
  const blind = { ...c,get card(){return trap();},get nativeStats(){return trap();} };
  assert.equal(view.playAnimation(blind),true);
  scene.deactivate();
});

test('native links deduplicate within one Chain and do not cancel a charged attack or animate the replacement', () => {
  const { view,scene,translate:t } = fixture();
  const target = t({ type:83,cards:[monster] });
  const n = t({ type:75,chain_size:1 });
  assert.equal(boardEffectKey(publicBoardEffect(n),0),boardEffectKey(publicBoardEffect({...n,negation:'effect'}),0));
  scene.playCombatEffect({ kind:'attack',attackStage:'charge',source:slot,card:{id:'21830680'} });
  const charge = scene._combatEffects[0];
  for (const event of [target,n]) {
    assert.equal(view.playAnimation(event),true);
    assert.equal(view.playAnimation(event),false);
    assert.equal(view.playAnimation({...event}),false);
  }
  assert.equal(scene._combatEffects[0],charge);
  assert.equal(scene._combatEffects.length,3);
  assert.equal(scene._monsterPoses.size,0);
  assert.equal(scene._duelistGestures.size,0);
  view.playAnimation(t({type:74}));
  assert.equal(view.playAnimation({...n}),true);
  assert.equal(scene._combatEffects.length,3);
  for(let i=0;i<12;i++) scene.playBoardEffect({kind:'target',anchor:[i,.62,0]});
  assert.equal(scene._combatEffects.length,6);
  assert.equal(scene._combatEffects[0],charge);
  scene.deactivate();
});

test('board cues use one RAF, follow the camera, pause and retire without leaving a loop', () => {
  const { view,scene,pending,tick,documentRef,translate:t } = fixture();
  const event = t({type:93,card:spell,target:monster});
  assert.equal(view.playAnimation(event),true);
  const effect = scene._combatEffects[0];
  assert.ok(effect.group.position.distanceTo(new THREE.Vector3(0,.68,-4)) < 1e-6);
  scene.camera.rotation.y = .44;
  tick(320);
  assert.ok(effect.group.children[0].quaternion.equals(scene.camera.quaternion));
  assert.equal(pending.size,1);
  documentRef.hidden = true;
  scene._boundVisibility();
  assert.equal(pending.size,0);
  assert.equal(view.playAnimation({ ...event }),false);
  documentRef.hidden = false;
  scene._boundVisibility();
  tick(1100);
  assert.equal(scene._combatEffects.length,0);
  assert.equal(scene.scene.children.length,0);
  assert.equal(pending.size,0);
  assert.equal(effect.group.parent,null);
});

test('switching to reduced motion disposes an in-flight cue, including all instanced meshes', () => {
  const { view,scene,pending,motion,translate:t } = fixture();
  const event = t(counter);
  assert.equal(view.playAnimation(event),true);
  const first = scene._combatEffects[0];
  const batch = first.group.getObjectByName('counter-crystals');
  assert.equal(batch.count,3);
  let disposed = 0;
  batch.addEventListener('dispose',()=>disposed++);
  motion.matches = true;
  scene._boundMotionPreference(motion);
  assert.equal(disposed,1);
  assert.equal(view.playAnimation({ ...event }),false);
  assert.equal(scene._combatEffects.length,0);
  assert.equal(pending.size,0);
  scene.deactivate();
  assert.equal(disposed,1);
});

test('the pile VFX project no card, source or pile index and distinguish a discard from a simple send', () => {
  const t = stream();
  const enter = (location, reason) => t({ type:50, card:123, from:loc(1,2,7), to:loc(1,location,12), reason });
  for (const [location, zoneType, reason, kind] of [
    [16,'graveyard',0x40,'graveyard'], [16,'graveyard',0x4040,'discard'],
    [32,'banished',0x4000,'banish'], [64,'extra-deck',0x40,'extra-return']
  ]) {
    const arrival = enter(location, reason);
    const effect = publicBoardEffect({ ...arrival, get from() { return trap(); },
      to:{ ...arrival.to, get zoneIndex() { return trap(); } }, card:{ get id() { return trap(); } } });
    assert.deepEqual(effect,{ kind, anchor:{owner:'opponent',zoneType} });
    assert.ok(Object.isFrozen(effect) && Object.isFrozen(effect.anchor));
    for (const flag of ['hidden','faceDown','isSetFaceDown','isHidden','private']) {
      assert.equal(publicBoardEffect({ ...arrival, [flag]:true, get card(){ return trap(); } }), null);
      assert.equal(publicBoardEffect({ ...arrival, to:{ ...arrival.to, [flag]:true }, get card(){ return trap(); } }), null);
      assert.equal(publicBoardEffect({ ...arrival, card:{ [flag]:true } }), null);
    }
    assert.equal(publicBoardEffect({ ...arrival, card:null }), null);
  }
  assert.equal(publicBoardEffect({ type:'discard', target:'player' }), null);
  assert.equal(publicBoardEffect({ type:'discard', target:'hand', publicDiscard:true }), null);
  assert.deepEqual(publicBoardEffect({ type:'discard', target:'player', publicDiscard:true, get card(){return trap();} }),
    { kind:'discard', anchor:{ owner:'player',zoneType:'graveyard' } });
});

test('successive arrivals on one pile replace the same marker without stacking or repeating the cue', () => {
  const { scene, view, translate:t, pending, tick } = fixture();
  const send = t({ type:50, card:123, from:spell, to:loc(0,16,2) });
  assert.equal(view.playAnimation(send),true);
  const marker = scene._combatEffects[0];
  assert.equal(marker.boardKind,'graveyard');
  const discard = t({ type:50, card:123, from:loc(0,2,1), to:loc(0,16,3), reason:0x4000 });
  assert.equal(view.playAnimation(discard),true);
  assert.equal(view.playAnimation(discard),false);
  assert.equal(marker.group.parent,null);
  assert.equal(scene._combatEffects.length,1);
  assert.equal(scene._combatEffects[0].boardKind,'discard');
  assert.equal(pending.size,1);
  tick(1100);
  assert.equal(scene._combatEffects.length,0);
  assert.equal(pending.size,0);
  scene.deactivate();
});

test('native control, swap and relocation are restricted to two unambiguous public addresses', () => {
  const t = stream();
  const moved = (from,to) => t({ type:50,card:123,from,to });
  const exchanged = (a,b) => t({ type:55,card1:{ ...a,code:123 },card2:{ ...b,code:234 } });
  const to = loc(0,4,2);
  const control = moved(monster,to), relocate = moved(spell,to), swap = exchanged(monster,to);
  for (const [event,kind,source] of [[control,'control',slot],[relocate,'relocate',origin],[swap,'swap',slot]]) {
    const effect = publicBoardEffect({ ...event,card:{get name(){return trap();}},targetCard:{get id(){return trap();}} });
    assert.deepEqual(effect,{ kind, source, anchor:{owner:'player',zoneType:'main',zoneIndex:2} });
    assert.ok([effect,effect.anchor,effect.source].every(Object.isFrozen));
    for(const patch of [{ hidden:true },{ faceDown:true },{ private:true },{ card:null },{ card:{ isHidden:true } },
      { from:{ ...source,private:true } },{ from:{ ...source,zoneType:'hand',get zoneIndex(){return trap();} } }]) {
      assert.equal(publicBoardEffect({ ...event,...patch }),null);
    }
  }
  assert.equal(publicBoardEffect(exchanged(monster,loc(0,4,1,8))),null);
  assert.equal(publicBoardEffect(moved(loc(1,2,3),to)),null);
  assert.equal(publicBoardEffect(moved(to,to)),null);
  assert.equal(publicBoardEffect(moved(loc(0,8,7),loc(0,8,4))),null);
  assert.equal(publicBoardEffect(moved(monster,loc(0,4,5))).kind,'control');
});

test('pile markers never expose a hand, concealed inspection, card order or count', () => {
  const t = stream();
  for (const [shuffle,reveal,zoneType,location] of [[32,30,'deck',1],[39,42,'extra-deck',64]]) {
    const mix = t({ type:shuffle,player:1 });
    const seen = t({ type:reveal,cards:[{ ...loc(1,location,8),code:123 }] });
    const anchor = { owner:'opponent',zoneType };
    for (const [event,kind] of [[mix,'shuffle'],[seen,'reveal']]) {
      assert.deepEqual(publicBoardEffect({ ...event,get zoneIndex(){return trap();} }),{ kind,anchor });
      assert.equal(publicBoardEffect({ ...event,hidden:true,get card(){return trap();} }),null);
      assert.equal(publicBoardEffect({ ...event,private:true,get card(){return trap();} }),null);
      assert.equal(publicBoardEffect({ ...event,zoneType:'hand',get zoneIndex(){return trap();} }),null);
    }
    assert.equal(publicBoardEffect({ ...seen, publicReveal:false, get card(){return trap();} }),null);
    assert.equal(publicBoardEffect({ ...seen,card:{isSetFaceDown:true} }),null);
  }
});

test('material cues only disclose the public host and reject malformed, private or out-of-play addresses', () => {
  const event = { type:'move', nativeMaterial:{ ...slot,change:'attach' }, faceDown:false, hidden:false,
    get from(){return trap();}, card:{get id(){return trap();}}, to:{ zoneType:'overlay',get overlayIndex(){return trap();} } };
  assert.deepEqual(publicBoardEffect(event), { kind:'xyz-attach', anchor:slot });
  for (const override of [{ hidden:true },{ private:true },{ faceDown:true },{ nativeDestroyed:true },
    { to:{zoneType:'overlay',private:true} },{ to:{zoneType:'graveyard'} },
    ...[{ zoneIndex:2 },{ zoneType:'deck' },{ owner:null },{ hidden:true },{ change:'detach' }]
      .map(patch => ({ nativeMaterial:{...event.nativeMaterial,...patch} }))]) {
    assert.equal(publicBoardEffect(Object.assign(Object.create(event),override)), null);
  }
  const stance = { ...slot, type:'toggle-position', nativePositionChange:true, nativeStanceChange:true,
    hidden:false,faceDown:false,publicReveal:false,position:'attack',card:{} };
  assert.deepEqual(publicBoardEffect(stance),{ kind:'stance-attack', anchor:slot });
  for (const invalid of [{ publicReveal:true },{ nativePositionChange:false },{ nativeStanceChange:false },
    { position:'hidden' },{ zoneType:'spell' },{ card:{ isHidden:true } }]) {
    assert.equal(publicBoardEffect({ ...stance,...invalid }), null);
  }
});

test('all board cue types use finite bounded geometry and release every GPU resource once', () => {
  const anchor = [0,.62,4], source = [4,.62,-5];
  const camera = new THREE.PerspectiveCamera();
  camera.rotation.set(-.4,.6,0);
  const cues = [
    ...['tribute','release','cost','fusion','ritual','link','synchro','departure'].map(use => ({kind:'token-'+use})),
    { kind:'target' }, { kind:'equip', source }, { kind:'cancel-target', source },
    { kind:'resolve' }, { kind:'negate-activation' }, { kind:'negate-effect' }, { kind:'banish' },
    { kind:'counter-add', amount:65535 }, { kind:'counter-remove', amount:1 },
    { kind:'graveyard' }, { kind:'discard' }, { kind:'extra-return' },
    { kind:'stance-attack' }, { kind:'stance-defense' }, { kind:'xyz-attach' }, { kind:'xyz-detach' },
    { kind:'shuffle' }, { kind:'reveal' }, { kind:'control',source }, { kind:'swap',source }, { kind:'relocate',source }, { kind:'xyz-transfer',source }
  ];
  for (const cue of cues) {
    const effect = createBoardEffect3D({ ...cue, anchor });
    assert.ok(effect.duration <= 1100);
    assert.equal(createBoardEffect3D({ ...cue, anchor, reducedMotion:true }),null);
    const resources = new Map();
    const observe = object => {
      if (resources.has(object)) return;
      resources.set(object,0);
      object.addEventListener('dispose',()=>resources.set(object,resources.get(object)+1));
    };
    let draws = 0;
    effect.group.traverse(object => {
      if (!object.isMesh) return;
      draws++;
      observe(object.geometry);
      observe(object.material);
      if (object.isInstancedMesh) observe(object);
      for (const attribute of Object.values(object.geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite));
    });
    assert.ok(draws>0 && draws<=10);
    if (cue.amount) assert.equal(effect.group.getObjectByName('counter-crystals').count,Math.min(8,cue.amount));
    for (const t of [0,.19,.39,.53,.87,.99]) {
      assert.equal(effect.update(t,camera),true);
      effect.group.updateMatrixWorld(true);
      effect.group.traverse(object => {
        assert.ok(object.matrixWorld.elements.every(Number.isFinite));
        if (object.isInstancedMesh) assert.ok(object.instanceMatrix.array.every(Number.isFinite));
      });
    }
    assert.equal(effect.update(1,camera),false);
    assert.equal(effect.dispose(),true);
    assert.equal(effect.dispose(),false);
    assert.equal(effect.update(.25,camera),false);
    for (const count of resources.values()) assert.equal(count,1);
  }
});

test('arbitrary world endpoints and missing public sources cannot create a beam', () => {
  const { scene,pending } = fixture();
  const anchor = [0,.62,4];
  const bad = [
    { kind:'equip',anchor }, { kind:'cancel-target',anchor,source:[0,NaN,4] },
    { kind:'target',anchor,source:[0,100,0] },{ kind:'counter-add',anchor,amount:1.5 },
    { kind:'banish',anchor,source:[0,.62,1] }, { kind:'target',anchor:[] },
    { kind:'discard',anchor,source:[0,.62,1] }, { kind:'graveyard',anchor,source:[0,.62,1] },
    { kind:'extra-return',anchor,source:[0,.62,1] },
    { kind:'control',anchor }, { kind:'relocate',anchor }, { kind:'swap',anchor },
    { kind:'swap',source:anchor,anchor }, { kind:'relocate',source:anchor,anchor },
    { kind:'reveal',source:anchor,anchor }, { kind:'shuffle',source:anchor,anchor },
    { kind:'target',anchor,hidden:true }, { kind:'target',anchor,private:true },
    { kind:'toString',anchor }
  ];
  for (const input of bad) assert.equal(scene.playBoardEffect(input),false);
  assert.equal(scene._combatEffects.length,0);
  assert.equal(pending.size,0);
});

test('only a publicly solved link projects a resolution once, never a target or a private source', () => {
  const { view, scene, translate:t } = fixture();
  const solving = t({type:72, chain_size:1});
  assert.equal(publicBoardEffect(solving), null);
  const event = t({type:73, chain_size:1});
  const result = publicBoardEffect(event);
  assert.deepEqual(result, { kind:'resolve', anchor:origin, linkNumber:1 });
  for (const bad of [{hidden:true}, {private:true}, {faceDown:true}, {negated:true},
    {stage:'solving'}, {linkNumber:256}, {zoneType:'hand'}, {zoneType:'deck'}]) {
    assert.equal(publicBoardEffect({...event, ...bad, get card(){return trap();}}), null);
  }
  assert.equal(publicBoardEffect({...event, card:{isSetFaceDown:true}}), null);
  assert.equal(view.playAnimation(event), true);
  assert.equal(view.playAnimation({...event}), false);
  assert.equal(scene._combatEffects.length,1);
  assert.equal(scene._monsterPoses.size,0);
  assert.equal(view.playAnimation({...event, type:'chain-negated', negated:true, negation:'effect',stage:'negated'}),false);
  scene.deactivate();
});

test('one visible destruction splits into a single bounded batch with falling, disposable fragments', async () => {
  const { createCombatVisualEffect } = await import('../src/ui/CombatVisualEffects.js');
  const fx = createCombatVisualEffect({kind:'destroy', source:[1,.62,3]});
  const batch = fx.group.getObjectByName('destruction-fractured-light-shards');
  assert.equal(batch.count,18);
  let releases = 0;
  batch.addEventListener('dispose', () => releases++);
  const heights = [.1,.45,.99].map(time => {
    fx.update(time);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
    return batch.instanceMatrix.array[13];
  });
  assert.ok(heights[0] < heights[1] && heights[1] > heights[2] && heights[2] >= 0);
  fx.dispose();
  fx.dispose();
  assert.equal(releases,1);
  assert.equal(createCombatVisualEffect({kind:'destroy', reducedMotion:true}).group.children.length,0);
});

test('Token cues keep only the confirmed former monster slot and reject hidden or contradictory receipts', () => {
  const anchor = { owner:'opponent', zoneType:'main', zoneIndex:3 };
  const secret = () => assert.fail('A Token signal must not inspect IDs, names, payments or destinations');
  const card = { isToken:true, isSetFaceDown:false, controllerId:'opponent', get id(){return secret();}, get name(){return secret();} };
  const receipt = { type:'token-use', nativeTokenUse:'fusion', target:'opponent', zoneType:'main', zoneIndex:3,
    hidden:false, faceDown:false, card, get to(){return secret();}, get reason(){return secret();} };
  assert.deepEqual(publicBoardEffect(receipt),{kind:'token-fusion',anchor});
  const depart = Object.assign(Object.create(receipt),{type:'token-departure',nativeTokenEffect:true});
  assert.deepEqual(publicBoardEffect(depart),{kind:'token-departure',anchor});
  for (const patch of [{private:true},{hidden:true},{hidden:undefined},{faceDown:true},{zoneType:'hand'},
    {zoneType:'field'},{zoneIndex:5},{owner:'player'},{nativeTokenUse:'xyz'},{nativeTokenUse:'__proto__'},
    {type:'token-departure',nativeTokenEffect:false}]) {
    const event = Object.assign(Object.create(receipt),patch);
    Object.defineProperty(event,'card',{get:secret});
    assert.equal(publicBoardEffect(event),null);
  }
  for (const override of [{controllerId:'player'},{isToken:false},{isSetFaceDown:true},{private:true}]) {
    assert.equal(publicBoardEffect(Object.assign(Object.create(receipt),
      {card:Object.assign(Object.create(card),override)})),null);
  }
});

test('six concurrent effects reuse six layers with independent opacity, camera, retirement and cleanup',()=>{
  const {scene,tick,pending} = fixture();
  const cues = ['fusion','synchro','link','cost','ritual','departure'];
  for(const [i,use] of cues.entries()) {
    assert.ok(scene.playBoardEffect({kind:'token-'+use,anchor:[i,.62,1]}));
    tick(37);
  }
  const batches = scene._boardBatches.batches;
  assert.equal(batches.size,6);
  const prism = batches.get('token-prism').batch;
  const particles = batches.get('token-particles').batch;
  assert.equal(prism.count,6);
  assert.equal(particles.count,25);
  assert.equal(batches.get('slot-radiance').batch.count,24);
  const colour=prism.geometry.attributes.color;
  assert.ok(colour.getW(0)>colour.getW(5));
  assert.notEqual(colour.getX(0),colour.getX(1));
  assert.ok(prism.instanceMatrix.array.every(Number.isFinite));
  scene.camera.rotation.y=.56;
  const before=prism.instanceMatrix.array.slice();
  tick(17);
  assert.notDeepEqual(prism.instanceMatrix.array,before);
  let disposed=0;
  for(const {batch} of batches.values()) for(const object of [batch,batch.geometry,batch.material])
    object.addEventListener('dispose',()=>disposed++);
  assert.ok(scene.playBoardEffect({kind:'token-departure',anchor:[5,.62,1]}));
  tick(112);
  assert.equal(particles.count,25);
  assert.equal(disposed,0);
  tick(610);
  assert.ok(prism.count>0 && prism.count<6);
  tick(800);
  assert.equal(disposed,18);
  assert.equal(batches.size,0);
  assert.equal(scene.scene.children.length,0);
  assert.equal(pending.size,0);
  scene.deactivate();
  assert.equal(disposed,18);
});

test('mixed Xyz, counter and negation markers batch only compatible layers, including signs',()=>{
  const {scene,tick} = fixture();
  for(const [i,kind] of ['xyz-attach','xyz-detach','counter-add','counter-remove','negate-activation','negate-effect'].entries()) {
    assert.ok(scene.playBoardEffect({kind,amount:4,anchor:[i,.62,1]}));
  }
  tick(180);
  const batches = scene._boardBatches.batches;
  for (const [layer,count] of Object.entries({'xyz-core':2,'xyz-minus':3,'xyz-trail':16,
    'glyph-shadow':4,minus:3,'seal-rays':16,'activation-cross':2,'broken-circuit':2})) {
    const {batch} = batches.get(layer);
    assert.equal(batch.count,count);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
  }
  for (let i=0; i<6; i++) assert.ok(scene.playBoardEffect({kind:'counter-add',amount:8,anchor:[i,.62,1]}));
  tick(170);
  assert.equal(batches.get('minus').batch.count,12);
  assert.ok(!batches.has('counter-crystals') && !batches.has('glyph-bezel'));
  scene.clearCombatEffects();
  assert.equal(batches.size,0);
  scene.dispose();
});

test('Xyz transfer follows a public overlay MOVE during resolution, without any card or material index', () => {
  const from = { ...monster, overlay_sequence:1 }, to = { ...loc(0,4,0), overlay_sequence:2 };
  const host = { owner:'player', zoneType:'main', zoneIndex:0 };
  const move = { type:50, from, to, card:45894482, reason:0x200008 };
  const context = createNativeVisualContext({getCardMetadata:id => ({id})});
  const signal = m => translateNativeVisualEvents(m,context).events.find(e => e.type === 'xyz-transfer');
  signal({ type:70, ...loc(0,4,0), code:33113958, chain_size:1 });
  assert.equal(signal(move), undefined);
  signal({ type:72, chain_size:1 });
  const result = signal(move);
  assert.deepEqual(result, { type:'xyz-transfer', from:slot, to:host, hidden:false, faceDown:false, nativeTransfer:true });
  const projection = publicBoardEffect({ ...result, get card(){return trap();} });
  assert.deepEqual(projection,{kind:'xyz-transfer',source:slot,anchor:host});
  assert.ok([projection,projection.anchor,projection.source].every(Object.isFrozen));
  for (const patch of [{ from:host },{ from:origin },{ hidden:true },{ private:true },{ nativeTransfer:false },
    { faceDown:true },{ to:{ ...slot,owner:'player' } },{ to:{ ...host,zoneIndex:5 } },
    { to:{ owner:'player',zoneType:'hand',get zoneIndex(){return trap();} } }]) {
    assert.equal(publicBoardEffect({ ...result,...patch }),null);
  }
  for (const patch of [{ from:to },{ reason:0 },{ from:monster },{ from:{ ...from, position:8 } },
    { to:{ ...to,position:0 } },{ to:{ ...to,location:64 } },{ to:{ ...to,overlay_sequence:-1 } },
    { to:{ ...to,sequence:5 } }]) assert.equal(signal({ ...move,...patch }),undefined);
  signal({ type:76, chain_size:1 });
  assert.equal(signal(move),undefined);
});

test('graveyard and banishment effects share compatible geometry across both public piles',()=>{
  const {scene,tick} = fixture();
  for(const [i,kind] of ['graveyard','banish','shuffle','reveal','graveyard','banish'].entries()) {
    assert.ok(scene.playBoardEffect({kind,anchor:[i,.62,1]}));
  }
  tick(180);
  const batches = scene._boardBatches.batches;
  for (const [layer,count] of Object.entries({'grave-star':2,'grave-columns':4,'grave-wisps':20,
    'rift-shards':12,whirlpool:6,infall:24})) {
    const {batch} = batches.get(layer);
    assert.equal(batch.count,count);
    assert.ok(batch.instanceMatrix.array.every(Number.isFinite));
  }
  scene.clearCombatEffects();
  assert.equal(batches.size,0);
  scene.dispose();
});

test('Xyz target departures follow the announced pair, including control changes and replaced occupants', () => {
  const x = loc(0,4,0), y = loc(1,4,0), z = loc(0,4,2);
  const departed = {owner:'player',zoneType:'main',zoneIndex:2};
  for (const mode of ['move','swap','negated','missing','unrelated','altered']) {
    const context = createNativeVisualContext({getCardMetadata:id => ({id})});
    const send = msg => translateNativeVisualEvents(msg,context);
    send({...x,type:70,code:33113958,chain_size:1});
    send({type:83,cards:mode === 'missing' ? [x] : [x,y]});
    send({...spell,type:70,code:94192409,chain_size:2});
    send({type:72,chain_size:2});
    if (mode === 'swap') send({type:55,card1:{...y,code:59479050},card2:{...z,code:45894482}});
    else if (mode !== 'unrelated') send({type:50,from:y,to:z,card:59479050,reason:2048});
    send({type:50,from:z,to:loc(0,64,0,8),get card(){return trap();},reason:64});
    send({type:50,from:loc(0,2,0),to:z,card:59479050});
    assert.equal(send({type:73,chain_size:2}).events.some(e=>e.type === 'xyz-transfer-interrupted'),false);
    send({type:72,chain_size:1});
    if (mode === 'negated') send({type:76,chain_size:1});
    if (mode === 'altered') send({type:50,card:45894482,from:{...x,overlay_sequence:1},
      to:{...z,overlay_sequence:1},reason:0x200008});
    const result = send({type:73,chain_size:1});
    const notices = result.events.filter(e=>e.type === 'xyz-transfer-interrupted');
    if (!['swap','move'].includes(mode)) assert.equal(notices.length,0);
    else {
      assert.deepEqual(notices,[{type:'xyz-transfer-interrupted',nativeTransfer:true,resolved:true,linkNumber:1,
        from:departed,hidden:false,faceDown:false,extraDeckLinks:[2],controlLinks:[2]}]);
      assert.match(result.logs[0].message,/Retour à l’Extra Deck au Maillon 2/);
      assert.equal(publicBoardEffect(notices[0]),null);
      assert.match(result.logs[0].message,/Une cible a quitté sa Zone Monstre/);
      assert.equal(send({type:73,chain_size:1}).events.some(e=>e.type === 'xyz-transfer-interrupted'),false);
    }
  }
});

test('two Xyz hosts lost in one Chain cannot be replaced by new occupants of their old zones', () => {
  const x = loc(0,4,0), y = loc(1,4,0);
  const context = createNativeVisualContext({getCardMetadata:id => ({id})});
  const send = msg => translateNativeVisualEvents(msg,context);
  send({...x,type:70,code:33113958,chain_size:1});
  send({type:83,cards:[x,y]});
  for (const n of [2,3,4,5]) send({...spell,type:70,code:n>=4 ? 66604523 : 94192409,chain_size:n});
  for (const n of [5,4]) {
    send({type:72,chain_size:n});
    send({type:55,card1:{...x,code:n===5 ? 33113958 : 59479050},card2:{...y,code:n===5 ? 59479050 : 33113958}});
    send({type:73,chain_size:n});
  }
  for (const [n,from] of [[3,x],[2,y]]) {
    send({type:72,chain_size:n});
    send({type:50,from,to:loc(0,64,0,8),get card(){return trap();},reason:64});
    // A replacement in the same slot leaves again. It was never targeted.
    send({type:50,from:loc(0,2,0),to:from,card:45894482});
    send({type:50,from,to:loc(0,2,0,8),get card(){return trap();},reason:64});
    send({type:73,chain_size:n});
  }
  send({type:72,chain_size:1});
  const {events,logs} = send({type:73,chain_size:1});
  const [notice] = events.filter(e=>e.type === 'xyz-transfer-interrupted');
  assert.deepEqual(notice,{type:'xyz-transfer-interrupted',nativeTransfer:true,resolved:true,linkNumber:1,
    hidden:false,faceDown:false,controlLinks:[5,4],extraDeckLinks:[3,2],from:{owner:'player',zoneType:'main',zoneIndex:0},
    secondFrom:{owner:'opponent',zoneType:'main',zoneIndex:0}});
  assert.equal(Object.isFrozen(notice.controlLinks),true);
  assert.equal(Object.isFrozen(notice.extraDeckLinks),true);
  assert.match(logs[0].message,/Retour à l’Extra Deck aux Maillons 3 et 2/);
  assert.match(logs[0].message,/Les deux cibles ont quitté leur Zone Monstre/);
  assert.equal(publicBoardEffect(notice),null);
});

test('Xyz zone reuse requires a completed summon and exposes only its posture at resolution', () => {
  const x = loc(0,4,0), y = loc(1,4,0);
  for (const mode of ['public','failed','departed','set','concealed','different','negated']) {
    const context = createNativeVisualContext({getCardMetadata:id => ({id})});
    const send = msg => translateNativeVisualEvents(msg,context);
    send({...x,type:70,code:33113958,chain_size:1});
    send({type:83,cards:[x,y]});
    send({...spell,type:70,code:97077563,chain_size:2});
    send({...spell,type:70,code:94192409,chain_size:3});
    send({type:72,chain_size:3});
    send({type:50,from:y,to:loc(1,64,0,8),get card(){return trap();},reason:64});
    send({type:73,chain_size:3});
    send({type:72,chain_size:2});
    const slot = mode === 'different' ? loc(1,4,1) : mode === 'concealed' ? loc(1,4,0,8) : y;
    send({...slot,type:62,get code(){return mode === 'concealed' ? trap() : 27288416;}});
    if (mode === 'failed') send({type:50,from:slot,to:loc(1,16,0),card:27288416});
    send({type:63});
    if (mode === 'departed') send({type:50,from:slot,to:loc(1,16,0),card:27288416});
    if (mode === 'set') send({...slot,type:53,prev_position:1,position:8,get code(){return trap();}});
    send({type:73,chain_size:2});
    send({type:72,chain_size:1});
    if (mode === 'negated') send({type:76,chain_size:1});
    const result = send({type:73,chain_size:1});
    const notices = result.events.filter(e=>e.type === 'xyz-transfer-interrupted');
    assert.equal(notices.length,mode === 'negated' ? 0 : 1);
    assert.equal(!!notices[0]?.reoccupied,mode === 'public');
    const covered = mode === 'set' || mode === 'concealed';
    assert.equal(!!notices[0]?.faceDownOccupant,covered);
    assert.equal(result.logs.some(log=>log.message.includes('réoccupée')),mode === 'public' || covered);
    assert.equal(result.logs.some(log=>log.message.includes('face cachée')),covered);
    assert.doesNotMatch(JSON.stringify(notices),/27288416|59479050|overlay|card|code|uid/i);
  }
});

test('Xyz position swaps never inspect the code of the other face-down card or retain it in a public slot', () => {
  const x = loc(0,4,0), y = loc(0,4,1), hidden = loc(0,4,2,8);
  for (const reverse of [false,true]) {
    const context = createNativeVisualContext({getCardMetadata:id=>({id})});
    const send = msg => translateNativeVisualEvents(msg,context);
    send({...x,type:70,code:33113958,chain_size:1});
    send({type:83,cards:[x,y]});
    send({...spell,type:70,code:50687050,chain_size:2});
    send({type:72,chain_size:2});
    const visible = {...x,code:33113958}, privateSlot = {...hidden,get code(){return trap();}};
    const packet=reverse ? {card1:privateSlot,card2:visible}:{card1:visible,card2:privateSlot};
    const event=send({type:55,...packet}).events[0];
    assert.equal(event.hidden,true);
    assert.equal(publicBoardEffect(event),null);
    assert.equal(context.publicCodes.has('0:4:0:-'),false);
    assert.equal(context.publicCodes.get('0:4:2:-'),33113958);
    send({type:73,chain_size:2});
    send({type:72,chain_size:1});
    const transfer=send({type:50,card:45894482,from:{...loc(0,4,2),overlay_sequence:1},
      to:{...y,overlay_sequence:2},reason:0x200008}).events.find(e=>e.type==='xyz-transfer');
    assert.deepEqual(transfer.exchangeLinks,[2]);
    assert.ok(Object.isFrozen(transfer.exchangeLinks));
    assert.deepEqual([transfer.from.zoneIndex,transfer.to.zoneIndex],[2,1]);
  }
});
