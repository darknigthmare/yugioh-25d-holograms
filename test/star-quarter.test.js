import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { readFileSync } from 'node:fs';
import { freshCircuit,outposts,encounterId } from '../src/content/StarCircuit.js';
import { taxiPoses } from '../src/content/StarFerries.js';
import { terraces,bridgeHalfWidth,quayZ,streetSegment } from '../src/content/StarWalkways.js';
import { districts } from '../src/content/StarTransit.js';
import { valleys,degrees } from '../src/content/StarValley.js';
import { createCityRoutes } from '../src/ui/StarCityRoutes.js';
import { createTransitUI } from '../src/ui/StarTransitUI.js';
import { canalJets,riverCamera } from '../src/ui/StarRiver.js';
import { sheltered } from '../src/ui/StarRain.js';
import { harbourBridges } from '../src/ui/StarBridges.js';
import { valleyStreet } from '../src/ui/StarValleyStreet.js';
import { cityViaduct } from '../src/ui/StarViaduct.js';
import { shoreDisplays,fieldPanels,fieldNames,shoreImages } from '../src/ui/StarQuarterMedia.js';
import { fieldExhibits,fieldGallery } from '../src/ui/StarValleyGallery.js';
import { valleyStage } from '../src/ui/StarValleyStage.js';
import { aqueductWalks } from '../src/ui/StarAqueduct.js';
import { arcadeStone } from '../src/ui/StarAqueductStone.js';
import { planJourney } from '../src/content/StarJourney.js';
import { wheels } from '../src/ui/StarPavilions.js';
import { clockPlaza } from '../src/ui/StarClockSquare.js';
import { clockFloors } from '../src/content/StarClockSquare.js';

const sides=[-1,1];
function setup(eco){
  const scene=new T.Scene(),train=new T.Group(),state=freshCircuit(),walls=[];
  state.champion=true;
  const add=(shape,x,y,z,w,h,d,color,yaw=0,light=false,tilt=0)=>{
    const r=shape==='box'||shape==='tile'?.5:1;
    const ry=['rock','leaf','orb','star'].includes(shape)?1:.5;
    const half=new T.Vector3(r*w,ry*h,shape==='star'?.105*d:r*d);
    const box=new T.Box3(half.clone().negate(),half);
    const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
    walls.push(box.applyMatrix4(pose.setPosition(x,y,z)));
  };
  const addLabel=(x,y,z,w,h,text,color,yaw)=>add('box',x,y,z,w,h,.001,color,yaw);
  const options={scene,train,eco,state,reduced:eco,add,addLabel};
  const routes=createCityRoutes(options),bridges=harbourBridges(options),street=valleyStreet(options);
  clockPlaza(options);
  cityViaduct(add,eco);
  // A conservative envelope for both the media panels and the steel trim.
  shoreDisplays({ad(){},card(){},screen(x,y,z,w,h,a,area,frame){
    if(area){
      const [u,v,w,h]=area;
      assert.ok(u>=0&&v>=0&&u+w<=2048&&v+h<=2048);
    }
    const k=frame?.089:0;
    add('box',x-k*Math.sin(a),y,z-k*Math.cos(a),w+(frame?.29:0),h+(frame?.226:0),frame?.27:.021,0,a);
  }});
  scene.updateMatrixWorld(true);
  return {scene,bridges,street,routes,state,walls,options};
}

function clearance(){
  // Keep the walkable perimeter plus shoulder room under the new signs,
  // through the café door and beside the registration desk.
  const lanes=clockFloors.map(({left,right,top,bottom})=>new T.Box3(
    new T.Vector3(left-.22,.11,top-.22),new T.Vector3(right+.22,2.2,bottom+.22)));
  for(const s of sides){
    const corridor=(a,b,c,d)=>lanes.push(new T.Box3(
      new T.Vector3(s>0?a:-b,.11,c),new T.Vector3(s>0?b:-a,2.2,d)));
    corridor(17.6,102.4,quayZ-bridgeHalfWidth,quayZ+bridgeHalfWidth);
    corridor(50.7,69.3,3.4,36.6);
    corridor(51,57,-47,3.4);
    corridor(57.43,62.57,36.6,49.4);
    corridor(102.4,137.6,-17.6,17.6);
    corridor(113.6,126.4,19,28.5);
    corridor(116.8,123.2,17.6,19);
  }
  return lanes;
}

for(const eco of [true,false])test('quais et vallées · passages, écrans et mobilier '+(eco?'éco':'standard'),()=>{
  const {scene,walls,bridges}=setup(eco);
  const lanes=clearance();
  for(const box of walls){
    const lane=lanes.find(q=>q.intersectsBox(box));
    if(lane)assert.fail(JSON.stringify({lane,box}));
  }
  const tri=new T.Triangle();
  const structures=['Jetée · garde-corps et palans','Atelier · presse à étoiles','Jardins · grande roue',
    'Verrière · sertissage des prismes','Verrière · vitrage et pluie',...terraces.map(t=>t.title)];
  let triangles=0;
  for(const name of structures){
    const o=scene.getObjectByName(name),{index,attributes}=o.geometry;
    triangles+=index.count/3;
    for(let i=0;i<index.count;i+=3){
      const set=(p,k)=>p.fromBufferAttribute(attributes.position,index.getX(i+k)).applyMatrix4(o.matrixWorld);
      set(tri.a,0);set(tri.b,1);set(tri.c,2);
      assert.ok(tri.getArea()>1e-10,name);
      for(const lane of lanes)if(lane.intersectsTriangle(tri))assert.fail(JSON.stringify({name,tri}));
    }
  }
  const vessels=scene.getObjectByName('Port · voiliers');
  assert.equal(vessels.count,4);
  triangles+=vessels.count*vessels.geometry.index.count/3;
  assert.ok(triangles<(eco?17000:26600));
  // The lens may lie past a parapet but can never enter a suspension tower.
  for(const s of sides)for(const x of [21.74,46.9,73.1,99.1]){
    for(const dir of sides){
      const p={x:s*x,z:quayZ};
      const eye=new T.Vector3(p.x,4.21,p.z+dir*6.37);
      bridges.camera(p,eye);
      assert.ok(Math.abs(eye.z-p.z)<bridgeHalfWidth);
    }
  }
  for(const s of sides){
    // Struts, the lowest cable, the school facade and a terrace lamp.
    for(const [x,z,u,y,v] of [
      [40.308,8.93,46.44,8.693,8.259],
      [84.516,11.186,79.882,3.719,7.601],
      [37.185,12.065,35.478,2.627,20.455],
      [49.62,9.182,49.57,4.626,3.071]
    ]){
      const p={x:s*x,z},eye=new T.Vector3(s*u,y,v),old=eye.clone();
      bridges.camera(p,eye);
      assert.ok(eye.distanceTo(old)>.1,JSON.stringify({p,eye}));
    }
    // Turning a camera over unobstructed water must remain possible.
    const p={x:60*s,z:quayZ},eye=new T.Vector3(p.x,3.78,4.712);
    bridges.camera(p,eye);
    assert.ok(eye.z<4.72&&eye.y>3.77);
  }
});

test('les 24 arches et les 13 raccordements laissent toutes les traversées libres',()=>{
  const view=new T.PerspectiveCamera(57,1.63,.08,355),v=new T.Vector3(),m=new T.Matrix4();
  for(const eco of [true,false]){
    const {options,scene,walls}=setup(eco);
    const spans=clearance();
    const road=(a,b,c,d)=>spans.push(new T.Box3(new T.Vector3(a,.11,c),new T.Vector3(b,2.2,d)));
    road(-106.5,106.5,-93,-89);
    road(-106.5,106.5,-63,-57);
    for(const {x} of valleys)road(x-2.3,x+2.3,-89,-76);
    let slabs=0;
    aqueductWalks({...options,add:(shape,...args)=>{
      if(shape==='tile')slabs++;
      options.add(shape,...args);
    }});
    assert.ok(slabs<30);
    for(const box of walls){
      const lane=spans.find(q=>q.intersectsBox(box));
      if(lane)assert.fail(JSON.stringify({lane,box}));
    }
    const arches=arcadeStone(scene,eco),bays=scene.getObjectByName('Aqueduc · les vingt-quatre arches');
    const {index,attributes,boundingSphere}=bays.geometry;
    assert.equal(bays.count,24);
    assert.ok(index.count/3<(eco?270:400));
    const tri=new T.Triangle();
    for(let i=0;i<index.count;i+=3){
      tri.a.fromBufferAttribute(attributes.position,index.getX(i));
      tri.b.fromBufferAttribute(attributes.position,index.getX(i+1));
      tri.c.fromBufferAttribute(attributes.position,index.getX(i+2));
      assert.ok(tri.getArea()>1e-10);
    }
    view.position.set(0,4.7,17.11);
    view.lookAt(0,4,-94);
    arches.cull(view);
    assert.equal(bays.count,24);
    const window=new T.Box3();
    for(let j=0;j<bays.count;j++){
      bays.getMatrixAt(j,m);
      window.makeEmpty();
      for(let i=0;i<attributes.position.count;i++){
        v.fromBufferAttribute(attributes.position,i);
        assert.ok(boundingSphere.containsPoint(v));
        window.expandByPoint(v.applyMatrix4(m));
      }
      assert.ok(window.max.z< -94);
      assert.ok(spans.every(r=>!r.intersectsBox(window)));
    }
    view.position.set(-54,2.1,-91.13);
    view.lookAt(-54,2.3,-95.48);
    arches.cull(view);
    assert.ok(bays.count>0&&bays.count<6);
    arches.draw(7,.81,.86);
    assert.equal(bays.material.uniforms.wet.value,.86);
    assert.equal(bays.material.uniforms.night.value,.81);
    view.position.set(-54,2,-60);
    view.lookAt(0,2,0);
    arches.cull(view);
    assert.equal(bays.count,0);
  }
});

test('la navette passe devant le phare et les écluses sans toucher les appuis',()=>{
  const {walls}=setup(false);
  const bank=walls.filter(b=>b.min.y<3.86&&b.max.y> -1.99&&Math.abs(b.min.x)>50);
  // Stern to overhanging prow, plus room for pitch and roll. Cover a
  // complete revolution even on the slowest of the six routes.
  const craft=new T.Box3(new T.Vector3(-1.74,-.99,-5),new T.Vector3(1.74,4.48,5.4));
  const transform=new T.Matrix4(),local=new T.Box3(),world=new T.Box3(),v=new T.Vector3();
  for(let i=0;i<510;i++)for(const p of taxiPoses(i*.1)){
    transform.makeRotationY(p.yaw).setPosition(p.x,-1.24,p.z).scale(v.setScalar(p.scale));
    world.copy(craft).applyMatrix4(transform);
    transform.invert();
    for(const b of bank){
      if(!world.intersectsBox(b))continue;
      if(craft.intersectsBox(local.copy(b).applyMatrix4(transform)))assert.fail(JSON.stringify({p,b}));
    }
  }
});

test('les six illustrations du dépôt et les 18 sceaux sont visibles sur les deux berges',()=>{
  const {scene,street,walls}=setup(true);
  assert.deepEqual(shoreImages.slice(0,6),valleys.map(v=>v.src));
  assert.equal(shoreImages.length,10);
  assert.ok(shoreImages.every(src=>src&& !src.includes('://')));
  const panels=fieldPanels;
  const lamps=scene.getObjectByName('Vallées · progression des six Terrains');
  const eye=new T.Vector3(54,2,-33),aim=new T.Vector3(),rgb=new T.Color();
  assert.equal(lamps.count,panels.length*3);
  for(let i=0;i<valleys.length;i++)assert.equal(panels.filter(o=>o.i===i).length,2);
  for(let i=0;i<=degrees.length;i++){
    street(1,eye,0,degrees.slice(0,i));
    for(let j=0;j<lamps.count;j++){
      const {i:k}=panels[Math.floor(j/3)];
      lamps.getColorAt(j,rgb);
      assert.equal(rgb.getHex(),3*k+j%3<i?0xffde88:0x274159);
    }
  }
  const jets=[];
  canalJets((x,z,d)=>{
    jets.push({x,z,d});
    for(const q of panels)assert.ok(Math.hypot(q.x-x,q.z-z)>2.24);
  });
  assert.equal(jets.length,40);
  for(const phone of [false,true])for(let i=0;i<=100;i++){
    riverCamera({scene:1,u:i/100},phone,eye,aim);
    const hit=walls.find(w=>w.distanceToPoint(eye)<.15);
    if(hit)assert.fail(JSON.stringify({eye,hit}));
    assert.ok(eye.y<5&&eye.distanceTo(aim)>3);
  }
  street(0,new T.Vector3(0,0,0),0,degrees);
  assert.equal(lamps.visible,false);
});

test('les 18 vitrines démarrent le trajet vers le bon Terrain, même avec priorité au monorail',()=>{
  const scene=new T.Scene(),state=freshCircuit(),ray=new T.Ray();
  const stage=valleyStage({scene,eco:true,add(){},addLabel(){},exhibits:[]});
  const names=JSON.parse(readFileSync(new URL('../src/ui/JapaneseCardNames.json',import.meta.url)));
  const select=(x,z,target,place)=>{
    ray.origin.set(x,1.69,z);
    ray.direction.subVectors(target,ray.origin).normalize();
    state.spot={x,z};
    const choice=stage.pick(ray,state.spot);
    assert.equal(choice,place);
    const trip=planJourney(state,choice,'train');
    assert.equal(trip.mode,'foot');
    assert.equal(trip.reason,'valley');
    assert.deepEqual(trip.end,place.stand);
    const legs=trip.walks[0];
    for(let i=1;i<legs.length;i++)assert.ok(streetSegment(legs[i-1],legs[i]));
  };
  assert.equal(fieldExhibits.length,6);
  for(const [i,{place,x,y,z,width,height,art}] of fieldExhibits.entries()){
    assert.equal(fieldNames[i],names[place.id][0]);
    assert.equal(art,`/environments/field-art/${place.id}.jpg`);
    const bytes=readFileSync(new URL('../public'+art,import.meta.url));
    assert.equal(bytes.readUInt16BE(),0xffd8);
    assert.ok(bytes.byteLength>9000);
    for(const dir of sides){
      select(x,-91.52,new T.Vector3(x+width*.47*dir,y+height*.48*dir,z),place);
    }
    ray.direction.set(0,0,-1);
    assert.notEqual(stage.pick(ray,state.spot),place);
  }
  assert.equal(fieldPanels.length,12);
  for(const {x,z,i,yaw,front} of fieldPanels){
    const spot=Math.sign(x)*54,s=Math.sin(yaw),c=Math.cos(yaw);
    select(spot,z+1.013,new T.Vector3(x+s*front,2.846,z+c*front),valleys[i]);
    select(spot,z+1.210,new T.Vector3(x+s*.022,1.21,z+c*.022),valleys[i]);
  }
});

test('les six cartes projetées répondent au geste, à la pluie et aux vraies victoires',()=>{
  const scene=new T.Scene(),state=freshCircuit(),ray=new T.Ray(),tint=new T.Color();
  const stage=valleyStage({scene,eco:true,add(){},addLabel(){},exhibits:[]});
  const eye=ray.origin;
  for(const place of valleys){
    const root=scene.getObjectByName(place.title+' · Terrain');
    const [panel,trim]=root.children,u=panel.material.uniforms;
    const land=scene.getObjectByName((place.x>0?'Basin · ':'Drift · ')+place.title);
    state.spot={x:place.x,z:-60.12};
    eye.set(place.x+3.2,1.67,-59.4);
    stage.draw(0,eye,.76,'walk',null,state,null,'rain');
    assert.ok(root.visible);
    assert.equal(u.solved.value,0);
    assert.equal(u.time.value,0);
    assert.equal(land.material.uniforms.wet.value,1);
    assert.equal(u.beam.value,root.position.y-2.113);
    assert.ok(u.beam.value>3.5);
    const select=(x,y)=>{
      const point=new T.Vector3(x,y,0).applyEuler(root.rotation).add(root.position);
      ray.direction.subVectors(point,eye).normalize();
      return stage.pick(ray,state.spot);
    };
    for(const d of sides){
      assert.equal(select(1.194*d,-1.778*d),place);
      assert.notEqual(select(1.872*d,.145),place);
    }
    stage.draw(3,eye,0,'combat',place,state,null,'after');
    assert.equal(root.visible,false);
    assert.notEqual(select(0,0),place);
    assert.equal(land.material.uniforms.wet.value,.86);
    const version=trim.instanceColor.version;
    for(const id of place.steps){
      state.seals.push(id);
      stage.draw(4,eye,0,'versus',place,state);
      assert.equal(trim.instanceColor.version,version);
    }
    stage.draw(7,eye,0,'walk',null,state);
    assert.equal(land.material.uniforms.wet.value,0);
    assert.equal(u.time.value,7);
    assert.equal(u.solved.value,1);
    for(let i=11;i<14;i++){
      trim.getColorAt(i,tint);
      assert.equal(tint.getHex(),0xffdd85);
    }
    for(const [x,y,z] of [[place.x,44,-60],[place.x,2,-72],[place.x,3,-23]]){
      stage.draw(3,eye.set(x,y,z),0,'walk',null,state);
      assert.equal(root.visible,false);
      assert.notEqual(select(0,0),place);
    }
  }
});

test('les six vitrines de l’aqueduc restent derrière la rambarde et reprennent les sceaux à la visite',()=>{
  const scene=new T.Scene();
  const add=(shape,x,y,z,w,h,d)=>{
    assert.equal(shape,'box');
    assert.ok(z-d/2> -88.6);
    assert.ok(valleys.every(v=>Math.abs(x-v.x)-w/2>3));
  };
  const draw=fieldGallery({scene,eco:false,add,exhibits:[]});
  const lights=scene.getObjectByName('Aqueduc · progression des six Terrains');
  const eye=new T.Vector3(54,2.3,-91.45),tint=new T.Color();
  assert.equal(lights.count,degrees.length);
  draw(eye,[]);
  const before=lights.instanceColor.version;
  for(const z of [-71,-57,-32,-12,0,20])draw(eye.setZ(z),degrees);
  assert.equal(lights.visible,false);
  assert.equal(lights.instanceColor.version,before);
  for(let i=1;i<=degrees.length;i++){
    draw(eye.setZ(-91.45),degrees.slice(0,i));
    assert.equal(lights.visible,true);
    for(let n=0;n<degrees.length;n++){
      lights.getColorAt(n,tint);
      assert.equal(tint.getHex(),n<i?0xffde88:0x274159);
    }
  }
});

test('les deux victoires locales allument chaque instrument dans les deux sens de visite',()=>{
  const {scene,state,bridges}=setup(false);
  const eye=new T.Vector3(),v=new T.Vector3();
  for(const site of terraces){
    eye.set(site.x,3.39,site.z+6);
    const o=scene.getObjectByName(site.title),{wins}=o.material.uniforms;
    const floor=scene.getObjectByName(site.title+' · rose des vents');
    assert.ok(floor.position.y<.03&&floor.geometry.index.count<=68*3);
    assert.equal(floor.material.uniforms.wins,wins);
    const [a,b]=outposts.filter(r=>r.district===site.district);
    function result(r,winner){state.history.push({id:encounterId(r,state.deck),winner});}
    result(a,'opponent');
    bridges.draw(0,eye,.86);
    assert.deepEqual(wins.value.toArray(),[0,0]);
    result(b,'player');
    bridges.draw(3,eye,.86,'rain');
    assert.deepEqual(wins.value.toArray(),[0,1]);
    assert.equal(floor.material.uniforms.wet.value,1);
    result(a,'player');
    bridges.draw(5,eye,.86);
    assert.deepEqual(wins.value.toArray(),[1,1]);
    assert.equal(floor.material.uniforms.wet.value,0);
    const ray=new T.Ray(eye,v.subVectors(o.position,eye).normalize());
    assert.equal(bridges.pick(ray,site),site);
    // At its lowest point, the entire spinning device clears pedestrians.
    bridges.draw(1.5*Math.PI/.73,eye,.86);
    assert.ok(o.position.y-o.geometry.boundingSphere.radius>2.2);
    const points=o.geometry.attributes.position;
    for(let i=0;i<points.count;i++){
      assert.ok(o.geometry.boundingSphere.containsPoint(v.fromBufferAttribute(points,i)));
    }
  }
});
test('quais · de la pluie à l’abri des quais, du viaduc, de la halle et de la verrière',()=>{
  const {scene,routes,state}=setup(false);
  for(const s of sides){
    for(const x of [54*s,120*s]){
      for(const z of [-18.04,-13.1,-11,0,16.9])assert.equal(sheltered({x,z}),false);
      for(const z of [-17.6,-15,-13.6]){
        assert.ok(sheltered({x,z}));
        assert.ok(sheltered({x,z,y:1.72}));
        assert.ok(!sheltered({x,z,y:9.41}));
      }
    }
    for(const z of [-28.19,-24.33,-20.71])assert.ok(sheltered({x:54*s,z}));
    for(const z of [-28.64,-19.94])assert.ok(!sheltered({x:54*s,z}));
    for(const z of [18.38,24,28.46])assert.ok(sheltered({x:120*s,z}));
    assert.ok(!sheltered({x:120*s,z:24,y:12}));
  }
  state.spot={x:120,z:24};
  const glass=scene.getObjectByName('Verrière · vitrage et pluie');
  for(const [climate,val] of [['clear',0],['rain',1],['after',.56],['clear',0]]){
    const eye=new T.Vector3(120,1.67,22);
    routes.draw({eye,aim:new T.Vector3(),camera:new T.PerspectiveCamera(),view:'walk',t:3,elapsed:1,climate});
    assert.ok(glass.visible);
    assert.equal(glass.material.uniforms.wet.value,val);
  }
});

test('les trois roues de la presse conservent leur engrènement sans glissement',()=>{
  const [x,y,n]=wheels[0];
  for(const [u,v,teeth,offset,speed] of wheels.slice(1)){
    assert.equal(speed*teeth,-n);
    assert.ok(Math.abs(Math.hypot(u-x,v-y)-.08625*(n+teeth))<1e-6);
    const angle=Math.atan2(v-y,u-x);
    for(const t of [0,.5,1.72,10,101]){
      const phase=n*(angle-t)+teeth*(angle+Math.PI-offset-speed*t);
      assert.ok(Math.abs(Math.cos(phase)+1)<1e-6);
    }
  }
});

test('billet, médaille, herbier et prisme · consulter les deux faces sans déplacer le joueur',()=>{
  for(const reduced of [true,false]){
    const {state,routes,scene}=setup(reduced);
    const control={},captured={},camera=new T.PerspectiveCamera(57,reduced?.49:1.76);
    const eye=new T.Vector3(),aim=new T.Vector3(),hero={root:new T.Group()};
    let saves=0,visual=true;
    const ui=createTransitUI({
      state,reduced,has3D:()=>visual,button:id=>id,face(){},save(){saves++;},
      layer:{querySelector:selector=>selector==='[data-city=souvenir-turn]'?control:null},
      show:(view,html,focus)=>Object.assign(captured,{view,html,focus})
    });
    assert.equal(ui.command('souvenir-turn'),false);
    for(const place of districts.flatMap(d=>d.sites)){
      const spot={x:place.x,z:place.z};
      state.spot={...spot};
      ui.interact(place);
      const {view,focus,html}=captured;
      assert.equal(view,'site');
      assert.match(html,/souvenir-turn/);
      assert.equal(focus.reverse,false);
      const marker=scene.getObjectByName('souvenir-'+place.id);
      function angle(t){
        routes.draw({eye,aim,camera,hero,view,focus,t,elapsed:t});
        const centre=marker.position;
        const facing=Math.atan2(eye.x-centre.x,eye.z-centre.z);
        return marker.rotation.y-facing;
      }
      const front=angle(0);
      assert.ok(ui.command('souvenir-turn'));
      assert.equal(focus.reverse,true);
      assert.equal(control.textContent,'Voir la face');
      const start=angle(.06);
      if(reduced)assert.ok(Math.abs(start-front-Math.PI)<1e-6);
      else assert.ok(start>front&&start<front+Math.PI);
      const back=angle(1.15);
      assert.ok(Math.abs(back-front-Math.PI)<.33);
      assert.ok(ui.command('souvenir-turn'));
      assert.equal(control.textContent,'Voir le revers');
      assert.ok(Math.abs(angle(2.26)-front)<.33);
      assert.equal(place.reverse,undefined);
      assert.deepEqual(spot,state.spot);
      ui.interact(place);
      assert.equal(captured.focus.reverse,false);
      visual=false;
      ui.interact(place);
      assert.doesNotMatch(captured.html,/souvenir-turn/);
      assert.equal(ui.command('souvenir-turn'),false);
      visual=true;
    }
    assert.equal(state.discoveries.length,4);
    assert.equal(saves,4);
  }
});
