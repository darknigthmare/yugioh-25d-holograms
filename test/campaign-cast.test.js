import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as T from 'three';
import { createCampaignCast } from '../src/ui/CampaignCast.js';
import { illustratedModel, SUPPORTED_HOLOGRAM_MODEL_IDS, resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';

const entries = new Map(), signals = new Map();
const publicZone=(id,owner='player',position='attack')=>({
  publicCardId:id,owner,position,zoneType:'main',zoneIndex:0,object:new T.Group()
});

test('the 3D campaign table accepts only a numbered profile with a file in the supplied catalogue',()=>{
  const models=SUPPORTED_HOLOGRAM_MODEL_IDS.filter(illustratedModel);
  assert.equal(new Set(models).size,196);
  assert.equal(models.filter(id=>Object.hasOwn(TOKEN_MONSTER_MODEL_PROFILES,id)).length,143);
  assert.equal(models.filter(id=>!Object.hasOwn(TOKEN_MONSTER_MODEL_PROFILES,id)).length,53);
  for(const id of models){
    const ref=resolveHologramMonsterProfile({id}).referenceArt;
    assert.ok(existsSync('public'+ref),ref);
  }
  for(const bad of [false,null,undefined,NaN,'','constructor','__proto__',[],{},' 89631139','89631139.00','-89631139','123456789012']){
    assert.equal(illustratedModel(bad),false);
  }
  assert.equal(illustratedModel('089631139'),true);
});

test('196 referenced subjects, in both positions, fit on their own anchor and share a bounded draw budget',()=>{
  const scene=new T.Scene(),cast=createCampaignCast(scene,0,false,true);
  const supported=SUPPORTED_HOLOGRAM_MODEL_IDS.filter(illustratedModel);
  const camera=new T.PerspectiveCamera(54,1,.1,120);
  camera.position.set(0,15,20); camera.lookAt(0,0,0);
  const zone=publicZone('0');
  zone.object.position.set(1,1.2,-4);
  const field=new Map([['A',zone]]);
  let checked=0;
  try{
    for(const id of supported){
      zone.publicCardId=id;
      for(const position of ['attack','defense']){
        zone.position=position;
        zone.owner=position==='defense'?'opponent':'player';
        assert.deepEqual(cast.sync(field),['A'],id);
        const model=cast.model('A');
        assert.equal(model.userData.referenceArt,resolveHologramMonsterProfile({id}).referenceArt,id);
        assert.equal(model.children.length<=5,true,id);
        assert.ok(model.parent.position.equals(zone.object.position),id);
        cast.draw(camera,640,{playerLP:2000,opponentLP:8000},4,signals,field);
        model.updateWorldMatrix(true,true);
        const box=new T.Box3().setFromObject(model);
        const size=box.getSize(new T.Vector3());
        for(const dim of size.toArray())assert.ok(Number.isFinite(dim)&&dim>0&&dim<4.2,id);
        assert.ok(box.min.y>1.3&&box.max.y<4.5,id);
        checked++;
      }
    }
    assert.equal(checked,392);
  }finally{cast.close();}
  assert.deepEqual(scene.children,[]);
});

test('moving an anchor, concealing a card and replacing a card in place clear outdated meshes',()=>{
  const scene=new T.Scene();
  const cast=createCampaignCast(scene,5,true);
  const field=new Map([['A',publicZone(89631139)],['B',publicZone(89631139,'opponent')]]);
  assert.deepEqual(cast.sync(field),['A','B']);
  const initial=cast.model('A');
  assert.notEqual(initial,cast.model('B'));
  const anchor=field.get('A').object;
  anchor.position.set(3.2,.9,4);
  cast.sync(field);
  assert.equal(initial,cast.model('A'));
  assert.ok(initial.parent.position.equals(anchor.position));
  field.get('A').publicCardId=74677422;
  let released=0;
  initial.children[0].geometry.addEventListener('dispose',()=>released++);
  cast.sync(field);
  assert.equal(released,1);
  assert.notEqual(initial,cast.model('A'));
  field.get('A').publicCardId=null;
  field.get('B').publicCardId=SUPPORTED_HOLOGRAM_MODEL_IDS.find(id=>!illustratedModel(id));
  assert.deepEqual(cast.sync(field),[]);
  assert.equal(cast.model('B'),undefined);
  cast.close();cast.close();
  assert.equal(released,1);
  assert.deepEqual(scene.children,[]);
  assert.deepEqual(cast.sync(field),[]);
});

test('city and coast opponents have articulated bodies in the same scene as the board',()=>{
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(50,1.77,.1,120);
  camera.position.set(0,15,25);camera.lookAt(0,0,0);
  for(let role=0;role<12;role++)for(const coast of [true,false]){
    const cast=createCampaignCast(scene,role,coast,true);
    for(const name of ['Challenger','Host']){
      let bones=0;
      const member=scene.getObjectByName(name);
      member.traverse(o=>{if(o.isSkinnedMesh)bones=Math.max(bones,o.skeleton.bones.length);});
      assert.ok(bones>=60);
    }
    for(const kind of ['attack','damage','summon','defeat','victory']){
      const gestures=new Map(['player','opponent'].map(side=>[side,{getGestureState:()=>({kind,active:true,progress:.4,strength:.8})}]));
      cast.draw(camera,720,{playerLP:4800,opponentLP:7800},0,gestures,entries);
      scene.updateMatrixWorld(true);
      scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
    cast.close();
    assert.equal(scene.children.length,0);
  }
  assert.throws(()=>createCampaignCast(scene,-1),RangeError);
});
