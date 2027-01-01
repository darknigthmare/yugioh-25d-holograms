import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readDuelGazer,saveDuelGazer,duelGazerKey} from '../src/content/DuelGazer.js';
import {attachDuelGazer,setGazerVisibility} from '../src/ui/DuelGazer.js';
import {createTravellerParts,traveller} from '../src/ui/BeaconTraveller.js';
import {crowdBatches} from '../src/ui/StarCityCrowd.js';

test('Gazer preference only records its boolean and preserves the Duel',()=>{
  const data=new Map([['ygo_active_duel_v1','private-save']]);
  const win={localStorage:{getItem:key=>data.get(key),setItem:(k,v)=>data.set(k,v)}};
  assert.equal(readDuelGazer(win),false);
  assert.equal(saveDuelGazer(win,true),true);assert.equal(readDuelGazer(win),true);
  assert.equal(saveDuelGazer(win,'on'),false);assert.equal(data.get('ygo_active_duel_v1'),'private-save');
  data.set(duelGazerKey,'<script>');assert.equal(readDuelGazer(win),false);
  const denied={get localStorage(){throw Error('disabled');}};
  assert.equal(readDuelGazer(denied),false);assert.equal(saveDuelGazer(denied,true),false);
});

test('Gazer is centred on the left eye, finite at both qualities and released once',()=>{
  for(const eco of [true,false]){
    const head=new T.Group(),gazer=attachDuelGazer(head,{eco});
    assert.ok(gazer.root.position.distanceTo(new T.Vector3(.043,.081,.107))<.025);
    let geometries=0,materials=0;
    gazer.root.traverse(o=>{
      if(!o.isMesh)return;
      assert.ok(Array.from(o.geometry.attributes.position.array).every(Number.isFinite));
      if(o.geometry.index)assert.ok(Array.from(o.geometry.index.array).every(i=>i<o.geometry.attributes.position.count));
      o.geometry.addEventListener('dispose',()=>geometries++);o.material.addEventListener('dispose',()=>materials++);
    });
    gazer.set(false);assert.equal(gazer.root.visible,false);
    gazer.set(true);assert.equal(gazer.root.children.every(o=>o.visible),true);
    gazer.dispose();gazer.dispose();assert.equal(head.children.length,0);
    assert.equal(geometries,2);assert.equal(materials,2);
  }
});

test('runtime toggle attaches the Gazer to the player skeleton without changing the rig',()=>{
  const scene=new T.Scene(),parts=createTravellerParts({eco:true});
  const actor=traveller(true,0x3071d1,parts);scene.add(actor.root);actor.solo(0);
  const mesh=actor.body.children.find(o=>o.isSkinnedMesh),bones=mesh.skeleton.bones.slice();
  assert.equal(actor.root.getObjectByName('Duel Gazer'),undefined);
  setGazerVisibility(scene,true);
  const gaze=actor.root.getObjectByName('Duel Gazer');assert.ok(gaze);
  assert.equal(gaze.parent.name,'head');assert.equal(gaze.visible,true);
  assert.deepEqual(mesh.skeleton.bones,bones);
  setGazerVisibility(scene,false);assert.equal(gaze.visible,false);
  setGazerVisibility(scene,true);assert.equal(actor.root.getObjectByName('Duel Gazer'),gaze);
});

test('a Gazer equipped before city batching preserves its transparent lens and coloured frame',()=>{
  const scene=new T.Scene(),parts=createTravellerParts({eco:true});
  const actor=traveller(true,0x3071d1,parts);scene.add(actor.root);actor.solo(0);actor.setGazer(true);
  const gaze=actor.root.getObjectByName('Duel Gazer');
  const lens=gaze.getObjectByName('Duel Gazer · lentille AR');
  const frame=gaze.getObjectByName('Duel Gazer · monture');
  const material=lens.material;
  crowdBatches(scene,parts,[{actor}],null,true);
  assert.equal(lens.layers.mask,1);assert.equal(frame.layers.mask,1);
  assert.equal(lens.material,material);assert.equal(lens.material.transparent,true);
  assert.equal(frame.material.vertexColors,true);
});

test('live Gazer reads only the visible position stat and drops stale values immediately',async()=>{
  const {publicGazerReadout}=await import('../src/ui/PublicDuelVisuals.js');
  const {gazerSummary}=await import('../src/ui/DuelGazer.js');
  const blocked=()=>{throw new Error('Private state read');};
  const trap={get currentAtk(){return blocked();},get name(){return blocked();},get id(){return blocked();}};
  const attacker=Object.assign(Object.create({get name(){return blocked();},get currentDef(){return blocked();}}),
    {isSetFaceDown:false,position:'attack',nativePosition:1,currentAtk:1900});
  const defender={isSetFaceDown:false,position:'defense',nativePosition:4,currentDef:2100,get currentAtk(){return blocked();}};
  const game={get opponentHand(){return blocked();},playerMonsters:[attacker,null,Object.create(trap)],
    opponentMonsters:[Object.assign(Object.create(trap),{isSetFaceDown:true}),Object.assign(Object.create(trap),{isSetFaceDown:false,nativePosition:8})],
    extraMonsterZones:[null,{controllerId:'opponent',card:defender}]};
  const snapshot=publicGazerReadout(game);
  assert.deepEqual(snapshot,[{owner:'player',zoneIndex:0,zoneType:'main',stat:'ATK',value:1900},
    {owner:'opponent',zoneIndex:1,zoneType:'extra',stat:'DEF',value:2100}]);
  assert.equal(gazerSummary(snapshot),'Vous · M1 ATK 1900  /  Adv. · E2 DEF 2100');
  attacker.currentAtk=3400;defender.isSetFaceDown=true;
  assert.equal(gazerSummary(publicGazerReadout(game)),'Vous · M1 ATK 3400');
  attacker.isSetFaceDown=true;
  assert.deepEqual(publicGazerReadout(game),[]);
});
