import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { streetMatch,combatPreview } from '../src/content/StarMeetings.js';
import { createBattle,streetBattle,streetLens,warmFigures } from '../src/ui/StarStreetBattle.js';
import { campaignRing,ringLens } from '../src/ui/CampaignRing.js';
import { battlePulse,techniques } from '../src/ui/StarSparring.js';
import { resolveHologramMonsterProfile,SUPPORTED_HOLOGRAM_MODEL_IDS } from '../src/ui/CombatVisualProfiles.js';

const finite=v=>assert.ok(v.toArray().every(Number.isFinite));
const noop=()=>{};
const actor=()=>({root:new T.Group(),update(){},duelPose(lift,values){this.pose=values;}});
const dimensions=[[320,740],[390,820],[568,320],[742,390],[1440,900],[2560,1080]];

function visibleModels(root){
  const models=[];
  root.traverse(node=>{if(node.userData.poseRig)models.push(node);});
  return models;
}

function triangles(model){
  return model.children.reduce((sum,{geometry:g})=>sum+(g.index||g.attributes.position).count/3,0);
}

test('all twelve street puzzles use dedicated figures for the seventeen real cards, including duplicate copies',async()=>{
  const scene=new T.Scene(),cards=new Set();
  for(let i=0;i<12;i++){
    const match=streetMatch(i);
    const battle=createBattle(scene,match,false,false,noop);
    await battle.ready;
    assert.equal(battle.figures.length,3);
    for(const [j,figure] of battle.figures.entries()){
      const card=j?match.defenders[j-1]:match.attacker;
      cards.add(Number(card.id));
      figure.update({t:.75,x:.3*j,z:.1,size:1.55,active:1,hit:0,action:.6,lost:0,turn:.3,lift:1});
      const [model]=visibleModels(figure.root);
      assert.ok(model,card.name);
      assert.ok(model.userData.triangleCount>100,card.name);
      const box=new T.Box3().setFromObject(figure.root);
      finite(box.min);finite(box.max);
    }
    const first=battle.figures[1].root,second=battle.figures[2].root;
    assert.notEqual(first,second);
    assert.ok(first.position.x<second.position.x);
    battle.close();
    battle.close();
    assert.equal(scene.children.length,0);
  }
  assert.equal(cards.size,17);
});

test('street, island and tower use drawing-buffer pixels to restore the full model after zoom',async()=>{
  await warmFigures();
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,390/820,.01,200);
  const player=actor(),rival=actor(),eye=new T.Vector3(),aim=eye.clone();
  const match=streetMatch(5);
  const take={attacker:match.attacker,defender:match.defenders[0],replay:true,
    slots:[2,3],life:[8000,8000],removed:[false,false]};
  for(const mode of ['street','island','tower']){
    const street=mode==='street';
    const at={index:5,x:-21.14,z:38.88,angle:2.41};
    const stage=street?streetBattle(scene,false,false,noop):campaignRing(scene,false,mode==='island',noop);
    if(street)stage.draw(at,eye,aim,camera,390,820,.86,player,rival);
    else {
      if(mode==='tower')Object.assign(at,{index:-1,altitude:86.15,deckAngle:-1.64});
      stage.draw(at,take,.86,eye,aim,camera,player,rival);
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    if(mode==='tower')camera.setViewOffset(390,820,0,119,390,820);
    const models=visibleModels(scene);
    assert.equal(models.length,street?3:2,mode);
    const full=models.map(triangles);
    stage.detail(camera,572);
    const low=models.map(triangles);
    assert.ok(low.every((n,i)=>n>0&&n<full[i]),mode);
    stage.detail(camera,2600);
    assert.deepEqual(models.map(triangles),full,mode);
    stage.detail(camera,572);
    assert.deepEqual(models.map(triangles),low,mode);
    stage.close();
    assert.ok(models.every(model=>model.userData.poseRig.disposed));
    assert.deepEqual(models.map(triangles),full,mode);
    assert.equal(scene.children.length,0);
    camera.clearViewOffset();
  }
});

test('the three moving emitters, attack rig and shadow materials survive detail changes in mid-shot',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.01,200);
  const battle=createBattle(scene,{attacker:{id:'23995346'},defenders:[]},true,false,noop);
  try{
    await battle.ready;
    const {figures:[figure],traces}=battle;
    figure.update({t:.74,x:-.78,z:.13,size:1.55,active:1,hit:0,action:.38,lost:0,turn:.89,lift:1});
    const [model]=visibleModels(scene);
    const full=triangles(model);
    const {pose,life}=model.userData.poseRig;
    const rotation=pose.value.clone(),motion=life.value.clone();
    const saved=model.children.map(({geometry:g,customDepthMaterial,customDistanceMaterial})=>
      [g.attributes.position,g.attributes.hologramJoint,customDepthMaterial,customDistanceMaterial]);
    const mouths=figure.emitters().map(point=>point.clone());
    assert.equal(mouths.length,3);
    assert.ok(rotation.lengthSq()>0);
    camera.position.set(-2.8,1.1,3.8);
    camera.lookAt(0,1,0);
    const retired=new Set();
    for(const height of [360,1600,370]){
      battle.detail(camera,height);
      assert.equal(triangles(model)<full,height<400);
      for(const [i,mesh] of model.children.entries()){
        const {geometry:g,customDepthMaterial,customDistanceMaterial}=mesh;
        const [p,j,shadow,distance]=saved[i];
        assert.equal(g.attributes.position,p);
        assert.equal(g.attributes.hologramJoint,j);
        assert.equal(customDepthMaterial,shadow);
        assert.equal(customDistanceMaterial,distance);
        if(height===360&&g.index)g.addEventListener('dispose',()=>retired.add(g));
      }
      assert.ok(pose.value.equals(rotation)&&life.value.equals(motion));
      assert.equal(retired.size,0);
      assert.deepEqual(figure.emitters(),mouths);
      traces.update(.74,-.78,1.44,1.55,120,{},figure.emitters(),true);
      const jets=traces.root.children.filter(o=>o.isMesh&&o.visible);
      assert.equal(jets.length,3);
      for(const [i,jet] of jets.entries()){
        const x=-jet.material.uniforms.width.value*1.55*.5;
        const tip=new T.Vector3(x,0,0).applyQuaternion(jet.quaternion).add(jet.position);
        assert.ok(tip.distanceTo(mouths[i])<1e-6);
      }
    }
    battle.close();
    assert.ok(retired.size>0);
    assert.equal(triangles(model),full);
  }finally{battle.close();}
});

test('each of the 24 drill outcomes matches LP and lamps on the two wrists after resolution',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const player=actor(),rival=actor(),eye=new T.Vector3(),aim=eye.clone();
  for(const reduced of [true,false]){
    const stage=streetBattle(scene,false,reduced,noop);
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){
      const match=streetMatch(i);
      const {result}=combatPreview(match,j);
      const at={index:i,x:12.45,z:-4.8,angle:Math.PI*.78,aimAt:j};
      const [w,h]=dimensions[(i+j)%dimensions.length];
      stage.draw(at,eye,aim,camera,w,h,.03,player,rival);
      assert.equal(rival.pose.active,j===0?3:1);
      const duel={...match,defender:match.defenders[j],result};
      const cue=stage.draw({...at,duel},eye,aim,camera,w,h,1.09,player,rival);
      assert.equal(cue.flash,reduced?0:1);
      finite(cue.point);
      stage.draw({...at,duel},eye,aim,camera,w,h,2.4,player,rival);
      assert.equal(player.pose.lp,8000-result.attackerDamage);
      assert.equal(rival.pose.lp,8000-result.defenderDamage);
      assert.deepEqual(player.pose.occupied,result.attackerDestroyed?[]:[2]);
      assert.deepEqual(rival.pose.occupied,result.defenderDestroyed?[j?3:1]:[3,1]);
      finite(eye);finite(aim);
    }
    stage.close();
    assert.ok(!camera.view?.enabled);
    assert.equal(scene.children.length,0);
  }
});

test('all thirteen pulse styles have separate shader selections, counter paths and a silent reduced mode',()=>{
  const ids=new Map();
  for(const id of SUPPORTED_HOLOGRAM_MODEL_IDS){
    const type=resolveHologramMonsterProfile({id}).attack;
    if(!ids.has(type))ids.set(type,id);
  }
  assert.equal(techniques.length,13);
  for(const [index,attack] of techniques.entries()){
    const card={id:ids.get(attack)};
    assert.ok(card.id);
    const pulse=battlePulse(card,true,false);
    const [beam,sparks]=pulse.root.children;
    const uniforms=beam.material.uniforms;
    assert.equal(uniforms.technique.value,index);
    for(const t of [0,.48,.72,1.08,1.4,2.48]){
      pulse.update(t,-1,1,1.27,318,{attackerDamage:200});
      assert.equal(uniforms.reverse.value,+(t>1.08));
      assert.ok(uniforms.width.value>0);
      assert.ok(Number.isFinite(uniforms.travel.value));
      finite(beam.scale);finite(sparks.scale);finite(pulse.root.position);
    }
    assert.ok(!beam.visible&&!sparks.visible);
    assert.equal(battlePulse(card,false,true).root.children.length,0);
  }
});

test('switching scenes during the model import prevents late draws and requests no hidden images',async()=>{
  let renders=0;
  const scene=new T.Scene(),match=streetMatch(9);
  const closed={back:true,get src(){assert.fail('hidden texture');}};
  const battle=createBattle(scene,{attacker:match.attacker,defenders:[closed]},true,true,()=>renders++);
  battle.close();
  await battle.ready;
  assert.equal(renders,0);
  assert.equal(scene.children.length,0);
});

test('the street and ring cameras have finite, reversible bounds on landscape and portrait',()=>{
  for(const [w,h] of dimensions){
    const lens=streetLens(w,h);
    assert.ok(Math.abs(lens.width/lens.span-w/h)<.00001);
    assert.ok(lens.width<=7.441);
    for(const zoom of [0,.33,.77,1]){
      const {range,width,actor,size,fov}=ringLens(w/h,zoom);
      assert.ok(actor>size*.74);
      assert.ok(actor<width/2);
      assert.ok(Math.abs(2*Math.tan(fov*Math.PI/360)*range*w/h-width)<.00001);
    }
  }
});

test('large projections expand their arena framing without enlarging the duelists',()=>{
  for(const [w,h] of dimensions)for(const zoom of [0,.5,1]){
    const regular=ringLens(w/h,zoom),large=ringLens(w/h,zoom,true);
    for(const key of ['range','actor','rear','size','width','vertical'])assert.ok(Math.abs(large[key]-regular[key]*3.2)<1e-8);
    assert.equal(large.fov,regular.fov);
    assert.ok(large.size>regular.size*3);
  }
});
