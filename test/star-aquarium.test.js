import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { aquarium,aquariumWindow,aquariumLagoon,aquariumGate,aquariumCourt,
  aquariumFloors,inAquarium,tank,lagoon } from '../src/content/StarAquarium.js';
import { gate,streetMove,duelSites,locatorSites,freshCircuit,encodeCircuit,readCircuit } from '../src/content/StarCircuit.js';
import { accessible,pedestrianRoute,streetSegment } from '../src/content/StarWalkways.js';
import { taxiPoses } from '../src/content/StarFerries.js';
import { planJourney } from '../src/content/StarJourney.js';
import { clockSquare,clockScreen } from '../src/content/StarClockSquare.js';
import { aquaticStadium,aquariumCamera } from '../src/ui/StarAquarium.js';
import { aquariumFov } from '../src/ui/StarAquariumLens.js';
import { harbourBridges } from '../src/ui/StarBridges.js';
import { passerCount,passerPose } from '../src/ui/StarPassers.js';
import { radar,atlas,localGoal,areaAt,radarZone } from '../src/ui/StarAtlas.js';
import { sailboats } from '../src/ui/StarSailboats.js';
import { skyline } from '../src/ui/StarDowntown.js';
import { cityAcoustics } from '../src/ui/CampaignSound.js';
import { sheltered } from '../src/ui/StarRain.js';

const point=(x,z)=>({x,z}),V=(x,y,z)=>new T.Vector3(x,y,z);
const {x,z}=tank;
const visits=[aquarium,aquariumWindow,aquariumLagoon];

test('aquarium · itinéraires dans les deux sens depuis les arènes et la place de l’Horloge',()=>{
  const circuit=freshCircuit();
  const starts=[...duelSites,...locatorSites.slice(0,5),clockSquare,clockScreen].map(gate);
  starts.push(point(-98.5,50),point(-75.5,35),point(-94,11),point(-77,27),point(0,10));
  for(const stop of visits){
    const target=gate(stop);
    assert.ok(inAquarium(target)&&accessible(target));
    circuit.spot=target;
    assert.deepEqual(readCircuit(encodeCircuit(circuit)),circuit);
    assert.equal(localGoal(circuit),aquarium);
    assert.equal(areaAt(target),aquarium.title);
    assert.equal(radarZone(target),x);
    assert.match(radar(circuit),/data-pin="aquarium"/);
    const map=atlas(circuit,planJourney(circuit,stop,'foot'));
    assert.match(map,/data-city="aquarium"/);
    assert.doesNotMatch(map,/NaN|undefined|Infinity/);
    for(const start of starts)for(const champion of [true,false]){
      if(!accessible(start,champion))continue;
      for(const [a,b] of [[start,target],[target,start]]){
        let p=a;
        const path=pedestrianRoute(a,b,champion);
        assert.deepEqual(path.at(-1),b);
        for(const q of path){
          assert.ok(streetSegment(p,q,champion),JSON.stringify({p,q,path}));
          p=q;
        }
      }
    }
  }
  assert.equal(inAquarium(aquariumGate),false);
  assert.equal(inAquarium(point(aquariumGate.x,aquariumGate.z+.01)),true);
  assert.ok(!accessible(tank)&&!accessible(lagoon));
  assert.ok(!accessible(point(aquariumCourt.left-.1,z)));
  for(const s of [-1,1]){
    const p=point(x+(tank.rx+1)*s,z);
    assert.equal(streetMove(p,-s*19,0),p);
    assert.equal(streetSegment(p,point(2*x-p.x,z)),false);
    assert.equal(streetSegment(point(x,27),point(x,41)),false);
  }
  assert.equal(streetSegment(gate(aquariumWindow),gate(aquarium)),true);
});

test('aquarium · les quatre promeneurs passent à côté du verre et du tapis de Duel',()=>{
  let count=0;
  for(let i=0;i<passerCount;i++){
    if(!inAquarium(passerPose(i,0)))continue;
    count++;
    for(let t=0;t<42;t+=.25){
      const p=passerPose(i,t);
      assert.ok(inAquarium(p)&&accessible(p));
      assert.ok(Math.hypot((p.x-x)/tank.rx,(p.z-z)/tank.rz)>1.11);
      assert.ok(Math.hypot(p.x-aquarium.x,p.z-aquarium.z)>4.4);
    }
  }
  assert.equal(count,4);
});

function setup(eco,reduced=false){
  const scene=new T.Scene(),walls=[];
  const add=(shape,x,y,z,w,h,d,color,yaw=0,light=false,tilt=0)=>{
    const r=shape==='box'||shape==='tile'?.5:1;
    const ry=['rock','leaf','orb','star'].includes(shape)?1:.5;
    const half=V(r*w,ry*h,shape==='star'?.105*d:r*d);
    const box=new T.Box3(half.clone().negate(),half);
    const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
    walls.push(box.applyMatrix4(pose.setPosition(x,y,z)));
  };
  const options={scene,add,addLabel(){},eco,reduced,state:freshCircuit()};
  const stadium=aquaticStadium(options);
  const camera=new T.PerspectiveCamera(57,1.63,.08,355),focus={panel:0,time:0};
  const aim=V(0,0,0);
  function frame(t,panel=focus.panel,view='aquarium'){
    focus.panel=panel;
    focus.time=t;
    camera.fov=aquariumFov(focus,camera.aspect);
    aquariumCamera(camera.position,aim,camera.aspect<.84,t,focus,camera.aspect);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    stadium.draw(t,camera.position,.17,'clear',view,t,focus);
    stadium.clip(camera,view);
    scene.updateMatrixWorld(true);
  }
  return {scene,stadium,walls,camera,aim,focus,frame,options};
}

for(const eco of [true,false])test('aquarium · dégagement au pont, sur le parvis et devant chaque vitre '+(eco?'Éco':'Standard'),()=>{
  const {scene,options,walls}=setup(eco);
  const bridgeStart=walls.length;
  harbourBridges(options);
  const garden=walls.slice(bridgeStart).filter(b=>b.min.z>=24.73&&b.max.x< -69&&b.min.x> -74);
  assert.ok(garden.length);
  for(const foundation of walls.slice(0,bridgeStart)){
    assert.ok(!garden.some(q=>q.intersectsBox(foundation)));
  }
  const lanes=aquariumFloors.map(({left,right,top,bottom})=>new T.Box3(
    V(left-.18,.11,top-.18),V(right+.18,2.214,bottom+.18)));
  for(const wall of walls){
    const lane=lanes.find(q=>q.intersectsBox(wall));
    if(lane)assert.fail(JSON.stringify({lane,wall}));
  }
  let triangles=0;
  for(const label of ['tribunes couvertes','gradins et balustrades','Vitre','Sable','Surface']){
    const mesh=scene.getObjectByName('Aquarium · '+label);
    const {index,attributes}=mesh.geometry;
    const tri=new T.Triangle();
    triangles+=index.count/3;
    for(let i=0;i<index.count;i+=3){
      tri.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2));
      assert.ok(tri.getArea()>1e-10,label);
      for(const lane of lanes)if(lane.intersectsTriangle(tri))assert.fail(JSON.stringify({label,tri,lane}));
      if(tri.a.x> -76&&tri.a.z>23)for(const edge of garden){
        if(edge.intersectsTriangle(tri))assert.fail(JSON.stringify({label,tri,edge}));
      }
    }
  }
  assert.ok(triangles<(eco?10500:16700));
});
test('aquarium · envoi vers la bonne galerie, caméra entre le portique et les bassins',()=>{
  const {stadium}=setup(true);
  const pointAt=(p,target)=>stadium.pick(new T.Ray(p,target.sub(p).normalize()),p);
  const p=V(x,1.59,40.86),r=V(x+1.3,1.66,47.43);
  assert.equal(pointAt(p,V(x,1.43,z)),aquariumWindow);
  assert.equal(pointAt(p,V(x,1.53,aquarium.z)),aquarium);
  assert.equal(pointAt(r,V(x,1.28,aquarium.z)),aquarium);
  assert.equal(pointAt(V(x-1.6,1.57,25.297),V(x,1,lagoon.z)),aquariumLagoon);
  assert.equal(pointAt(V(-94,1.6,11),V(x,1,lagoon.z)),undefined);
  assert.equal(pointAt(V(x,1.6,28),V(x,1,aquarium.z)),aquariumWindow);
  assert.equal(pointAt(p,V(x,12,z)),undefined);
  assert.equal(pointAt(V(x-3,1.6,aquarium.z),V(x-3,0,aquarium.z)),aquarium);
  assert.equal(pointAt(V(x,6,z),V(x,0,z)),aquariumWindow);
  const overhead=new T.Ray(V(x,4,lagoon.z),V(0,-1,0));
  assert.equal(stadium.pick(overhead,gate(aquariumLagoon)),aquariumLagoon);
  assert.equal(pointAt(V(x+11,1.58,25.89),V(x,1.23,lagoon.z)),undefined);
  assert.equal(pointAt(V(x,1.697,aquarium.z),V(x,1.2,z)),aquariumWindow);
  const portal=V(-94.49,4.466,16.43);
  stadium.camera(point(-94.49,23.28),portal,V(-94.49,2.1,25.2),.053);
  assert.ok(portal.y<3.12);
  const near=V(x,2.352,23.869);
  stadium.camera(point(x,25.824),near,V(x,1.383,27.8),.11);
  assert.ok(25.824-near.z<1.3);
  for(const s of [-1,1]){
    const p=point(x+s*(tank.rx+.541),z),eye=V(x,2.1,z);
    stadium.camera(p,eye);
    assert.ok((eye.x-x)*s>tank.rx+.13);
    const q=point(aquariumGate.x+s*2.293,21.02);
    const side=V(aquariumGate.x+s*3.07,2.317,17.984);
    stadium.camera(q,side);
    assert.ok(side.z>19.082);
  }
  const lens=V(x,3.664,52.58),aim=V(x,2,45.06);
  stadium.camera(gate(aquarium),lens,aim,0);
  assert.ok(lens.x>x+1.46);
});

test('aquarium · la caméra reste sous les gradins et le portique dans les plongées en diagonale',()=>{
  const {stadium}=setup(true);
  const throughOpening=V(-94,7.77,17.1);
  stadium.camera(point(-94,11.4),throughOpening);
  assert.ok(throughOpening.z>17&&throughOpening.y<2.66);
  const hanger=V(-98.426,5.811,14.299);
  stadium.camera(point(-96.091,13.225),hanger);
  assert.ok(hanger.z<14);
  for(const [a,b,u,y,v,max] of [
    [-93.641,20.169,-98.353,5.81,19.754,3.12],
    [-94.357,27.287,-98.433,7.77,21.584,2.4],
    [-93.812,25.803,-85.251,7.422,25.602,3.08],
    [-97.265,38.403,-96.634,8.769,44.605,5.75],
    [-76.579,28.723,-77.276,11.447,37.257,5.75]
  ]){
    const p=point(a,b),eye=V(u,y,v);
    assert.ok(accessible(p));
    stadium.camera(p,eye);
    assert.ok(eye.y>1.59&&eye.y<max);
  }
});

test('aquarium · seule une vue entièrement sous la ligne d’eau retire la ville et la foule',()=>{
  for(const eco of [true,false]){
    const {scene,stadium,camera,frame,focus}=setup(eco);
    const room=scene.getObjectByName('Stade aquatique');
    const count=()=>{
      let people=0;
      room.traverseVisible(mesh=>{if(mesh.name==='Tournament spectators')people+=mesh.count;});
      return people;
    };
    for(const aspect of [.46,1.65]){
      camera.aspect=aspect;
      for(const [panel,rays] of [[0,false],[0,true],[2,false]]){
        focus.rays=rays;
        frame(1,panel);
        assert.ok(camera.far>3.9&&camera.far<14);
        assert.equal(count(),0);
        const pool=panel===2?lagoon:tank;
        const far=camera.far;
        for(let i=0;i<32;i++){
          const a=i/16*Math.PI;
          for(const y of [pool.floor,pool.surface]){
            const p=V(pool.x+pool.rx*Math.sin(a),y,pool.z+pool.rz*Math.cos(a));
            assert.ok(-p.applyMatrix4(camera.matrixWorldInverse).z<far);
          }
        }
        camera.lookAt(x,21,z);
        stadium.clip(camera,'walk');
        assert.equal(camera.far,355);
      }
    }
    camera.aspect=1.65;
    frame(3.3,1);
    assert.equal(camera.far,355);
    const showing=count();
    assert.ok(showing>0);
    frame(0,0);
    assert.equal(count(),0);
    frame(3.3,1);
    assert.equal(count(),showing);
    stadium.draw(4,V(60,4,0),1,'clear','walk',4,null);
    assert.equal(room.visible,false);
  }
});

test('aquarium · abris, écoulement du bassin et pompe du récif tournent avec le joueur',()=>{
  assert.equal(sheltered(point(-94,18.66)),true);
  assert.equal(sheltered(point(-88.27,24.7)),true);
  assert.equal(sheltered(point(-97.13,33.42)),true);
  assert.equal(sheltered(point(-77.13,43.42)),true);
  assert.equal(sheltered(gate(aquarium)),false);
  assert.equal(sheltered(gate(aquariumWindow)),false);
  const a=cityAcoustics(gate(aquariumLagoon),0,'clear',false);
  assert.equal(a.kind,'bubbles');
  const p=gate(aquariumWindow);
  const b=cityAcoustics(p,Math.PI/2,'clear',true);
  const c=cityAcoustics(p,-Math.PI/2,'clear',true);
  assert.equal(b.kind,'aquarium');
  assert.ok(b.pan>0&&c.pan<0);
  assert.ok(b.level>cityAcoustics(p,0,'rain',false).level);
  assert.equal(cityAcoustics(point(x,50.7),0,'clear',false).kind,'water');
});

test('aquarium · seule la table de Duel projetée remplace le marquage dessiné au sol',()=>{
  const {scene,stadium}=setup(true,true);
  const eye=V(x,2.38,aquarium.z+4.32),focus={panel:3};
  const {liveCourt}=scene.getObjectByName('Aquarium · tribunes couvertes').material.uniforms;
  for(const view of ['table','walk','aquarium','photo']){
    stadium.draw(0,eye,0,'clear','table',0,focus,true);
    assert.equal(liveCourt.value,true);
    stadium.draw(0,eye,0,'clear',view,0,focus);
    assert.equal(liveCourt.value,false);
  }
});

test('aquarium · les embarcations longent le quai sans traverser la tribune ni la voie de navigation',()=>{
  const scene=new T.Scene();
  skyline(scene,false);
  sailboats(scene,false);
  const mesh=scene.getObjectByName('Port · voiliers');
  mesh.geometry.computeBoundingBox();
  const vessel=new T.Matrix4();
  mesh.getMatrixAt(0,vessel);
  const boat=mesh.geometry.boundingBox.clone().applyMatrix4(vessel);
  assert.ok(boat.max.z<55.25);
  const stadium=new T.Box3(V(-103.63,-1.92,25.373),V(-70.39,8.944,52.85));
  assert.equal(boat.intersectsBox(stadium),false);
  const buildings=scene.getObjectByName('Business district · curtain walls').geometry;
  const {index,attributes}=buildings;
  const tri=new T.Triangle();
  const taxi=new T.Box3(V(-1.74,-.99,-5),V(1.74,4.48,5.4));
  const service=new T.Box3(),step=new T.Box3();
  for(let i=0;i<420;i++){
    const p=taxiPoses(i*.1)[4];
    vessel.makeRotationY(p.yaw).setPosition(p.x,-1.24,p.z).scale(V(p.scale,p.scale,p.scale));
    service.union(step.copy(taxi).applyMatrix4(vessel));
  }
  assert.ok(service.max.z<55.25);
  assert.equal(service.intersectsBox(stadium),false);
  assert.equal(service.intersectsBox(boat),false);
  for(let i=0;i<index.count;i+=3){
    tri.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2));
    assert.equal(boat.intersectsTriangle(tri),false);
    assert.equal(service.intersectsTriangle(tri),false);
    assert.equal(stadium.intersectsTriangle(tri),false);
  }
});
