import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { islands,posts,walkable,pier } from '../src/content/BeaconStory.js';
import { islandShot } from '../src/ui/CampaignTable.js';
import { coastalTowns } from '../src/ui/BeaconIsles.js';
import { wharves,balustrade,passengerLanding } from '../src/ui/BeaconWharves.js';
import { courtSurfaces,rearOffset } from '../src/ui/BeaconCourts.js';
import { leafSpray } from '../src/ui/BeaconFoliage.js';

test('the 12 enamel stations, tower walls and pennants share one UV atlas and stay clear of all Duel cameras',()=>{
  const buildings=[];
  coastalTowns({add(){},label(){},eco:false,obstacles:[],buildings});
  assert.deepEqual([...new Set(buildings.map(b=>b.region))],[0,1,2]);
  const mesh=courtSurfaces(buildings);
  const {position,uv,normal}=mesh.attributes;
  assert.equal(uv.count,position.count);
  assert.equal(normal.count,position.count);
  assert.ok(uv.array.every(v=>v>0&&v<1));
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(normal.array.every(Number.isFinite));
  assert.ok(mesh.index.count/3<2000);
  const centre=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3();
  for(const p of posts){
    islandShot(islands[p.region],p,eye,target);
    let centreFound=false;
    for(let i=0;i<position.count;i++){
      centre.fromBufferAttribute(position,i);
      if(Math.hypot(p.x-centre.x,p.z-centre.z)<1e-4&&Math.abs(centre.y-.127)<1e-4){
        centreFound=true;
        assert.ok(normal.getY(i)>.99);
      }
      assert.ok(centre.distanceTo(eye)>1.5);
      if(centre.y>.16&&centre.y<2.17)assert.ok(!walkable(centre));
    }
    assert.ok(centreFound,p.id);
  }
  for(const [i,{x,z}] of islands.entries()){
    const reach=1.145*(1.15+i*.17);
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10;
      for(const d of [-1,1]){
        assert.ok(!walkable({x:x+6*d+reach*Math.sin(a),z:z-rearOffset+reach*Math.cos(a)}));
      }
    }
  }
});

test('all moorings leave the shore walkable and the passenger channel five metres wide',()=>{
  assert.ok(walkable(pier));
  for(const eco of [true,false]){
    let count=0;
    const signs=[],obstacles=[];
    function add(shape,color,x,y,z,w,h,d,az=0,tilt=0,roll=0){
      assert.ok([x,y,z,w,h,d,az,tilt,roll,color].every(Number.isFinite));
      const half=shape==='box'?.5:1;
      const vertical=['box','pillar','cone'].includes(shape)?.5:1;
      const rotation=new T.Euler(tilt,az,roll,'YXZ');
      for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1]){
        const v=new T.Vector3(a*w*half,b*h*vertical,c*d*half).applyEuler(rotation);
        if(z+v.z>=17.9)assert.ok(Math.abs(x+v.x)>=2.5,shape+' '+[x,y,z,w,h,d]);
        if(y+v.y<.04||y+v.y>2.17)continue;
        assert.ok(!walkable({x:x+v.x,z:z+v.z}),shape+' '+[x,y,z,w,h,d]);
      }
      count++;
    }
    wharves(add,eco);
    passengerLanding(add,(...args)=>signs.push(args),eco,obstacles);
    balustrade(add,eco);
    assert.ok(count<1100);
    const [sx,y,z,,height,title,,angle]=signs[0];
    assert.equal(title,'LA CITÉ DES DIX ÉTOILES');
    assert.equal(angle,Math.PI);
    assert.equal(sx,pier.x);
    assert.ok(z>pier.z&&y-height/2>4.5);
    assert.equal(signs[1][5],islands[0].title.toUpperCase());
    assert.equal(obstacles.length,2);
    assert.ok(obstacles.every(p=>Math.abs(p.x)-p.r>1.5));
  }
});

test('folded foliage stores the lit tips in a single ten-triangle instance',()=>{
  const leaf=leafSpray();
  const {position,color,normal}=leaf.attributes;
  assert.equal(position.count,30);
  assert.equal(color.count,position.count);
  assert.equal(normal.count,position.count);
  assert.ok(normal.array.every(Number.isFinite));
  assert.ok(color.array.some(v=>v>1));
  assert.ok(color.array.some(v=>v<1));
});
