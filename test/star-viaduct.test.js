import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { vehiclePose,cityTraffic,cityViaduct } from '../src/ui/StarViaduct.js';
import { skyline } from '../src/ui/StarDowntown.js';
import { followCab } from '../src/ui/StarCityRoutes.js';
import { railStops,transitDuration } from '../src/content/StarTransit.js';
import { expressTrain } from '../src/ui/StarRailService.js';

test('traffic keeps a full car length free on all four lanes, across loops and a rewound clock',()=>{
  let shortest=Infinity;
  for(let i=-96;i<360;i++){
    const t=i*.093;
    for(let j=0;j<24;j++){
      const p=vehiclePose(t,j),q=vehiclePose(t+.01,j);
      assert.ok(Math.abs(p.x)>=25.31&&Math.abs(p.x)<=103.25);
      assert.ok(Math.abs(p.z+24.33)>1.7&&Math.abs(p.z+24.33)<1.9);
      assert.ok(Math.abs(p.y-6.699)<1e-5);
      if(Math.abs(q.x-p.x)<1)assert.ok((q.x-p.x)*Math.cos(p.yaw)>.09);
      for(let k=0;k<j;k++){
        const a=vehiclePose(t,k);
        if(a.z!==p.z)continue;
        shortest=Math.min(shortest,Math.abs(a.x-p.x));
      }
    }
  }
  assert.ok(shortest>9.15,shortest);
});

test('one traffic batch on both banks, and no new draw calls looking away',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(88,2,.1,355);
    const update=cityTraffic(scene,eco),cars=scene.children[0];
    assert.equal(scene.children.length,1);
    assert.ok(cars.isInstancedMesh);
    const sun=new T.Vector3(1,1,1).normalize();
    function visible(x,y,z,look){
      camera.position.set(x,y,z);
      camera.lookAt(x,y,look);
      camera.updateMatrixWorld();
      update(9.4,camera,sun,1);
      return cars.visible?cars.count:0;
    }
    assert.equal(visible(0,8,38,0),24);
    assert.equal(visible(-80,8,-11,-19),12);
    assert.equal(visible(80,8,-11,-19),12);
    assert.equal(visible(0,8,0,11),0);
    const box=new T.Box3().setFromBufferAttribute(cars.geometry.attributes.position);
    assert.ok(Math.abs(box.min.y+.039)<.001);
    assert.ok(box.max.z<=1&&box.min.z>=-1);
    assert.ok(cars.geometry.index.count/3<=(eco?500:1100));
    assert.ok(cars.geometry.attributes.normal.array.every(Number.isFinite));
  }
});

test('the viaduct leaves the railway tunnel clear and all roofs fit the same draw',()=>{
  for(const eco of [true,false]){
    const scene=new T.Scene();
    cityViaduct((shape,x,y,z,w,h,d)=>{
      assert.equal(shape,'box');
      assert.ok(w>0&&h>0&&d>0);
      assert.ok(z+d*.5< -19);
    },eco);
    const update=skyline(scene,eco);
    const [city]=scene.children;
    assert.equal(scene.children.length,1);
    assert.ok(city.geometry.index.count<55000);
    const p=city.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
      assert.ok([x,y,z].every(Number.isFinite));
      if(x<100&&z>=-18&&z<=-13.69)assert.ok(y<5||y>12);
    }
    const sun=new T.Vector3(1,1,1).normalize();
    update(.55,true,sun);
    const u=city.material.uniforms;
    assert.ok(u.sun.value.equals(sun));
    assert.equal(u.wet.value,1);
    assert.equal(u.dusk.value,.55);
  }
});

test('on each of the 20 express trips, the central signs and tower backs stay clear of both camera rails',()=>{
  // The rear faces of the sign frames end at z=-12.80. Roof overhang
  // on the shop blocks ends at -13.64. Track and stations run at -16.
  const barriers=[];
  for(const sign of [-1,1]){
    for(const [x,w,z] of [[18.29,.52,-12.80],[23.38,4.465,-13.64]]){
      barriers.push(new T.Box3(new T.Vector3(sign*x-w,5.2,z),new T.Vector3(sign*x+w,20,-7.41)));
    }
  }
  const eye=new T.Vector3(),aim=new T.Vector3();
  const link=new T.Line3(eye,aim),ray=new T.Ray(),hit=new T.Vector3();
  for(let from=0;from<railStops.length;from++)for(let to=0;to<railStops.length;to++){
    if(from===to)continue;
    for(let j=0;j<=360;j++){
      const u=j/360,ride=expressTrain({from,to},u*transitDuration);
      for(const phone of [false,true]){
        followCab(ride,u,phone,eye,aim);
        assert.ok(link.distance()>2.9);
        ray.origin.copy(eye);
        link.delta(ray.direction).normalize();
        for(const box of barriers){
          assert.ok(!box.containsPoint(eye)&&(!ray.intersectBox(box,hit)||eye.distanceTo(hit)>link.distance()),
            JSON.stringify({from,to,j,phone,eye,aim,box}));
        }
      }
    }
  }
});
