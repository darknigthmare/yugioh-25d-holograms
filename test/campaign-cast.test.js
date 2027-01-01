import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as T from 'three';
import { createCampaignCast } from '../src/ui/CampaignCast.js';
import { illustratedModel, SUPPORTED_HOLOGRAM_MODEL_IDS, resolveHologramMonsterProfile } from '../src/ui/CombatVisualProfiles.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';
import { castCourtDimensions } from '../src/ui/CampaignCourt.js';
import { resolveRealDuelCameraPose,REAL_DUEL_CAMERA_PRESET_IDS } from '../src/ui/RealDuelCameraPresets.js';
import {characterDuelRig} from '../src/ui/CharacterDuelRig.js';

const entries = new Map(), signals = new Map();
const publicZone=(id,owner='player',position='attack')=>({
  publicCardId:id,owner,position,zoneType:'main',zoneIndex:0,object:new T.Group()
});

test('a rescue encounter uses the existing Pegasus silhouette at human scale above the actual ground',()=>{
  assert.throws(()=>characterDuelRig('__proto__'),RangeError);
  const scene=new T.Scene(),layout=castCourtDimensions('soul',3);
  const cast=createCampaignCast(scene,3,false,true,{kind:'soul',characterId:'pegasus'});
  const host=scene.getObjectByName('Host'),body=host.children.find(o=>o.userData.avatarId==='pegasus');
  assert.ok(body);host.updateWorldMatrix(true,true);host.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(body),height=(box.max.y-box.min.y)*layout.scale;
  assert.ok(Math.abs(height-1.9)<1e-5);
  assert.ok(Math.abs(box.min.y*layout.scale+layout.height-layout.ground)<1e-5);
  cast.close();assert.equal(scene.children.length,0);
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

test('duelists retain street dimensions, stand on the ground behind both ends, and clear all card rows',()=>{
  for(const [kind,role,coast] of [['centre',0,false],['centre',3,false],['centre',7,false],
    ['airship',7,false],['tower',7,false],['coast',2,true],['shadow',7,false]]){
    const scene=new T.Scene(),layout=castCourtDimensions(kind,role);
    const cast=createCampaignCast(scene,role,coast,true,{kind});
    scene.updateMatrixWorld(true);
    for(const [i,name] of ['Challenger','Host'].entries()){
      const member=scene.getObjectByName(name),actor=member.children[0];
      assert.equal(member.position.x,0);
      assert.equal(member.position.z,(i?-1:1)*(layout.end??14.8));
      assert.ok(Math.abs(actor.scale.x*layout.scale-1)<1e-10);
      const bounds=new T.Box3().setFromObject(member),height=(bounds.max.y-bounds.min.y)*layout.scale;
      assert.ok(height>1.75&&height<2.1,kind+' '+name+' '+height);
      assert.ok(Math.abs(bounds.min.y*layout.scale+layout.height-layout.ground)<.006);
      assert.ok(i?bounds.max.z< -9.2:bounds.min.z>9.2,'No sleeve, foot or disk enters the card rows.');
      assert.equal(scene.getObjectByName('Plateforme de Duel'),undefined);
    }
    cast.close();assert.equal(scene.children.length,0);
  }
});

test('only an actor between the camera and a card row is hidden, preserving the end positions',()=>{
  for(const [w,h] of [[390,820],[742,390],[1366,824]]){
    const scene=new T.Scene(),cast=createCampaignCast(scene,0,false,true);
    const self=scene.getObjectByName('Challenger'),other=scene.getObjectByName('Host');
    for(const id of REAL_DUEL_CAMERA_PRESET_IDS){
      const p=resolveRealDuelCameraPose(id,w,h),camera=new T.PerspectiveCamera(p.fov,w/h,.1,120);
      camera.position.fromArray(p.position);camera.lookAt(new T.Vector3().fromArray(p.target));
      cast.draw(camera,h,{playerLP:8000,opponentLP:8000},0,new Map(),new Map());
      assert.equal(self.position.z,14.8);assert.equal(other.position.z,-14.8);
      assert.equal(other.userData.occludesCards,false);
      if(id==='console'||id==='player'&&w>600)assert.equal(self.visible,false);
      if(self.userData.occludesCards)assert.equal(self.visible,false);
      if(id==='overview')assert.equal(self.userData.occludesCards,false);
    }
    cast.close();assert.equal(scene.children.length,0);
  }
});
