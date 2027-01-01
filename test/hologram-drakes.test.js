import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene,Vector3,Box3 } from 'three';
import { createBattle } from '../src/ui/StarStreetBattle.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { HOLOGRAM_JOINTS as J,resolveHologramPartJoint as joint } from '../src/ui/HologramPoseAnimation.js';
import { getHologramTriangleBudget } from './fixtures/hologram-triangle-budgets-2026-10-11.js';

const drakes=['89631139','74677422','23995346'];
const assertPart=(p,s)=>assert.ok(p.includes(s),'missing '+s);
const gap=(a,b)=>a.distanceTo(b);
test('layered dragon models have a segmented tail, two complete fans and separately driven wrists',()=>{
  for(const id of drakes){
    const triple=id===drakes[2];
    for(const defense of [false,true]){
      const root=createHologramMonsterModel({id},{defense});
      try{
        const {partNames,triangleCount,emitters}=root.userData;
        assert.ok(triangleCount<=getHologramTriangleBudget(id,{defense}));
        assert.ok(root.children.length<=5);
        assert.equal(emitters.length,triple?3:1);
        assert.equal(partNames.filter(name=>name.startsWith('dragon-tail-band-')).length,triple?11:9);
        for(const [s,wing,claw] of [[-1,J.LEFT_WING,J.FAR_CLAW],[1,J.RIGHT_WING,J.NEAR_CLAW]]){
          const names=partNames.filter(p=>p.startsWith('wing-'+s+'-'));
          assert.ok(names.every(n=>joint(n)===wing));
          assert.equal(names.filter(n=>n.includes('-membrane-')).length,4);
          const hand=triple?'ultimate-forearm-'+s:'dragon-arm-'+s;
          assertPart(partNames,hand);
          assert.equal(joint(hand),claw);
          for(let k=0;k<3;k++){
            const digit=(triple?'ultimate-front-claw-':'foreclaw-')+s+'-'+k;
            assertPart(partNames,digit);
            assert.equal(joint(digit),claw);
            assertPart(partNames,'talon-'+s+'-'+k+'-hook');
          }
        }
        const groups=new Map();
        for(const mesh of root.children){
          const {position,hologramJoint}=mesh.geometry.attributes;
          const p=new Vector3();
          for(let i=0;i<position.count;i++){
            const value=hologramJoint.getX(i);
            if(!groups.has(value))groups.set(value,new Box3());
            groups.get(value).expandByPoint(p.fromBufferAttribute(position,i));
          }
        }
        for(const j of [J.NEAR_CLAW,J.FAR_CLAW,J.JAW,J.LEFT_WING,J.RIGHT_WING,J.TAIL]){
          const part=groups.get(j);
          assert.ok(part&&part.intersectsBox(groups.get(J.BODY)));
          assert.ok(part.getSize(new Vector3()).length()>.5);
        }
      }finally{
        for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose();}
      }
    }
  }
});

test('each animated jaw feeds a separate jet calibrated to meet the same direct or monster target',async()=>{
  for(const id of drakes){
    const scene=new Scene(),match={attacker:{id},defenders:[]};
    const battle=createBattle(scene,match,false,false,()=>{});
    try{
      await battle.ready;
      const {figures:[figure],traces}=battle;
      const expected=id===drakes[2]?3:1;
      const rest=[];
      for(let k=0;k<=20;k++){
        const size=1.38,x=-.95,angle=.91,t=.48+k*.026;
        const direct=k%2===0;
        figure.update({t,x,z:0,size,active:1,hit:0,action:k/20,lost:0,turn:angle,lift:1});
        const emitters=figure.emitters();
        assert.equal(emitters.length,expected);
        const first=emitters[0];
        if(!k)rest.push(...emitters.map(v=>v.clone()));
        if(k===6)assert.ok(gap(first,rest[0])>.01);
        if(k===20){
          // Poses reset independently from the figure's small idle float.
          const dy=.017*size*(Math.sin(t*2.7)-Math.sin(.48*2.7));
          assert.ok(gap(first,rest[0].clone().add(new Vector3(0,dy,0)))<1e-6);
        }
        traces.update(t,x,1.4,size,120,{},emitters,direct);
        const target=new Vector3(1.4-(direct?.04:.11)*size,direct?1.06:.054+size*.565,direct?.14:.314*size);
        const sheets=traces.root.children.filter(o=>o.isMesh&&o.visible);
        assert.equal(sheets.length,expected);
        for(const [i,sheet] of sheets.entries()){
          const distance=sheet.material.uniforms.width.value*size*.5;
          const step=d=>new Vector3(d,0,0).applyQuaternion(sheet.quaternion).add(sheet.position);
          assert.ok(gap(emitters[i],step(-distance))<1e-6);
          assert.ok(gap(target,step(distance))<1e-6);
          if(i)assert.ok(gap(emitters[i],first)>.2);
        }
      }
    }finally{
      battle.close();
      assert.equal(scene.children.length,0);
    }
  }
});
