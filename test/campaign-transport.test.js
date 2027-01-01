import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cloudVolume,cloudLayer } from '../src/ui/CampaignAtmosphere.js';
import { frameTransport } from '../src/ui/CampaignTransport.js';
import { readCinema,cinemaPanel,cinemaOptions,cinemaKey } from '../src/ui/CampaignCinema.js';

test('cloud density varies on all axes, including across tile boundaries, with a CPU cache and isolated GPU handles',()=>{
  for(const ultra of [true,false]){
    const map=cloudVolume(ultra),next=cloudVolume(ultra);
    const {width:n,height,depth,data}=map.image;
    assert.ok(map.isData3DTexture);
    assert.equal(n,ultra?48:32);
    assert.equal(n,height);
    assert.equal(n,depth);
    assert.equal(data.byteLength,n**3);
    assert.equal(data,next.image.data);
    assert.notEqual(map,next);
    assert.deepEqual([map.wrapS,map.wrapT,map.wrapR],[T.RepeatWrapping,T.RepeatWrapping,T.RepeatWrapping]);
    const cloudy=data.reduce((s,v)=>s+Number(v>139),0);
    assert.ok(cloudy>.13*n**3&&cloudy<.49*n**3);
    for(const stride of [1,n,n*n]){
      let inside=0,seam=0;
      for(let i=0;i<data.length;i++){
        if(Math.floor(i/stride)%n===n-1)seam+=Math.abs(data[i]-data[i-(n-1)*stride]);
        else inside+=Math.abs(data[i]-data[i+stride]);
      }
      assert.ok(seam>0&&inside>0);
      assert.ok(seam*(n-1)<inside*1.6);
    }
    map.dispose();next.dispose();
  }
});

test('Eco never allocates a volume, adaptive budgets fall back then recover without allocating again',()=>{
  for(const options of [{eco:true},{ultra:true},{}]){
    const mat=new T.ShaderMaterial();
    const update=cloudLayer(mat,options);
    if(options.eco){
      assert.equal(update,null);
      assert.equal(mat.uniforms.cloudField,undefined);
      continue;
    }
    const {cloudField,cloudSteps}=mat.uniforms;
    const texture=cloudField.value;
    let disposed=0;
    texture.addEventListener('dispose',()=>disposed++);
    for(const [pressure,active,n] of [[0,true,options.ultra?12:6],[1,true,4],[2,true,0],[0,false,0],[0,true,options.ultra?12:6]]){
      update(pressure,active);
      assert.equal(cloudSteps.value,n);
      assert.equal(texture,cloudField.value);
    }
    mat.dispose();
    assert.equal(disposed,1);
  }
});

test('world-space reprojection follows real camera motion at every ratio and drops history on a reset, cut, pause or discontinuity',()=>{
  const sun=new T.Vector3(1,.7,.1).normalize();
  for(const [w,h] of [[320,844],[844,390],[1920,1080]]){
    const lens=new T.PerspectiveCamera(65,w/h,.082,460);
    lens.setViewOffset(w,h,0,.135*h,w,h);
    lens.position.set(1,2.4,6);
    const time=frameTransport();
    const u=time.uniforms;
    function frame(motion='walk',dt=1/60){
      lens.updateMatrixWorld(true);
      time.update(lens,sun,.18,false,{motion,dt});
      return u.exposureFraction.value;
    }
    assert.equal(frame(),0);
    const world=new T.Vector3(-.25,1.8,-1);
    const previous=world.clone().project(lens);
    lens.position.x+=.12;
    lens.rotation.y+=.05;
    assert.ok(frame()>0&&u.exposureFraction.value<=.52);
    const recovered=world.clone().project(lens).applyMatrix4(u.pastClip.value);
    assert.ok(recovered.distanceTo(previous)<1e-12);
    assert.equal(frame(),0);
    lens.position.x+=.54;
    assert.equal(frame('talk'),0);
    lens.position.x+=4;
    assert.equal(frame('talk'),0);
    lens.rotation.y+=.44;
    assert.equal(frame('talk'),0);
    for(const t of [0,.28,-1,Infinity,NaN]){
      lens.rotation.x+=.06;
      assert.equal(frame('walk',t),0);
      lens.rotation.x+=.04;
      assert.equal(frame('walk'),0);
    }
    lens.rotation.y+=.05;
    time.reset();
    assert.equal(frame(),0);
    lens.rotation.y+=.046;
    assert.equal(frame(null),0);
    assert.equal(u.fogLight.value,0);
    assert.equal(u.reflectLight.value,0);
  }
});

test('volumetric lighting samples the current shadow map, including a moved key light, and drops a stale map',()=>{
  const lens=new T.PerspectiveCamera(45,1.5,.1,176);
  lens.position.set(18,9,13);
  lens.lookAt(1,1,-1);
  lens.updateMatrixWorld();
  const light=new T.DirectionalLight();
  const frame=frameTransport();
  const u=frame.uniforms;
  light.castShadow=true;
  const sun=new T.Vector3(.75,.31,.41).normalize();
  frame.update(lens,sun,0,false,{light});
  assert.equal(u.fogLight.value,0);
  light.shadow.map=new T.WebGLRenderTarget(128,128);
  for(const x of [3,-4,12]){
    light.position.set(x,5,8);
    light.updateMatrixWorld();
    light.shadow.updateMatrices(light);
    frame.update(lens,sun,.16,false,{light,bounce:true});
    const p=new T.Vector3(1,2,-3);
    const direct=p.clone().applyMatrix4(light.shadow.matrix);
    const projected=p.applyMatrix4(lens.matrixWorldInverse).applyMatrix4(u.shadowFromView.value);
    assert.ok(projected.distanceTo(direct)<1e-10);
    assert.equal(u.occluders.value,light.shadow.map.texture);
    assert.ok(u.fogLight.value>.8);
    assert.equal(u.reflectLight.value,1);
  }
  for(const cloud of [0,.16,.5,.75,1]){
    frame.update(lens,sun,.5,cloud,{light});
    assert.ok(Math.abs(u.fogLight.value-.72*(1-.34*cloud))<1e-8);
  }
  light.castShadow=false;
  frame.update(lens,sun,1,true,{light,bounce:false});
  assert.equal(u.occluders.value,null);
  assert.equal(u.fogLight.value,0);
  assert.equal(u.reflectLight.value,0);
  light.shadow.dispose();
});

test('film options are sanitized and stay separate from saves and GPU measurements',()=>{
  const defaults={clouds:true,rays:true,bounce:true,blur:true,look:'story'};
  assert.deepEqual(readCinema({get localStorage(){throw new Error('restricted');}}),defaults);
  assert.deepEqual(readCinema({localStorage:{getItem:key=>{assert.equal(key,cinemaKey);return '[]';}}}),defaults);
  assert.deepEqual(cinemaOptions({look:'__proto__',clouds:0,blur:'false',id:'invalid'}),defaults);
  assert.deepEqual(cinemaOptions({look:'warm',rays:false,blur:false}),{...defaults,look:'warm',rays:false,blur:false});
  const html=cinemaPanel(defaults,true);
  assert.equal((html.match(/data-cinema=/g)||[]).length,8);
  assert.match(html,/data-cinema="blur" [^>]+disabled/);
  assert.doesNotMatch(cinemaPanel(defaults,false),/disabled/);
});
