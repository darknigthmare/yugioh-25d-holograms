import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { clockGate,clockSquare,clockScreen,cafeTitle,clockBasin,clockCourt,cafeFloor,cafeDoor,
  clockFloors,inClockSquare,inClockCafe } from '../src/content/StarClockSquare.js';
import { accessible,pedestrianRoute,streetSegment } from '../src/content/StarWalkways.js';
import { duelSites,locatorSites,gate,streetMove,freshCircuit,encodeCircuit,readCircuit,encounterId } from '../src/content/StarCircuit.js';
import { locatorSlots } from '../src/content/StarLocator.js';
import { planJourney } from '../src/content/StarJourney.js';
import { topZ,stationPosition,boardingZ } from '../src/content/StarStation.js';
import { shopEntrance } from '../src/content/StarShop.js';
import { routeMarks } from '../src/ui/StarWayfinding.js';
import { radar,atlas,localGoal,areaAt,radarZone } from '../src/ui/StarAtlas.js';
import { clockPlaza } from '../src/ui/StarClockSquare.js';
import { clockTime,clockHeight } from '../src/ui/StarClockTower.js';
import { cafeClip,cafeOpening } from '../src/ui/StarClockCafe.js';
import { sheltered } from '../src/ui/StarRain.js';
import { cityAcoustics,transportAcoustics } from '../src/ui/CampaignSound.js';
import { passerCount,passerPose } from '../src/ui/StarPassers.js';

const point=(x,z)=>({x,z});
const V=(x,y,z)=>new T.Vector3(x,y,z);
const ray=(from,to)=>new T.Ray(from,to.sub(from).normalize());
const sides=[-1,1];
const {x,z,r}=clockBasin;

test('le pont, la place et la porte du café restent accessibles dans les deux sens depuis chaque terrain',()=>{
  const state=freshCircuit(),landings=[clockSquare,clockScreen,...duelSites].map(gate);
  const mark=(x,z,a)=>{
    assert.ok(Number.isFinite(a)&&accessible({x,z},true));
    return true;
  };
  const walk=(a,b)=>{
    const path=pedestrianRoute(a,b,true);
    assert.deepEqual(path.at(-1),b);
    let p=a;
    for(const q of path){
      assert.ok(streetSegment(p,q,true));
      p=q;
    }
    routeMarks(a,path,1.52,mark);
  };
  for(const {left,right,top,bottom} of clockFloors){
    state.spot=point((left+right)*.5,(top+bottom)*.5);
    assert.ok(inClockSquare(state.spot));
    assert.deepEqual(readCircuit(encodeCircuit(state)),state);
    for(const q of landings){
      walk(q,state.spot);
      walk(state.spot,q);
    }
    for(const p of [point(left,top),point(right,bottom)]){
      walk(state.spot,p);
      walk(p,gate(clockScreen));
      walk(p,gate(clockSquare));
    }
  }
  for(const mode of ['foot','train','sea']){
    assert.deepEqual(planJourney(freshCircuit(),locatorSites[0],mode).end,gate(clockSquare));
    const a=planJourney({...state,spot:gate(clockSquare)},clockScreen,mode);
    assert.equal(a.mode,'foot');
    assert.deepEqual(a.end,gate(clockScreen));
  }
  assert.equal(inClockSquare(clockGate),false);
  assert.equal(inClockSquare(point(clockGate.x,clockGate.z+.01)),true);
  assert.ok(!inClockCafe(point(NaN,43.79)));
  assert.equal(accessible(clockBasin),false);
  assert.equal(accessible(point(clockCourt.left-.1,z)),false);
  assert.equal(accessible(point(clockGate.x+clockGate.halfWidth+.01,19)),false);
  for(const d of sides){
    const from=point(x+d*(r+1),z);
    assert.equal(streetMove(from,-d*10,0),from);
    assert.equal(streetSegment(from,point(x-d*(r+1),z)),false);
    assert.equal(streetSegment(point(72,z+8+d*1.95),point(77,z+8+d*1.95)),false);
  }
  assert.equal(streetSegment(gate(clockScreen),gate(clockSquare)),true);
});

test('la carte, le radar et les six passants respectent le bassin et le tapis de Duel',()=>{
  for(const [object,title] of [[clockSquare,clockSquare.title],[clockScreen,cafeTitle]]){
    const state=freshCircuit();
    state.spot=gate(object);
    assert.equal(localGoal(state),object);
    assert.equal(areaAt(state.spot),title);
    assert.equal(radarZone(state.spot),x);
    assert.match(radar(state),/data-pin="clock-square"/);
    const map=atlas(state,planJourney(state,clockSquare,'foot'));
    assert.match(map,/data-city="clock-square"/);
    assert.doesNotMatch(map,/NaN|undefined|Infinity/);
  }
  let paths=0;
  for(let i=0;i<passerCount;i++){
    if(!inClockSquare(passerPose(i,0)))continue;
    paths++;
    for(let t=0;t<42;t+=.25){
      const p=passerPose(i,t);
      assert.ok(inClockSquare(p)&&accessible(p));
      assert.ok(Math.hypot(p.x-x,p.z-z)>r+.6);
      assert.ok(Math.hypot(p.x-clockSquare.x,p.z-clockSquare.z)>4.4);
    }
  }
  assert.equal(paths,6);
});

function square(eco,reduced=false){
  const scene=new T.Scene(),state=freshCircuit();
  const plaza=clockPlaza({scene,state,eco,reduced,add(){}});
  const get=title=>scene.getObjectByName('Place de l’Horloge · '+title);
  function frame(t,view='walk',weather='clear',slot='day'){
    plaza.draw(t,state.spot,+('night'===slot),weather,slot,view);
    scene.updateMatrixWorld(true);
  }
  state.spot=gate(clockSquare);
  frame(0);
  return {scene,state,plaza,get,frame};
}

test('quatre cadrans de douze heures et douze jets orientés vers les impacts dans le bassin',()=>{
  assert.equal(clockTime('day',0),36600);
  assert.equal(clockTime('sunset',0),22740);
  assert.equal(clockTime('night',43261),61);
  for(const eco of [true,false]){
    const {state,get,frame}=square(eco);
    const mast=get('mât et bassin'),marks=get('cadrans et gravures'),water=get('gerbes');
    const uniforms=mast.material.uniforms;
    assert.equal(mast.material,marks.material);
    assert.equal(mast.castShadow,!eco);
    const tri=new T.Triangle();
    let count=0;
    for(const item of [mast,marks]){
      const {index,attributes:{position:p}}=item.geometry;
      count+=index.count/3;
      for(let j=0;j<index.count;j+=3){
        tri.a.fromBufferAttribute(p,index.getX(j));
        tri.b.fromBufferAttribute(p,index.getX(j+1));
        tri.c.fromBufferAttribute(p,index.getX(j+2));
        assert.ok(tri.getArea()>1e-10);
        for(const v of [tri.a,tri.b,tri.c])assert.ok(Math.hypot(v.x,v.z)<r+.01&&v.y<10.7);
      }
    }
    assert.ok(count<(eco?6400:10800));
    const hands=new Set(),finish=mast.geometry.attributes.finish;
    for(let i=0;i<finish.count;i++)if(finish.getW(i)>=8)hands.add(finish.getW(i));
    for(let k=0;k<4;k++)for(const id of [8,16,24])assert.ok(hands.has(32*k+id));
    const [ribbon,spray]=water.children;
    const {position:p,rise:v}=ribbon.geometry.attributes;
    assert.equal(p,spray.geometry.attributes.position);
    const jets=new Set();
    for(let i=0;i<p.count;i++){
      const dx=p.getX(i)-x,dz=p.getZ(i)-z;
      jets.add(dx+' '+dz);
      assert.ok(Math.abs(Math.hypot(dx+v.getX(i),dz+v.getZ(i))-2.98)<.00001);
      assert.ok(p.getY(i)+v.getY(i)<.416);
    }
    assert.equal(jets.size,12);
    frame(19,'walk','rain','sunset');
    assert.equal(uniforms.clock.value,22759);
    assert.equal(uniforms.wet.value,1);
    assert.equal(spray.material.uniforms.seconds.value,19);
    state.spot=point(0,0);
    frame(21);
    assert.ok(!water.visible&&!marks.visible);
  }
  const {frame,get}=square(true,true);
  frame(49,'walk','after','night');
  assert.equal(get('mât et bassin').material.uniforms.clock.value,0);
  assert.equal(get('gerbes').children[0].material.uniforms.seconds.value,0);
});

test('le rendez-vous, les six cartes éclairées et le poste TV suivent le joueur',()=>{
  const {plaza,get,frame,state}=square(true);
  const light=get('cartes de localisation'),u=light.material.uniforms;
  const north=point(x,27),south=point(x,50),from=V(x,1.68,50);
  state.spot=south;
  frame(1);
  assert.ok(light.visible);
  assert.equal(plaza.pick(ray(from,V(x,clockHeight,z)),south),clockSquare);
  assert.equal(plaza.pick(ray(from,V(x,1.6,45)),south),clockSquare);
  const tap=ray(from,light.position.clone().setY(1.37));
  assert.equal(plaza.pick(tap,south),clockSquare);
  assert.equal(plaza.pick(tap,clockGate),undefined);
  assert.equal(plaza.pick(ray(V(x,1.7,27),V(x,1.7,45)),north),undefined);
  assert.equal(plaza.pick(ray(V(x,1.7,45),V(x+5,.1,45)),clockSquare),undefined);
  const lit=()=>[...u.topRow.value.toArray(),...u.bottomRow.value.toArray()];
  const expected=Array(6).fill(0);
  for(const id of [0,1,5,4,2,3]){
    if(id)state.history.push({id:encounterId(locatorSites[id-1],state.deck),winner:'player'});
    frame(2);
    expected[locatorSlots[id]]=1;
    assert.deepEqual(lit(),expected);
  }
  for(const mode of ['photo','combat','dialog','table','walk']){
    frame(4,mode);assert.equal(light.visible,mode==='walk');
  }
  state.spot=gate(clockScreen);
  frame(3);
  assert.ok(!light.visible&&sheltered(state.spot));
  const tv=ray(V(state.spot.x,1.7,state.spot.z),V(clockScreen.x,1.84,clockScreen.z));
  assert.equal(plaza.pick(tv,state.spot),clockScreen);
  assert.equal(plaza.pick(tv,south),undefined);
});

test('la porte libère les épaules et le plafond de la galerie reste au-dessus de la caméra',()=>{
  const {plaza,scene,state,frame}=square(true);
  const door=scene.getObjectByName('Café de l’Horloge · portes coulissantes');
  for(const a of [cafeDoor.left,cafeDoor.right])for(const b of [cafeDoor.top,cafeDoor.bottom]){
    state.spot=point(a,b);
    frame(1);
    assert.equal(cafeOpening(state.spot),1);
    assert.equal(door.material.uniforms.amount.value,1);
    assert.ok(sheltered(state.spot));
  }
  assert.equal(cafeOpening(gate(clockSquare)),0);
  assert.equal(cafeOpening(gate(clockScreen)),0);
  for(const [p,eye] of [[point(94,16),V(94,4.59,21.98)],[point(94,25),V(94,4.59,19.36)]]){
    plaza.camera(p,eye,V(94,1.8,p.z));
    assert.ok(eye.y<3.83);
  }
  const canopy=V(79.895,9.477,34.405);
  plaza.camera(point(75.681,39.805),canopy);
  assert.ok(canopy.y<2.84);
  const gatepost=V(91.629,3.616,21.397);
  plaza.camera(point(89.913,13.626),gatepost);
  assert.ok(gatepost.z<14);
  const open=V(94,7.56,20.194);
  plaza.camera(point(94,12.41),open);
  assert.ok(open.z>20&&open.y<2.66);
  const p=point(87,z+4.49),eye=V(x,2.1,z+3.89);
  plaza.camera(p,eye);
  assert.ok(eye.z>z+r+.08);
});

test('le plan lointain est limité dans le café en Éco seulement si la façade entière est hors champ',()=>{
  for(const eco of [true,false])for(const aspect of [.44,1.79,3.98]){
    const clip=cafeClip(eco);
    const camera=new T.PerspectiveCamera(60,aspect,.075,335);
    camera.position.set(cafeFloor.right-.2,1.69,clockScreen.z);
    const saved=camera.projectionMatrix.clone();
    const glance=(a,view='walk')=>{
      camera.lookAt(camera.position.clone().add(V(-Math.cos(a),0,Math.sin(a))));
      clip(camera,view);
    };
    glance(0);
    assert.equal(camera.far,eco?13.7:335);
    for(const mode of ['photo','talk','combat','table']){
      glance(0,mode);
      assert.equal(camera.far,335);
      assert.deepEqual(camera.projectionMatrix,saved);
      glance(0);
    }
    glance(Math.PI/2-.05);
    assert.equal(camera.far,335);
    glance(Math.PI);
    assert.equal(camera.far,335);
    camera.position.x=75.53;
    glance(0);
    assert.equal(camera.far,335);
  }
});

test('fontaine et sons mécaniques suivent les positions, le quai, la fermeture des portes et la météo',()=>{
  const sound=(x,z,yaw=0,rain='clear')=>cityAcoustics(point(x,z),yaw,rain,false);
  const right=sound(82,z),left=sound(82,z,Math.PI);
  assert.equal(right.kind,'fountain');
  assert.ok(right.pan>0&&left.pan<0&&right.level>sound(78,z).level);
  assert.equal(sound(82,z,0,'rain').kind,'fountain');
  assert.equal(sound(81,51.58).kind,'water');
  assert.equal(sound(76,29).kind,'leaves');
  assert.equal(sound(72.431,43.79).kind,'fan');
  assert.equal(sound(71.11,40.91).kind,'steam');
  const hall=stationPosition(),shop=shopEntrance();
  const interior=()=>transportAcoustics('concourse',hall,0);
  assert.equal(interior().kind,'fan');
  hall.z=topZ;
  hall.passage=1.1;
  assert.equal(interior().kind,'rail');
  assert.ok(interior().speed>0);
  hall.z=boardingZ;
  hall.passage=3.31;
  assert.equal(interior().kind,'door');
  hall.passage=4;
  assert.equal(interior().kind,'fan');
  const entrance=transportAcoustics('shop',shop,0);
  const close=transportAcoustics('shop',{...shop,z:-4.26},0);
  assert.equal(entrance.kind,'fan');
  assert.ok(close.level>entrance.level);
  assert.equal(transportAcoustics('shop-item',shop,0),null);
});
