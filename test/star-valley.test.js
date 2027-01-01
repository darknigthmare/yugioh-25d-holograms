import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { allVenues,duelSites,valleyVenues,allLoadouts,gate,canPlay,circuitRevision,badges,settle,validStake,
  encodeCircuit,readCircuit,ceremonyArchive,freshCircuit,unlocked,cityEntry,playableDecks } from '../src/content/StarCircuit.js';
import { valleys,aqueduct,valleyStops,degrees,litSeals } from '../src/content/StarValley.js';
import { pedestrianRoute,inValley,docks,accessible } from '../src/content/StarWalkways.js';
import { railStops,railZone,railArrival } from '../src/content/StarTransit.js';
import { createTransitUI } from '../src/ui/StarTransitUI.js';
import { radarZone,radar,atlas,areaAt,localGoal } from '../src/ui/StarAtlas.js';
import { cameraView,movePhoto,viewpoints } from '../src/ui/StarCamera.js';
import { valleyCamera,valleyShot,valleyStage } from '../src/ui/StarValleyStage.js';
import { riverFrame,riverCamera,runningWater } from '../src/ui/StarRiver.js';
import { aqueductWalks } from '../src/ui/StarAqueduct.js';
import { routeMarks } from '../src/ui/StarWayfinding.js';

const restore=state=>readCircuit(encodeCircuit(state));
test('both northern branches, six basins and the belvedere connect from every original venue',()=>{
  const state=freshCircuit(),start=state.spot;
  const anchors=[start,...allVenues.slice(0,6).map(gate),...railStops.map(s=>gate(s.station)),...docks.map(gate)];
  const all=[...anchors,...valleyStops.map(gate)];
  let routes=0;
  for(const place of valleyStops){
    const foot=gate(place);
    assert.ok(inValley(foot));
    state.spot=foot;
    assert.equal(areaAt(foot,place),place.title);
    assert.ok(Math.abs(radarZone(foot)-foot.x)<17);
    assert.ok(radar(state).includes('radar-line'));
    assert.ok(!/NaN|undefined/.test(radar(state)+atlas(state)));
    assert.ok(atlas(state).includes('pin-'+place.id));
    if(place!==aqueduct)assert.equal(localGoal(state),place);
    for(const other of all)for(const [a,b] of [[foot,other],[other,foot]]){
      const path=pedestrianRoute(a,b);
      assert.deepEqual(path.at(-1),b);
      routeMarks(a,path,.4,(x,z,yaw)=>{
        assert.ok(Number.isFinite(yaw)&&accessible({x,z}),'out of bounds '+x+' '+z);
        return true;
      });
      routes++;
    }
    assert.deepEqual(restore(state),state);
  }
  assert.equal(routes,308);
  for(const p of [{x:-107,z:-91},{x:0,z:-84},{x:39,z:-45},{x:0,z:-97}]){
    assert.equal(accessible(p,true),false);
    assert.equal(restore({...state,spot:p}),null);
  }
  state.seals=degrees;
  assert.equal(localGoal(state),aqueduct);
});

test('each of the 20 monorail directions disembarks at the correct stop exactly once, in all three modes',()=>{
  assert.equal(railStops.length,5);
  for(const from of railStops)for(const to of railStops){
    if(from===to)continue;
    for(const mode of ['flat','reduced','animated']){
      const state=freshCircuit();
      state.spot=railArrival(from.index);
      assert.equal(railZone(state.spot),from);
      let ride,arrived=0;
      const transit=createTransitUI({
        state,button:id=>id,layer:{querySelector:()=>({})},face(){},save(){},walk(){arrived++;},
        show(view,html,v){assert.equal(view,'rail');ride=v;},
        travel(){assert.fail('the player was already at the station');},
        has3D:()=>mode!=='flat',reduced:mode==='reduced'
      });
      assert.ok(transit.command('rail-'+to.index));
      if(mode!=='flat'){
        assert.equal(ride.to,to.index);
        assert.equal(ride.from,from.index);
        transit.tick(mode==='reduced'?2:6);
      }
      transit.command('rail-arrive');
      assert.equal(arrived,1);
      assert.deepEqual(state.spot,gate(to.station));
      assert.equal(railZone(restore(state).spot),to);
    }
  }
});

test('each seal unlocks exactly one free invitation and never advances a championship bracket',()=>{
  let state=freshCircuit();
  const ticket=(v,deck=allLoadouts[0][0])=>({
    id:'city-'+v.index+'-'+deck,round:state.history.length,resultId:'guest-'+state.history.length,
    revision:circuitRevision(state),stake:0
  });
  assert.equal(duelSites.length,18);
  for(const [i,v] of valleyVenues.entries()){
    assert.equal(v.index,12+i);
    assert.equal(v.opponent.opponentName,allVenues[v.host].opponent.opponentName);
    const on=ticket(v),entry=cityEntry(on.id);
    assert.equal(validStake(entry,1,state),false);
    assert.equal(canPlay(state,entry,on),false);
    state.seals.push(...v.valley.steps.slice(0,2));
    assert.equal(settle(state,on,'player'),null);
    state.seals.push(v.valley.steps[2]);
    assert.ok(unlocked(state,v)&&canPlay(state,entry,on));
    assert.equal(restore({...state,sluice:true})!==null,i===5);
    for(const [slot,[deck]] of allLoadouts.entries()){
      const match=ticket(v,deck);
      assert.equal(canPlay(state,cityEntry(match.id),match),slot<3);
      const {opponent}=playableDecks(match.id);
      assert.equal(opponent.mainDeck.filter(c=>c.id===v.valley.id).length,3);
      opponent.mainDeck[0].name='mutated';
      assert.notEqual(playableDecks(match.id).opponent.mainDeck[0].name,'mutated');
    }
    for(const outcome of ['draw','opponent','player']){
      assert.ok(settle(state,ticket(v),outcome));
      assert.equal(badges(state)[i],outcome==='player');
      state=restore(state);
      assert.ok(state&&!state.champion&&!state.semi);
      assert.equal(state.stars,2);
      assert.deepEqual(state.fragments,[]);
      assert.equal(state.lastGain,0);
    }
    assert.equal(readCircuit(encodeCircuit({...state,seals:state.seals.slice(1)})),null);
    assert.deepEqual(badges(state),valleys.map((v,k)=>k<=i));
    const repeat=ticket(v,'link-exchange');
    assert.ok(canPlay(state,cityEntry(repeat.id),repeat));
    assert.ok(settle(state,repeat,'player'));
    assert.equal(settle(state,repeat,'player'),null);
  }
  const clips=ceremonyArchive(restore(state)).reverse();
  assert.equal(clips.length,12);
  for(const [i,clip] of clips.entries()){
    assert.deepEqual(clip.badges,valleys.map((v,k)=>k<=Math.floor(i/2)));
    assert.equal(clip.gain,0);
  }
});

test('the valve tracks six independent colours and jets run only after the release signal',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),eye=new T.Vector3(0,7,-80),state=freshCircuit();
    const update=aqueductWalks({scene,eco,add(){},addLabel(){}});
    const water=runningWater(scene,eco);
    const valve=scene.children[0],jets=scene.children.slice(1);
    const lit=()=>Array.from(valve.material.uniforms.passed.value);
    for(let i=0;i<=6;i++){
      state.seals=degrees.slice(0,i*3);
      update(0,eye,0,litSeals(state));
      assert.deepEqual(lit(),valleys.map((v,j)=>Number(j<i)));
    }
    water(eye,0,0,false);
    assert.ok(jets.every(g=>!g.visible));
    for(const [x,z,i] of [[0,-80,0],[54,-23,1],[10,14,2]]){
      eye.set(x,7,z);
      water(eye,0,.4,true);
      assert.ok(jets[i].visible&&jets[i].children.length===2);
      for(const mesh of jets[i].children){
        assert.ok(Object.values(mesh.geometry.attributes).every(a=>a.array.every(Number.isFinite)));
      }
    }
    update(3,eye,0,litSeals(state));
    assert.equal(valve.visible,false);
  }
});

test('a moving Terrain frame is culled from behind and only refreshes its lights on seal changes',()=>{
  const scene=new T.Scene(),state=freshCircuit(),camera=new T.PerspectiveCamera(57,1.6,.08,355);
  const stage=valleyStage({scene,eco:true,add(){},addLabel(){},exhibits:[]});
  const place=valleys[3],root=scene.getObjectByName(place.title+' · Terrain');
  const trim=root.children.find(m=>m.isInstancedMesh),color=new T.Color();
  const point=index=>{trim.getColorAt(11+index,color);return color.getHex();};
  const facing=target=>{
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    return new T.Frustum().setFromProjectionMatrix(vp).intersectsObject(trim);
  };
  const draw=(t,view='walk')=>{
    stage.draw(t,camera.position,0,view,place,state);
    root.updateMatrixWorld();
  };
  camera.position.set(place.x,4,place.z+11);
  draw(0);
  assert.ok(root.visible&&trim.frustumCulled&&facing(root.position));
  assert.ok(!facing(new T.Vector3(place.x,4,place.z+22)));
  const version=trim.instanceColor.version;
  assert.equal(point(0),0x354962);
  state.seals.push(place.steps[0]);
  draw(1,'valley');
  assert.equal(root.visible,false);
  assert.equal(trim.instanceColor.version,version);
  camera.position.set(place.x-9,3,place.z-5);
  draw(2);
  assert.ok(root.visible&&facing(root.position));
  assert.equal(trim.instanceColor.version,version+1);
  assert.equal(point(0),0xffdd85);
  assert.equal(point(1),0x354962);
  draw(3);
  assert.equal(trim.instanceColor.version,version+1);
});

test('cinematic, walking and photo lenses frame the six districts independently of orientation',()=>{
  assert.equal(viewpoints.length,25);
  assert.ok(['clock','tower','office','aquarium','lagoon'].every(name=>viewpoints.some(([id])=>id===name)));
  assert.ok(viewpoints.some(([id])=>id==='flight'));
  assert.ok(viewpoints.some(([id])=>id==='eyes'));
  for(const portrait of [true,false]){
    const eye=new T.Vector3(),aim=eye.clone(),camera=new T.PerspectiveCamera();
    const valid=()=>{
      assert.ok(eye.distanceTo(aim)>1&&[...eye,...aim].every(Number.isFinite));
    };
    for(const v of valleyStops){
      valleyShot(v,eye,aim,portrait,2,false);
      valid();
      assert.ok(cameraView('field-'+v.id,eye,aim,portrait));
      valid();
      assert.equal(aim.x,v.x);
      camera.position.copy(eye);
      camera.lookAt(aim);
      movePhoto(camera,.15,-.31,portrait?.45:1.75,1.3);
      assert.ok(camera.fov>20&&camera.fov<65);
    }
    for(let i=0;i<3;i++){
      const fixed=riverFrame(0,true,i);
      assert.deepEqual(fixed,riverFrame(999,true,i));
      for(const frame of [fixed,riverFrame(i*4,false),riverFrame(i*4+3.99,false)]){
        assert.equal(frame.scene,i);
        riverCamera(frame,portrait,eye,aim);
        valid();
      }
    }
    const limit=valleyCamera();
    eye.set(-79,6,-60);
    limit({x:-85,z:-60},eye,aim);
    assert.ok(eye.x< -81);
    eye.set(54,6,-44);
    limit({x:54,z:-39},eye,aim);
    assert.ok(eye.z> -43.7);
  }
});
