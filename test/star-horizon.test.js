import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { tidalSurface } from '../src/ui/StarHorizon.js';
import { groundLight,lightFacets,ecoFacades } from '../src/ui/StarGroundLight.js';
import { pavingMaterial } from '../src/ui/StarCityMetal.js';
import { projectLight,campaignLens } from '../src/ui/CampaignLens.js';

test('the sun projects in front of the camera only, including a framing offset',()=>{
  const c=new T.PerspectiveCamera(90,1,.1,1000),uv=new T.Vector2();
  c.position.set(105,16,-56);
  c.updateMatrixWorld();
  const sun=(x,y,z)=>projectLight(c,new T.Vector3(x,y,z),uv);
  assert.equal(sun(0,0,-1),true);
  assert.ok(uv.distanceTo(new T.Vector2(.5,.5))<1e-8);
  for(const p of [[0,0,1],[0,0,0],[1,1,0],[1.01,0,-1],[0,1.2,-1]])assert.equal(sun(...p),false);
  c.setViewOffset(640,640,160,0,640,640);
  assert.equal(sun(0,0,-1),true);
  assert.ok(uv.distanceTo(new T.Vector2(.25,.5))<1e-8);
  c.rotation.y=Math.PI;
  c.updateMatrixWorld();
  assert.equal(sun(0,0,-1),false);
  assert.equal(sun(0,0,1),true);
});

test('the camera uses two small targets and releases the three passes on resize, loss and exit',()=>{
  const canvas=Object.assign(new EventTarget(),{width:391,height:844});
  const sun=new T.Vector3(0,0,-1),camera=new T.PerspectiveCamera(60,1,.1,50);
  const watched=new Set(),released=new Set(),calls=[];
  function watch(obj){
    if(watched.has(obj))return;
    watched.add(obj);
    obj.addEventListener('dispose',()=>{assert.equal(released.has(obj),false);released.add(obj);});
  }
  let target=null,lost=false,failed=false;
  const renderer={
    domElement:canvas,info:{autoReset:true},getContext:()=>({isContextLost:()=>lost}),
    getRenderTarget:()=>target,
    setRenderTarget(t){target=t;if(t)watch(t);},
    copyFramebufferToTexture(tex){watch(tex);},
    render(scene){
      assert.equal(this.info.autoReset,false);
      const {geometry,material}=scene.children[0];
      watch(geometry);
      watch(material);
      if(failed)throw new Error('test frame');
      calls.push([target?.width,target?.height,material.uniforms.power.value,material.uniforms.intensity.value]);
    }
  };
  const l=campaignLens(renderer),paint=(mode='cinema',rain=false)=>l.paint(camera,sun,0,mode,rain);
  paint('natural');
  target={};paint();assert.ok(target);target=null;
  lost=true;paint();lost=false;
  canvas.width=5000;paint();canvas.width=391;
  assert.equal(watched.size,0);
  paint();
  assert.deepEqual(calls,[[98,211,1,1],[98,211,1,1],[undefined,undefined,1,1]]);
  assert.equal(watched.size,7);
  paint('soft',true);
  assert.equal(watched.size,7);
  assert.equal(released.size,0);
  assert.deepEqual(calls.at(-1),[undefined,undefined,0,.56]);
  for(const cloud of [.25,.52,.6,.75]){
    paint('cinema',cloud);
    assert.deepEqual(calls.at(-1),[undefined,undefined,1-cloud,1]);
  }
  assert.equal(watched.size,7);
  canvas.width=392;paint();
  assert.equal(released.size,7);
  assert.equal(renderer.info.autoReset,true);
  failed=true;
  assert.throws(()=>paint(),/test frame/);
  failed=false;
  assert.equal(target,null);
  assert.equal(renderer.info.autoReset,true);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(released.size,14);
  paint();paint('natural');
  assert.equal(released.size,21);
  paint();l.dispose();l.dispose();
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(released.size,28);
});

const foundations=[
  [0,0,19,19],[-120,0,18,18],[120,1.5,26.5,23],
  [0,34,13.65,13.4],
  ...[-60,60].map(x=>[x,20,10.12,17.2]),
  ...[-33,33].map(x=>[x,30.55,9.21,9.64]),
  ...[-94,-54,-17,17,54,94].map(x=>[x,-61.5,12.6,14.6])
];

test('baie · surface sans triangles inversés ni superposition sous les 14 quais',()=>{
  const geometry=tidalSurface(),p=geometry.attributes.position,index=geometry.index;
  assert.equal(geometry.groups.length,0);
  assert.ok(index.count>0 && index.count<=3*128);
  assert.ok(p.array.every(Number.isFinite));
  const triangle=new T.Triangle(),normal=new T.Vector3();
  let area=0;
  for(let i=0;i<index.count;i+=3){
    triangle.setFromAttributeAndIndices(p,index.getX(i),index.getX(i+1),index.getX(i+2));
    assert.ok(triangle.getNormal(normal).y>1-1e-12);
    area+=triangle.getArea();
  }
  const clipped=foundations.reduce((total,[,,w,d])=>total+(2*w-.16)*(2*d-.16),0);
  assert.ok(Math.abs(area-(336*244-clipped))<.01);
  geometry.dispose();
});

test('baie · continuité des chenaux, du pourtour des bassins et des trois embarcadères',()=>{
  const water=new T.Mesh(tidalSurface(),new T.MeshBasicMaterial());
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function wet(x,z,wanted=true){
    ray.ray.origin.set(x,5,z);
    assert.equal(ray.intersectObject(water,false).length>0,wanted,`${x}, ${z}`);
  }
  for(const [x,z,w,d] of foundations){
    wet(x,z,false);
    for(const s of [-1,1]){
      wet(x+s*(w-.2),z,false);
      wet(x,z+s*(d-.2),false);
      wet(x+s*(w-.03),z);
      wet(x,z+s*(d-.03));
    }
  }
  for(const x of [-60,0,60])wet(x,56.44);
  for(const x of [-79,-36,0,36,79])for(let z=-90;z<=-36;z++)wet(x,z);
  for(let x=-166;x<=166;x+=2)for(const z of [-132,-80,-38,55,108])wet(x,z);
  for(let z=-132;z<=108;z++)for(const x of [-166,166])wet(x,z);
  water.geometry.dispose();
  water.material.dispose();
});

test('éclairage des facettes · les lumières de la baie et les pavés partagent le même calcul en éco',()=>{
  function source(eco){
    const lib=eco?T.ShaderLib.lambert:T.ShaderLib.standard;
    return {vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{}};
  }
  const plain=source(true);
  lightFacets(plain);
  const walls=source(true);
  ecoFacades(walls);
  assert.match(walls.vertexShader,/ACESFilmicToneMapping\(facetLight\*instanceColor\)/);
  assert.match(walls.vertexShader,/sRGBTransferOETF/);
  assert.match(walls.fragmentShader,/include <fog_fragment>/);
  assert.doesNotMatch(walls.fragmentShader,/tonemapping_fragment/);
  assert.doesNotMatch(plain.vertexShader,/ACESFilmicToneMapping/);
  const eco=source(true),standard=source(false);
  for(const [shader,low] of [[eco,true],[standard,false]]){
    const mat=pavingMaterial(low);
    groundLight(low).apply(mat);
    mat.onBeforeCompile(shader);
    assert.ok(shader.uniforms.quays.value.isDataTexture);
    mat.bayLight.dispose();
    mat.dispose();
  }
  for(const shader of [plain,eco]){
    assert.match(shader.vertexShader,/getHemisphereLightIrradiance/);
    assert.match(shader.vertexShader,/directionalLights\[i\]\.direction/);
    assert.match(shader.fragmentShader,/directDiffuse=facetLight\*diffuseColor/);
    assert.doesNotMatch(shader.fragmentShader,/include <lights_fragment_/);
    assert.match(shader.fragmentShader,/include <tonemapping_fragment>/);
    assert.match(shader.fragmentShader,/include <fog_fragment>/);
  }
  assert.doesNotMatch(standard.vertexShader,/facetLight/);
  assert.match(standard.fragmentShader,/include <lights_fragment_begin>/);
});

test('the open harbour keeps both channels wet through the breakwaters and out to sea',()=>{
  const geometry=tidalSurface(true);
  assert.ok(geometry.index.count<=128*3);
  const water=new T.Mesh(geometry,new T.MeshBasicMaterial());
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const [x,s] of [[51,-1],[-58,1]])for(const offset of [-16,0,16]){
    for(let d=104;d<330;d+=.75){
      ray.ray.origin.set(x+offset,8,s*d);
      assert.ok(ray.intersectObject(water,false).length>0,'Missing water at '+ray.ray.origin.toArray());
    }
  }
  water.geometry.dispose();
  water.material.dispose();
});

test('the four ridges clear the cloud cutoff and match on both detail levels',async()=>{
  const {ridgeMap}=await import('../src/ui/StarRidges.js');
  const skyline=eco=>{
    const relief=ridgeMap(eco);
    const {width:w,height:h,data}=relief.image;
    assert.equal(relief.wrapS,T.RepeatWrapping);
    assert.ok(data.byteLength<=(eco?512:2048)*1024);
    const line=Array.from({length:w},(_,x)=>{
      let y=0;
      while(y<h&&data[(y*w+x)*4+3])y++;
      return y/h;
    });
    assert.ok(Math.min(...line)*.28>.116);
    assert.ok(Math.max(...line)<1);
    assert.ok(Math.abs(line[0]-line.at(-1))<.04);
    relief.dispose();
    return line;
  };
  const full=skyline(false),small=skyline(true);
  assert.equal(full.length,small.length*2);
  assert.ok(small.every((y,i)=>Math.abs(y-full[2*i])<.008));
});

test('northern cliffs leave the shipping channel clear and stream reusable batches only for an open view',async()=>{
  const {headlands}=await import('../src/ui/StarHeadlands.js');
  for(const eco of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.08,355);
    const draw=headlands(scene,{},eco,'');
    camera.position.set(0,2,7);
    camera.lookAt(51,43,-258);
    draw(camera,false);
    assert.equal(scene.children.length,0);
    camera.position.set(42,51,-146);
    camera.lookAt(51,43,-258);
    draw(camera,true);
    assert.equal(scene.children.length,0);
    draw(camera,false);
    const meshes=[...scene.children];
    assert.equal(meshes.length,3);
    assert.equal(new Set(meshes.map(m=>m.material)).size,1);
    assert.ok(meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<=(eco?7300:16100));
    const face=new T.Triangle();
    for(const mesh of meshes){
      const {attributes:{position},index}=mesh.geometry;
      for(let i=0;i<index.count;i+=3){
        [face.a,face.b,face.c].forEach((v,j)=>v.fromBufferAttribute(position,index.getX(i+j)));
        assert.ok(face.getArea()>1e-5);
        for(const v of [face.a,face.b,face.c]){
          assert.ok(v.z< -224&&(v.z< -370||Math.abs(v.x-51)>51));
        }
      }
    }
    camera.lookAt(42,5,0);
    draw(camera,false);
    assert.ok(meshes.every(m=>!m.visible));
    camera.lookAt(51,43,-258);
    draw(camera,false);
    assert.ok(meshes.every((m,i)=>m.visible&&m===scene.children[i]));
    for(const mesh of meshes)mesh.geometry.dispose();
    meshes[0].material.dispose();
  }
});

test('distant shores allocate only in sight, stay out of the sailing lane and release both meshes',async()=>{
  const {bayDistant}=await import('../src/ui/BayDistant.js');
  const {islands}=await import('../src/content/BeaconStory.js');
  for(const island of [false,true])for(const eco of [false,true]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,16/9,.05,480);
    const distant=bayDistant(scene,{island,eco,reduced:eco});
    const x=island?0:-55,z=island?15:54;
    camera.position.set(x,2,z);
    camera.lookAt(x,2,z-20);
    distant.draw(camera,1,0,true);
    if(!island){
      camera.position.set(6,2,-14); // the station never needs the islands
      camera.lookAt(-55,2,215);
      distant.draw(camera,1,0,true);
    }
    camera.position.set(x,2,z);
    camera.lookAt(x,2,z+20);
    distant.draw(camera,1,0,false);
    assert.equal(scene.children.length,0);
    distant.draw(camera,1,0,true);
    const [shore]=scene.children;
    assert.ok(shore.visible);
    assert.equal(shore.children.length,2);
    const [model,lights]=shore.children;
    const uniforms=model.material.uniforms;
    let bytes=0;
    for(const {geometry} of shore.children){
      bytes+=geometry.index.array.byteLength;
      for(const a of Object.values(geometry.attributes))bytes+=a.array.byteLength;
    }
    assert.ok(bytes<=(eco?120:260)*1024);
    assert.ok(model.geometry.drawRange.count<=(island?1800:3000)*3);
    assert.ok(new T.Box3().setFromObject(shore).min.z>(island?60:194));
    const lamps=lights.geometry.attributes.position;
    assert.equal(lamps.count,(island?2:islands.length)*4);
    if(!island)for(const [i,p] of islands.entries()){
      assert.equal(lamps.getX(4*i),-p.x);
      assert.ok(Math.abs(lamps.getZ(4*i)+p.z)<3);
    }
    const haze=uniforms.mist.value;
    distant.draw(camera,4,1,true,true);
    assert.equal(uniforms.t.value,eco?0:4);
    assert.ok(uniforms.mist.value>haze);
    assert.equal(uniforms.night.value,1);
    camera.position.z=island?-28:18;
    distant.draw(camera,5,0,true);
    assert.ok(shore.visible&&!lights.visible);
    assert.ok(model.geometry.drawRange.count<=(island?800:1100)*3);
    camera.lookAt(x,2,camera.position.z-20);
    distant.draw(camera,6,0,true);
    assert.ok(!shore.visible);
    let freed=0;
    for(const obj of shore.children)for(const res of [obj.geometry,obj.material]){
      res.addEventListener('dispose',()=>freed++);
    }
    distant.dispose();
    distant.dispose();
    assert.equal(freed,4);
    assert.equal(scene.children.length,0);
  }
});

test('both sea cameras see the three-island model through the entire south pass in landscape and portrait',async()=>{
  const {bayDistant}=await import('../src/ui/BayDistant.js');
  const {seaCamera}=await import('../src/content/StarSea.js');
  for(const eco of [true,false]){
    const scene=new T.Scene(),distant=bayDistant(scene,{island:false,eco,reduced:false});
    for(const aspect of [390/820,1280/720])for(const deck of [true,false]){
      const camera=new T.PerspectiveCamera(57,aspect,.05,480),aim=new T.Vector3();
      for(const x of [-81,-56,-35])for(const z of [94,108,124,145,165,169,190]){
        seaCamera(camera.position,aim,aspect,{deck,pose:{x,z,yaw:0}});
        camera.lookAt(aim);
        distant.draw(camera,6,.47,true);
        const [shore]=scene.children;
        assert.ok(shore?.visible,`No lights from ${x},${z} at ${aspect}`);
        const [model,glints]=shore.children;
        assert.ok(glints.visible);
        const triangles=model.geometry.drawRange.count/3;
        assert.ok(triangles<=(eco?1900:4100));
        if(z===169)assert.equal(model.geometry.drawRange.count,model.geometry.index.count);
        distant.draw(camera,7,.47,false);
        assert.ok(!shore.visible);
      }
    }
    distant.dispose();
  }
});

test('amber quay · both stepped markets meet the sea and leave the light visible on the bow axis',async()=>{
  const {bayDistant}=await import('../src/ui/BayDistant.js');
  for(const eco of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,16/9,.05,480);
    const distant=bayDistant(scene,{island:false,eco,reduced:true});
    camera.position.set(-55,1.39,169);
    camera.lookAt(-55,1.39,215);
    distant.draw(camera,0,0,true);
    const [shore]=scene.children;
    const [model,lamps]=shore.children;
    const g=model.geometry,{uv,position,normal}=g.attributes;
    assert.equal(g.drawRange.count,g.index.count);
    assert.ok(g.index.count/3<=(eco?1821:4081));
    assert.equal(uv.count,position.count);
    assert.ok(uv.normalized&&normal.normalized);
    assert.ok(uv.array instanceof Uint8Array&&normal.array instanceof Int8Array);
    const heights=[new Set(),new Set()];
    const below=[false,false],above=[false,false];
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
      if(Math.abs(x)<16||Math.abs(x)>23.7||z>5)continue;
      const bank=Number(x>0);
      if(z< -9){
        const height=shore.position.y+shore.scale.y*y;
        if(height< -1.05)below[bank]=true;
        if(height> -1.05)above[bank]=true;
      }
      if(y>4&&uv.getY(i)===1)heights[bank].add(y);
    }
    for(const i of [0,1])assert.ok(heights[i].size>=3&&above[i]&&below[i]);
    shore.updateMatrixWorld(true);
    const lamp=new T.Vector3().fromBufferAttribute(lamps.geometry.attributes.position,0);
    const delta=lamps.localToWorld(lamp).sub(camera.position);
    const ray=new T.Raycaster(camera.position,delta.clone().normalize(),.05,delta.length());
    assert.equal(ray.intersectObject(model).length,0);
    distant.dispose();
  }
});

test('the port adds one culled batch in the bay, keeps the launch clear and reuses uploads at rest',async()=>{
  const {bayDistant}=await import('../src/ui/BayDistant.js');
  const {seaCamera}=await import('../src/content/StarSea.js');
  for(const eco of [true,false]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,16/9,.05,480);
    const distant=bayDistant(scene,{island:false,reduced:true,eco});
    const aim=new T.Vector3(),quays=()=>scene.getObjectByName('Digues du détroit');
    camera.position.set(6,3,-14);
    camera.lookAt(-58,1,86);
    distant.draw(camera,0,0,true);
    assert.ok(!quays());
    function look(x,z,yaw,deck=false){
      seaCamera(camera.position,aim,camera.aspect,{deck,pose:{x,z,yaw}});
      camera.lookAt(aim);
      distant.draw(camera,1,0,true);
    }
    look(-58,86,0);
    const mesh=quays(),g=mesh.geometry;
    const {position,tint}=g.attributes;
    const bytes=position.array.byteLength+tint.array.byteLength+g.index.array.byteLength;
    assert.ok(bytes<=(eco?220:310)*1024);
    // Eight metres beyond the inner basin and six beyond the fairway.
    mesh.updateMatrixWorld();
    const p=new T.Vector3();
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      assert.ok(Math.abs(p.x)>=156||p.z>=107);
      assert.ok(p.x<=-85||p.x>=-31);
    }
    for(const [x,z] of [[-58,86],[-115,99],[65,97],[-79,114],[-37,162]]){
      for(const yaw of [-1.57,0,.78,1.57])for(const deck of [true,false]){
        look(x,z,yaw,deck);
        const count=g.drawRange.count;
        assert.ok(count>0&&count<=(eco?2600:3400)*3);
        assert.ok(mesh.visible&&mesh===quays());
        const version=g.index.version;
        distant.draw(camera,9,1,true,true);
        assert.equal(g.index.version,version);
        assert.equal(mesh.material.uniforms.night.value,1);
        assert.equal(mesh.material.uniforms.rain.value,1);
      }
    }
    look(-58,86,Math.PI,true);
    assert.ok(!mesh.visible);
    look(65,97,0);
    assert.ok(mesh.visible);
    camera.position.set(6,3,-14);
    distant.draw(camera,10,0,true);
    assert.ok(!mesh.visible);
    let freed=0;
    for(const resource of [mesh.material,g])resource.addEventListener('dispose',()=>freed++);
    distant.dispose();
    assert.equal(freed,2);
    assert.equal(scene.children.length,0);
  }
});
