import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { depthControls,focusPoint,depthFrame } from '../src/ui/CampaignDepth.js';
import { campaignLens } from '../src/ui/CampaignLens.js';

test('a portrait focus point follows CSS offsets, DPR and the inverted texture coordinates',()=>{
  const rect={left:23,top:117,width:390,height:844};
  assert.deepEqual(focusPoint(-1,1800,rect),{x:0,y:1});
  assert.deepEqual(focusPoint(456,32,rect),{x:1,y:0});
  const spot=focusPoint(120.5,750,rect);
  assert.deepEqual(spot,{x:.25,y:.75});
  const uniforms={frustum:{value:new T.Vector4()},focal:{value:new T.Vector4()},spot:{value:new T.Vector2()}};
  for(const [w,h] of [[390,844],[1280,720],[3024,1240]]){
    const lens=new T.PerspectiveCamera(59,w/h,.082,460);
    lens.setViewOffset(w,h,0,.129*h,w,h);
    lens.zoom=1.36;
    lens.updateProjectionMatrix();
    depthControls(lens,{point:spot,aperture:.013},uniforms);
    assert.deepEqual(uniforms.spot.value.toArray(),[.25,.25]);
    assert.deepEqual(uniforms.focal.value.toArray(),[0,.013,.24,1]);
    const [range,far,near,width]=uniforms.frustum.value.toArray();
    assert.equal(width,.5*lens.projectionMatrix.elements[5]);
    for(const z of [.082,.19,1,2.38,4,34,132,459,460]){
      const depth=.5+.5*new T.Vector3(0,0,-z).project(lens).z;
      const decoded=range/(far*(1-depth)+near*depth);
      assert.ok(Math.abs(decoded-z)<1e-8);
    }
    depthControls(lens,{distance:3,aperture:.014,tolerance:.42},uniforms);
    assert.deepEqual(uniforms.focal.value.toArray(),[3,.014,.42,0]);
    assert.deepEqual(uniforms.spot.value.toArray(),[.5,.5]);
  }
});

test('MSAA respects GPU samples and bounded frame sizes, with a display colour attachment',()=>{
  for(const [width,height,samples,expected] of [[1,1,0,0],[1920,1080,8,4],[1080,2000,2,2],[1080,2001,4,0],[2520,1560,4,0]]){
    const target=depthFrame({outputColorSpace:T.SRGBColorSpace,capabilities:{maxSamples:samples}},width,height);
    assert.equal(target.samples,expected);
    assert.equal(target.texture.colorSpace,T.SRGBColorSpace);
    assert.equal(target.texture.internalFormat,'RGBA8');
    assert.equal(target.depthTexture.image.width,width);
    assert.equal(target.depthTexture.image.height,height);
    assert.equal(target.depthTexture.minFilter,T.NearestFilter);
    assert.equal(target.depthTexture.magFilter,T.NearestFilter);
    assert.equal(target.depthTexture.generateMipmaps,false);
    assert.equal(target.stencilBuffer,false);
    target.dispose();
  }
});

test('one world pass, no GPU readback, reuse, resize, context restoration, exception cleanup and fallback',()=>{
  const canvas=Object.assign(new EventTarget(),{width:1280,height:720});
  let target=null,lost=false,passes=0,world=0,reads=0,grade=null;
  const active=new Set(),released=new Set();
  const renderer={
    domElement:canvas,info:{autoReset:true},outputColorSpace:T.SRGBColorSpace,capabilities:{maxSamples:4},
    getRenderTarget:()=>target,getContext:()=>({isContextLost:()=>lost}),
    setRenderTarget(t){
      target=t;
      if(!t||active.has(t))return;
      active.add(t);
      t.addEventListener('dispose',()=>{
        assert.ok(!released.has(t));released.add(t);
      });
    },
    copyFramebufferToTexture(){reads++;},
    render(scene){
      passes++;
      if(!target)grade=scene.children[0].material;
    }
  };
  const lens=campaignLens(renderer),camera=new T.PerspectiveCamera(51,16/9,.11,390);
  const sun=new T.Vector3(0,0,-1);
  function paint(mode='portrait',options={point:{x:.5,y:.6}},fail=false){
    lens.paint(camera,sun,0,mode,false,()=>{
      world++;
      if(fail)throw Error('interrupted draw');
    },options);
  }
  paint();paint();
  assert.equal(active.size,3);
  assert.deepEqual([world,passes,reads],[2,6,0]);
  assert.equal(grade.defines.PHOTO_DEPTH,1);
  assert.ok(grade.uniforms.zMap.value.isDepthTexture);
  canvas.height=722;
  paint();assert.equal(released.size,3);
  assert.throws(()=>paint('portrait',{},true),/interrupted draw/);
  assert.equal(target,null);
  assert.equal(renderer.info.autoReset,true);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(released.size,6);
  lost=true;paint();
  lost=false;target={};paint();
  assert.notEqual(target,null);
  target=null;canvas.height=4200;paint();
  assert.deepEqual([world,passes,reads],[7,9,0]);
  canvas.height=720;paint();
  assert.equal(active.size,9);
  paint('soft',null);
  assert.equal(grade.defines.PHOTO_DEPTH,undefined);
  assert.equal(reads,1);
  paint('natural');
  assert.equal(released.size,11);
  paint();lens.dispose();lens.dispose();
  assert.equal(released.size,14);
});
