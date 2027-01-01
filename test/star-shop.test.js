import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PRODUCTS, packagePrint } from '../src/sealed/Products.js';
import { getLocalCardImagePath } from '../src/LocalCardImagePaths.js';
import { shelfLayout, shopBounds,shopPoint,shopHeight,shopEntrance,nearestShelf,shopStep,
  approachShelf,staff,services,door } from '../src/content/StarShop.js';
import { pickShelf,shelfCamera } from '../src/ui/StarShopRoom.js';
import { storefronts,stores,shopPortal } from '../src/ui/StarStores.js';

const goods=shelfLayout(PRODUCTS);
const entries=[...goods,...services,staff,door];
const center=item=>new T.Vector3(item.x,item.y+shopHeight,item.z);
const eye=new T.Vector3(),aim=new T.Vector3();
const idle=new Set();

test('seven cases hold all 50 products and two local print series with no overlap',()=>{
  assert.equal(goods.length,50);
  assert.equal(new Set(goods.map(item=>item.product.kind)).size,8);
  assert.deepEqual(new Set(goods.map(item=>item.product)),new Set(PRODUCTS));
  for(const item of goods){
    assert.equal(goods[item.index],item);
    const {w,h,d,x,y,z,angle}=item;
    assert.ok(w>0&&h>0&&d>0&&y-h/2>.25);
    for(const mode of ['classic','standard']){
      const print=packagePrint(item.product,mode);
      assert.ok(getLocalCardImagePath(print.artworkId,'cropped'),item.id);
      assert.equal(print.id,item.id);
    }
    for(const other of entries){
      if(other.angle!==angle||item===other)continue;
      if(Math.abs(y-other.y)>(h+other.h)*.5)continue;
      const gap=Math.hypot(x-other.x,z-other.z)-(w+other.w)*.5;
      assert.ok(gap>=.09,item.id+' vs '+other.id+' '+gap);
    }
  }
});

test('both entrances lead to every product, service, attendant and exit by keyboard or touch',()=>{
  for(const from of ['art','packs'])for(const item of entries){
    const p=shopEntrance(from);
    p.aim={...approachShelf(item),item};
    for(let i=0;p.aim&&i<640;i++){
      shopStep(p,.016,.016,idle,null,false);
      assert.ok(Math.abs(p.x)<=shopBounds.x&&Math.abs(p.z)<=shopBounds.z);
    }
    assert.equal(p.aim,null);
    assert.equal(p.selection,item);
    assert.equal(p.yaw,item.angle);
    assert.ok(Math.hypot(p.x-item.x,p.z-item.z)<2.78);
    for(const first of [true,false]){
      p.first=first;
      for(const aspect of [.4,.48,1,1.235,1.78,2.4]){
        shelfCamera(p,eye,aim,aspect);
        const camera=new T.PerspectiveCamera(aspect<.85?77:67,aspect,.08,355);
        camera.position.copy(eye);
        camera.lookAt(aim);
        camera.updateMatrixWorld();
        assert.ok(Math.abs(eye.x)<7.96&&eye.z<6.26&&eye.z> -6.31,item.id);
        const mark=center(item).project(camera);
        assert.ok(Math.abs(mark.x)<.8&&Math.abs(mark.y)<.8&&Math.abs(mark.z)<1,item.id);
        const ray=new T.Raycaster();
        ray.setFromCamera(mark,camera);
        assert.equal(pickShelf(ray.ray,entries),item);
      }
    }
    // Looking directly at a shelf should pick the chosen row without a mouse.
    p.pitch=(1.732-item.y)/Math.hypot(p.x-item.x,p.z-item.z);
    assert.equal(nearestShelf(p,entries),item);
  }
});

test('showcases clear the text on phones and wide displays, using the same optical centre',()=>{
  for(const aspect of [.4,.475,1,1.18,1.6,1.9,2.4]){
    for(const item of [...goods,...services]){
      shelfCamera({showcase:item},eye,aim,aspect);
      const camera=new T.PerspectiveCamera(48,aspect,.08,355);
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const p=center(item).project(camera);
      for(const sign of [-.5,.5]){
        const v=center(item).addScaledVector(new T.Vector3(Math.cos(item.angle)*item.w,item.h,-Math.sin(item.angle)*item.w),sign).project(camera);
        assert.ok(Math.abs(v.x)<.99&&Math.abs(v.y)<.99);
        assert.ok(aspect>=1.15?v.x<.012:v.y>.04,item.id);
      }
      const ray=new T.Raycaster();
      ray.setFromCamera(p,camera);
      assert.equal(pickShelf(ray.ray,entries),item);
    }
  }
});

test('a floor tap or steering input stops at the counters and never leaks into the city',()=>{
  const p=shopEntrance();
  p.aim=shopPoint(100,-100);
  for(let i=0;i<200;i++)shopStep(p,.1,.1,idle,null,true);
  assert.equal(p.aim,null);
  assert.deepEqual({x:p.x,z:p.z},{x:shopBounds.x,z:-shopBounds.z});
  p.aim={...approachShelf(staff),item:staff};
  shopStep(p,.08,.08,new Set(['s','q']),null,true);
  assert.equal(p.aim,null);
  assert.equal(p.selection,null);
  assert.ok(p.x<shopBounds.x&&p.z> -shopBounds.z);
  const ray=new T.Ray(new T.Vector3(0,shopHeight+1.6,0),new T.Vector3(0,-1,0));
  assert.deepEqual(pickShelf(ray,entries),{x:0,z:0});
  ray.direction.y=1;
  assert.equal(pickShelf(ray,entries),null);
  assert.equal(p.walk.phase,0);
});
test('the street entrance takes priority only on the door and opens smoothly in reach',()=>{
  const {x,z,stand}=shopPortal;
  for(const eco of [true,false]){
    const pick=storefronts(new T.Scene(),()=>{},()=>{},eco,[]);
    for(const delta of [-.7,-.3,0,.7]){
      const ray=new T.Ray(new T.Vector3(x+delta,1.52,stand.z),new T.Vector3(0,0,1));
      assert.equal(pick(ray,stand),shopPortal);
      assert.equal(pick(ray,{x,z:26}),undefined);
    }
    assert.ok(shopPortal.upstairs);
    assert.equal(pick(new T.Ray(new T.Vector3(x-.95,1.6,stand.z),new T.Vector3(0,0,1)),stand),stores[2]);
    assert.equal(pick.update(stores[2].stand,stand,'walk',.3,0,false),0);
    const opened=pick.update(stand,stand,'walk',.107,1,false);
    assert.ok(opened>.5&&opened<1);
    assert.ok(pick.update(stand,stand,'walk',.107,0,false)>opened);
    assert.equal(pick.update(stand,stand,'shop',0,0,true),0);
    assert.equal(pick.update(stand,stand,'walk',0,0,true),1);
  }
});
