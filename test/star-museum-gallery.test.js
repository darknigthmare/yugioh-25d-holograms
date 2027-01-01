import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { venues,start,cityRoute,distance,gate,loadouts,playableDecks } from '../src/content/StarCircuit.js';
import { accessible,streetSegment } from '../src/content/StarWalkways.js';
import { museumStone } from '../src/content/StarMuseum.js';
import { posters } from '../src/content/StarPosters.js';
import { cafeFloor,clockScreen } from '../src/content/StarClockSquare.js';
import { cafeClip } from '../src/ui/StarClockCafe.js';
import { museumGallery,museumCamera } from '../src/ui/StarMuseum.js';
import { sceneBytes } from '../src/ui/StarCityProfile.js';

const {x,z,stand}=museumStone;
const V=(x,y,z)=>new T.Vector3(x,y,z);

function setup(eco){
  const scene=new T.Scene(),signs=[];
  const noise=new T.Texture();
  const gallery=museumGallery({scene,eco,noise,addLabel:(...args)=>signs.push(args)});
  const [stone,cases,glass]=scene.children;
  scene.updateMatrixWorld(true);
  return {scene,signs,gallery,stone,cases,glass,noise};
}

test('la stèle est joignable depuis le Centre et depuis le Duel sans emprunter le mur',()=>{
  const entry=gate(museumStone);
  assert.deepEqual(entry,stand);
  assert.ok(!accessible(museumStone)&&accessible(stand));
  assert.ok(distance(stand,museumStone)<3.15);
  for(const point of [start,gate(venues[3]),{x:-18.66,z:1.75},{x:-20,z:6.4}]){
    let p=point;
    const steps=cityRoute(p,entry);
    assert.ok(steps.length);
    for(const q of steps){
      assert.ok(streetSegment(p,q));
      p=q;
    }
    assert.ok(distance(p,entry)<1e-6);
  }
  const {gallery}=setup(true);
  const towards=(ox,oy)=>new T.Ray(V(ox,oy,stand.z),V(0,0,-1));
  for(const offset of [-2,-1,0,1,2])assert.equal(gallery.pick(towards(x+offset,3.713),stand),museumStone);
  assert.equal(gallery.pick(towards(x,.35),stand),museumStone);
  assert.equal(gallery.pick(towards(x+3.03,1.8),stand),undefined);
  assert.equal(gallery.pick(towards(x,5.6),stand),undefined);
  assert.equal(gallery.pick(towards(x,3.1),start),undefined);
  assert.equal(gallery.pick(new T.Ray(V(x,2.2,-6.8),V(0,0,1)),stand),undefined);
});

test('la stèle, les quatre niches et les vitrines restent derrière les deux limites du sol',()=>{
  const tri=new T.Triangle();
  for(const eco of [true,false]){
    const {scene,stone,glass,signs}=setup(eco);
    const inner=new T.Box3(V(-28.5,.05,-6.4),V(-19,6.42,6.4));
    assert.equal(scene.children.length,3);
    assert.ok(!stone.material.transparent&&glass.material.transparent&&!glass.material.depthWrite);
    let faces=0;
    for(const mesh of scene.children){
      const {attributes:{position},index}=mesh.geometry;
      assert.equal(mesh.geometry.groups.length,0);
      faces+=index.count/3;
      for(let i=0;i<index.count;i+=3){
        tri.a.fromBufferAttribute(position,index.getX(i)).applyMatrix4(mesh.matrixWorld);
        tri.b.fromBufferAttribute(position,index.getX(i+1)).applyMatrix4(mesh.matrixWorld);
        tri.c.fromBufferAttribute(position,index.getX(i+2)).applyMatrix4(mesh.matrixWorld);
        assert.ok(tri.getArea()>1e-8);
        assert.ok(!inner.intersectsTriangle(tri));
      }
    }
    assert.ok(faces<(eco?5150:6830));
    assert.ok(sceneBytes(scene)<(eco?252:335)*1024);
    assert.ok(signs.every(([a,b,c])=>!inner.containsPoint(V(a,b,c))));
    assert.ok(signs.some(a=>a[5]===museumStone.title.toUpperCase()));
    const {opponent}=playableDecks('city-3-'+loadouts[0][0]);
    for(const i of [0,3]){
      const {card}=posters[i];
      assert.ok(opponent.mainDeck.some(c=>c.id===card.id));
      assert.ok(signs.some(a=>a[5]===card.name.toUpperCase()));
    }
  }
});

test('le relief réutilise le bruit du ciel et une seule carte de profondeur, calculée à la première visite',()=>{
  for(const eco of [true,false]){
    const {gallery,stone,cases,glass,noise}=setup(eco);
    const {uniforms}=stone.material,eye=V(x,1.66,stand.z);
    gallery.draw(0,start,0,'walk');
    assert.ok(!stone.visible&&!cases.visible&&!glass.visible);
    assert.equal(uniforms.carving.value,null);
    gallery.draw(1,eye,.19,'walk');
    assert.ok(stone.visible&&cases.visible&&glass.visible);
    const depth=uniforms.carving.value;
    assert.equal(uniforms.minerals.value,noise);
    assert.equal(stone.material.carving,depth);
    assert.equal(depth.format,T.RedFormat);
    assert.equal(depth.image.data.byteLength,eco?65536:262144);
    assert.ok(new Set(depth.image.data).size>90);
    gallery.draw(1.2,V(-7,1.66,-3),0,'walk');
    assert.ok(!stone.visible&&cases.visible&&glass.visible);
    gallery.draw(1.4,V(-7,1.66,3),0,'walk');
    assert.ok(stone.visible&&!cases.visible&&!glass.visible);
    gallery.draw(1.6,V(-1,1.66,0),0,'walk');
    assert.ok(!stone.visible&&!cases.visible&&!glass.visible);
    for(let i=0;i<13;i++)for(let j=0;j<=16;j++){
      const position=V(-18.78+i*.847,1.69,(j-8)*.425);
      gallery.draw(1.7,position,0,'walk');
      for(const [mesh,side] of [[stone,-1],[cases,1]]){
        if(mesh.visible)continue;
        // A hidden corner must still be behind the actual entrance pier.
        for(const target of [-27.91,-19.58]){
          const a=Math.max(0,(position.x+18.28)/(position.x-target));
          assert.ok(Math.abs((1-a)*position.z+a*side*6.42)>3.74);
        }
      }
    }
    gallery.draw(2,eye,1,'museum');
    assert.ok(stone.visible&&!cases.visible&&!glass.visible);
    assert.equal(uniforms.night.value,1);
    gallery.draw(3,start,.2,'walk');
    gallery.draw(4,eye,0,'walk');
    assert.equal(uniforms.carving.value,depth);
    assert.equal(uniforms.night.value,0);
  }
});

function inspect(camera,panel){
  const mobile=camera.aspect<.85;
  const w=camera.aspect*1000,h=1000;
  const aim=V(0,0,0);
  museumCamera(camera.position,aim,mobile,{panel,detail:panel>=0},camera.aspect);
  camera.lookAt(aim);
  camera.setViewOffset(w,h,mobile?0:w*.176,mobile?h*.18:0,w,h);
  camera.updateMatrixWorld();
}

test('les quatre cadrages réservent la place du texte en paysage et en portrait',()=>{
  const {gallery}=setup(true);
  // Limits of the glyphs, independently of the camera settings.
  const subjects=[[-2.542,2.542,.688,5.356],[-1.884,-.074,2.919,4.319],
    [-1.871,1.871,1.097,5.009],[.117,1.829,2.901,4.317]];
  for(const aspect of [.4,.46,.59,.79,.84,.85,1.12,1.78,2.21,3.24]){
    const mobile=aspect<.85;
    const camera=new T.PerspectiveCamera(aspect<.84?65:57,aspect,.075,335);
    for(const panel of [-1,0,1,2]){
      inspect(camera,panel);
      assert.ok(accessible(camera.position));
      gallery.clip(camera,'museum');
      const [l,r,b,t]=subjects[panel+1];
      for(const dx of [l,r])for(const y of [b,t]){
        const v=V(x+dx,y,z+.085).project(camera);
        const u=(v.x+1)*.5,h=(1-v.y)*.5;
        assert.ok(v.z<1&&v.z>-.99);
        assert.ok(u>.001&&u<(mobile?.999:.632));
        assert.ok(h>.001&&h<(mobile?.628:.997));
      }
      gallery.clip(camera,'talk');
      assert.equal(camera.far,335);
    }
  }
});

test('le musée rend la caméra au café, au Duel et au photographe sans couper le portail',()=>{
  for(const eco of [true,false]){
    const {gallery}=setup(eco),cafe=cafeClip(eco);
    const camera=new T.PerspectiveCamera(57,1.71,.075,335);
    const original=camera.projectionMatrix.clone();
    const update=view=>{cafe(camera,view);gallery.clip(camera,view);};
    for(const mode of ['walk','photo','combat','table']){
      inspect(camera,-1);
      update('museum');
      assert.ok(camera.far>5&&camera.far<8);
      camera.clearViewOffset();
      if(mode==='walk')camera.lookAt(-17.7,3,0);
      update(mode);
      assert.equal(camera.far,335);
      assert.deepEqual(camera.projectionMatrix,original);
      camera.position.set(cafeFloor.right-.2,1.69,clockScreen.z);
      camera.lookAt(camera.position.clone().add(V(-1,0,0)));
      update('walk');
      assert.equal(camera.far,eco?13.7:335);
      // Direct cuts in both directions must not keep the previous room's
      // far plane. A walk facing away from the door is clipped only in Eco.
      inspect(camera,-1);
      update('walk');
      if(eco)assert.ok(camera.far>5&&camera.far<8);
      else assert.equal(camera.far,335);
      camera.clearViewOffset();
      camera.position.set(cafeFloor.right-.2,1.69,clockScreen.z);
      camera.lookAt(camera.position.clone().add(V(-1,0,0)));
      update('walk');
      assert.equal(camera.far,eco?13.7:335);
    }
    inspect(camera,-1);
    camera.lookAt(-17.7,3,0);
    update('museum');
    assert.equal(camera.far,335);
    camera.clearViewOffset();
    update('walk');
    assert.deepEqual(camera.projectionMatrix,original);
  }
});
