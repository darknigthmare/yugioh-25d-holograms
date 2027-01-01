import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { wonCircuit } from '../scripts/audit-star-meetings.mjs';
import { encodeCircuit,distance } from '../src/content/StarCircuit.js';
import { districts } from '../src/content/StarTransit.js';
import { combatPreview,meetings,periods,streetMatch } from '../src/content/StarMeetings.js';
import { streetSegment } from '../src/content/StarWalkways.js';
import { cityRivals } from '../src/ui/StarCityRivals.js';
import { createCityRoutes } from '../src/ui/StarCityRoutes.js';
import { createTravellerParts,traveller,cityAccents } from '../src/ui/BeaconTraveller.js';
import { streetPose,streetBattle,warmFigures } from '../src/ui/StarStreetBattle.js';

const screens=[[320,740],[390,822],[568,320],[814,374],[840,820],[932,390],[1280,720],[2560,1080]];

function fits(p,w,h){
  const q=streetPose(p,w,h);
  const c=Math.round(Math.cos(q.angle)),s=Math.round(Math.sin(q.angle));
  assert.ok(streetSegment(p,q));
  for(const x of [-q.left+.001,q.right-.001]){
    for(const z of [-q.back-.43,q.depth+.06]){
      const corner={x:q.x+c*x+s*z,z:q.z-s*x+c*z};
      assert.ok(streetSegment(q,corner),JSON.stringify({p,q,corner}));
    }
  }
  return q;
}

test('the 48 appointments retain their bearing, their invitation and a clear aisle for both actors and the camera',()=>{
  const state=wonCircuit(),prior=encodeCircuit(state);
  for(const period of periods)for(const p of meetings(state,period)){
    const before={...p};
    for(const [w,h] of screens){
      const q=fits(p,w,h);
      assert.ok(Math.cos(q.angle-p.angle)>.999);
      assert.ok(distance(p,q)<1.8);
    }
    assert.deepEqual(p,before);
  }
  assert.equal(encodeCircuit(state),prior);
});

test('a street challenge during a crossing fits on one slab without relocating a walking rival',()=>{
  for(const start of periods)for(const finish of periods)if(start!==finish){
    const state=wonCircuit(),prior=encodeCircuit(state),walk=cityRivals(state);
    walk.plan(start);
    walk.plan(finish);
    for(let n=0;walk.moving&&n<115;n++){
      for(const p of walk.step(.73,'walk'))if(p.goal){
        const {x,z,goal}=p;
        for(const [w,h] of [[320,740],[844,390]])fits({...p,angle:(n+p.index)*.7},w,h);
        assert.equal(p.x,x);assert.equal(p.z,z);assert.equal(p.goal,goal);
      }
    }
    assert.ok(!walk.moving);
    assert.equal(encodeCircuit(state),prior);
  }
});

test('both faces, wrist trays and moving targets stay separated from selection through the two possible outcomes',async()=>{
  await warmFigures();
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone(),camera=new T.PerspectiveCamera();
  const parts=createTravellerParts({eco:true});
  const hero=traveller(true,0x33518c,parts,0);
  const battle=streetBattle(scene,true,false,()=>{});
  scene.add(hero.root);
  const state=wonCircuit();
  for(const p of meetings(state,'rain')){
    const i=p.index,match=streetMatch(i);
    const rival=traveller(false,cityAccents[i],parts,i%4,i);
    scene.add(rival.root);
    for(const target of [0,1]){
      const duel={...match,defender:match.defenders[target],result:combatPreview(match,target).result};
      const ready={...p,aimAt:target},fight={...p,duel};
      for(const [w,h] of screens){
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
        for(const t of [0,.83,1.12,1.76,1.93,2.4]){
          const focus=t?fight:ready;
          battle.draw(focus,eye,aim,camera,w,h,t||.53,hero,rival);
          camera.position.copy(eye);
          camera.lookAt(aim);
          camera.updateMatrixWorld();
          scene.updateMatrixWorld(true);
          const root=scene.getObjectByName('Combat de rue');
          const msg=[i,target,w,h,t].join('/');
          for(const actor of [hero,rival]){
            assert.ok(streetSegment(root.position,actor.root.position),msg);
            const head=actor.root.getObjectByName('head');
            const face=head.localToWorld(new T.Vector3(0,.15,.07)).project(camera);
            assert.ok(Math.abs(face.x)<.84&&Math.abs(face.y)<.94&&Math.abs(face.z)<1,msg);
          }
          assert.ok(streetSegment(root.position,eye),msg);
          const bays=actor=>actor.bays.map(b=>root.worldToLocal(b.getWorldPosition(new T.Vector3())).x);
          assert.ok(Math.min(...bays(rival))-Math.max(...bays(hero))>.1,msg);
          const copies=root.children.filter(g=>g.name.startsWith('Rue · '));
          assert.equal(copies.length,3);
          for(const [j,g] of copies.entries()){
            const centre=g.localToWorld(new T.Vector3(0,.46,0)).project(camera);
            assert.ok(Math.abs(centre.x)<.81&&Math.abs(centre.y)<.9,msg);
            if(!t)assert.ok(Math.abs(centre.x-(j-1)*.638)<.085,msg);
            for(const other of copies.slice(0,j)){
              const min=.29*(g.scale.x+other.scale.x);
              assert.ok(g.position.distanceTo(other.position)>min,msg);
            }
          }
        }
      }
    }
    scene.remove(rival.root);
  }
  battle.close();
  assert.ok(!camera.view?.enabled);
});

test('floating souvenirs step aside for street challenges and return on the walk',()=>{
  const state=wonCircuit(),scene=new T.Scene(),camera=new T.PerspectiveCamera(),eye=new T.Vector3();
  const routes=createCityRoutes({scene,state,train:new T.Group(),eco:true,reduced:true,add(){}});
  const hero={root:new T.Group()},aim=eye.clone();
  for(const d of districts)for(const site of d.sites){
    state.spot={x:site.x,z:site.z+1};
    eye.set(site.x,2.3,site.z+4.4);
    const marker=scene.getObjectByName('souvenir-'+site.id);
    for(const view of ['walk','spar-choice','sparring','walk']){
      routes.draw({camera,eye,aim,hero,t:1,elapsed:1,view});
      assert.equal(marker.visible,view==='walk');
    }
  }
});
