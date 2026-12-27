import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { allLoadouts, freshCircuit, valleyVenues, venues } from '../src/content/StarCircuit.js';
import { valleys } from '../src/content/StarValley.js';
import { createCeremony } from '../src/ui/StarCityCeremony.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

function setup(eco=false){
  const scene=new T.Scene(),eye=new T.Vector3(),aim=eye.clone(),state=freshCircuit();
  const g={box:new T.BoxGeometry(),star:new T.SphereGeometry(1,8,6),orb:new T.SphereGeometry(1,eco?8:12,eco?6:8)};
  const ceremony=createCeremony(g,state,scene);
  const relief=ceremony.glove.children.find(o=>o.geometry?.attributes.finish);
  const lights=ceremony.glove.children.find(o=>o.material?.uniforms?.levels);
  const draw=(view='glove',venue=null,t=4,reduced=false,aspect=1.5)=>
    ceremony.update(view,venue,t,t,reduced,eye,aim,aspect);
  return {...ceremony,state,scene,draw,eye,aim,relief,lights};
}

test('the wrist keeps the miniature while the ceremony uses a single relief in each of the seven finishes',()=>{
  for(const eco of [true,false]){
    const {draw,state,wearable,glove,relief,cup,scene,stones,slots}=setup(eco);
    const before=sceneBytes(scene),colors=new Set();
    assert.ok(before<(eco?300000:450000));
    for(const obj of [relief,cup]){
      const g=obj.geometry;
      assert.ok(g.index.count/3<(eco?3000:4300));
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      const n=new T.Vector3();
      for(let i=0;i<g.attributes.normal.count;i++)assert.ok(n.fromBufferAttribute(g.attributes.normal,i).length()>.96);
    }
    assert.ok(wearable.children.every(o=>!o.material.isShaderMaterial));
    assert.equal(new Set(stones.map(o=>o.geometry)).size,1);
    assert.equal(new Set(slots.map(o=>o.slot.geometry)).size,1);
    for(const [finish] of [['classic'],...allLoadouts]){
      state.finish=finish;
      draw();
      const mounted=glove.children.filter(o=>o.visible);
      assert.ok(mounted.includes(relief)&&mounted.length<=18);
      const color=relief.material.uniforms.leather.value.clone().convertSRGBToLinear().getHex();
      assert.equal(color,wearable.children[0].material.color.getHex());
      colors.add(color);
    }
    assert.equal(colors.size,7);
    assert.equal(sceneBytes(scene),before);
  }
});

test('each Valley highlights only the gem earned at the time of the recording',()=>{
  const {draw,state,lights,stones,wearable,glove}=setup();
  draw();
  assert.equal(lights.visible,false);
  const levels=lights.material.uniforms.levels.value;
  const copy=m=>wearable.children[glove.children.indexOf(m)];
  for(const [i,venue] of valleyVenues.entries()){
    const spot=stones[i];
    assert.equal(spot.material.color.getHex(),valleys[i].hue);
    assert.notEqual(spot.geometry,copy(spot).geometry);
    assert.deepEqual(spot.position,copy(spot).position);
    state.history.push({id:'city-'+venue.index+'-'+state.deck,winner:'player'});
    draw();
    assert.ok(lights.visible&&levels[i]>0);
    const badges=valleys.map((v,j)=>j===i);
    draw('film',{...venue,memory:{badges,stars:2,finish:'classic'}});
    assert.deepEqual(Array.from(levels,x=>x>0),badges);
    assert.ok(levels[i]>1);
    const other=valleyVenues[(i+1)%valleys.length];
    draw('film',{...other,memory:{badges}});
    assert.deepEqual(Array.from(levels,x=>x>0),badges);
    assert.ok(levels[i]<1);
    draw('walk');
    assert.deepEqual(stones.map(o=>copy(o).visible),valleys.map((v,j)=>j<=i));
  }
  state.history=state.history.map(row=>({...row,winner:'opponent'}));
  draw();
  assert.ok(!lights.visible&&stones.every(o=>!o.visible&&!copy(o).visible));
});

test('reduced motion freezes highlights, rotations and trophy elevation even with a running clock',()=>{
  const {draw,cup,glove,lights,scene}=setup();
  for(const venue of [venues[7],valleyVenues[1]]){
    const pose=t=>{
      draw('film',venue,t,true);
      assert.ok(scene.children.filter(o=>o.isInstancedMesh).every(o=>!o.visible));
      assert.equal(lights.material.uniforms.time.value,0);
      assert.equal(cup.material.uniforms.time.value,0);
      return [cup.position.y,cup.rotation.y,glove.rotation.y];
    };
    assert.deepEqual(pose(.2),pose(76));
  }
});

test('all gem settings, glints and handles fit the portrait and ultrawide film frames',()=>{
  const {draw,state,glove,cup,eye,aim}=setup();
  state.history=valleyVenues.map(v=>({id:'city-'+v.index+'-'+state.deck,winner:'player'}));
  state.stars=10;
  state.lastGain=2;
  const p=new T.Vector3();
  for(const aspect of [320/844,.84,1,1.17,16/9,2.24,21/9]){
    const camera=new T.PerspectiveCamera(aspect<.84?64:51,aspect,.08,355);
    for(const v of [venues[0],venues[7],valleyVenues[5]])for(const t of [2.11,2.94,5.25,7]){
      draw('film',v,t,false,aspect);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const subject=cup.visible?cup:glove;
      subject.updateMatrixWorld();
      subject.traverseVisible(o=>{
        const position=o.geometry?.attributes.position;
        if(!position)return;
        for(let i=0;i<position.count;i++){
          p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).project(camera);
          assert.ok(Math.abs(p.x)<.99&&Math.abs(p.y)<.88&&Math.abs(p.z)<1);
        }
      });
    }
  }
});
test('street signatures light one gem each and keep the original ceremony recording intact',()=>{
  for(const eco of [true,false]){
    const {draw,state,glove}=setup(eco);
    const wreath=glove.getObjectByName('Couronne du circuit');
    draw();
    assert.ok(wreath.isInstancedMesh&&!wreath.visible);
    state.sparring=[];
    for(let i=0;i<12;i++){
      state.sparring.push(i);
      draw('glove',null,2.1,true);
      assert.equal(wreath.visible,true);
      assert.equal(wreath.count,i+1);
      assert.equal(wreath.material.color.getHex(),i===11?0x87ffef:0xff97cc);
      draw('film',{...venues[0],memory:{badges:[],stars:2,finish:'classic'}});
      assert.equal(wreath.visible,false);
      draw('walk');
      assert.equal(wreath.visible,false);
    }
    assert.equal(state.finish,'classic');
  }
});
test('the wrist view frames the full glove at every aspect, then gives the stage back to the award camera',()=>{
  const p=new T.Vector3(),world=new T.Matrix4();
  for(const eco of [true,false]){
    const {draw,state,glove,raise,scene}=setup(eco);
    state.history=valleyVenues.map(v=>({id:'city-'+v.index+'-'+state.deck,winner:'player'}));
    state.stars=10;
    state.sparring=Array.from({length:12},(_,i)=>i);
    assert.ok(!glove.getObjectByName('Uniforme du tournoi'));
    for(const aspect of [320/960,320/844,320/725,390/820,.48,.84,.87,1,1.17,16/9,2.24,21/9]){
      const camera=new T.PerspectiveCamera(aspect<.85?75:69,aspect,.08,355);
      camera.position.set(-80,1.69,57);
      camera.lookAt(12,75,-2);
      camera.updateMatrixWorld();
      let previous;
      for(const [elapsed,reduced] of [[.54,false],[.94,false],[2.82,false],[0,true],[2.98,true]]){
        draw('glove',{worn:true},elapsed,reduced,aspect);
        raise(camera,elapsed,reduced);
        glove.updateMatrixWorld();
        assert.equal(glove.getObjectByName('Uniforme du tournoi').visible,true);
        if(reduced&&previous)assert.deepEqual(glove.matrixWorld,previous);
        if(reduced)previous=glove.matrixWorld.clone();
        glove.traverseVisible(o=>{
          const position=o.geometry?.attributes.position;
          if(!position||o.name==='Uniforme du tournoi')return;
          for(let index=0;index<(o.isInstancedMesh?o.count:1);index++){
            if(o.isInstancedMesh){o.getMatrixAt(index,world);world.premultiply(o.matrixWorld);}
            else world.copy(o.matrixWorld);
            for(let i=0;i<position.count;i++){
              p.fromBufferAttribute(position,i).applyMatrix4(world).project(camera);
              if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>=1)
                assert.fail(`Aspect ${aspect}, ${elapsed}s, ${o.name} hors cadre (${p.toArray()})`);
            }
          }
        });
      }
      draw('film',venues[0],3.1,false,aspect);
      assert.equal(glove.getObjectByName('Uniforme du tournoi').visible,false);
      assert.deepEqual(glove.position.toArray(),[0,64,0]);
      assert.deepEqual(glove.scale.toArray(),[1,1,1]);
      assert.equal(scene.getObjectByName('Couronne du circuit').visible,false);
    }
    assert.equal(glove.children.filter(o=>o.name==='Uniforme du tournoi').length,1);
  }
});
