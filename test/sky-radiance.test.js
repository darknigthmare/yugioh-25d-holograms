import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { radianceMap,skyLight } from '../src/ui/SkyRadiance.js';

const noon=new T.Vector3(0,1,0);
const {fromHalfFloat}=T.DataUtils;

test('fronts dim reflections progressively and noon neutralises the coastal sunset',()=>{
  const {image,refresh}=radianceMap(false);
  const top=j=>fromHalfFloat(image.image.data[(16*336+48)*4+j]);
  const energy=cover=>{
    assert.ok(refresh(noon,0,cover,false,true,1));
    return top(0);
  };
  assert.ok(refresh(noon,0,false,false,true,0));
  const dawn=top(2);
  const clear=energy(0);
  assert.ok(top(2)>dawn);
  const half=energy(.5);
  assert.ok(!refresh(noon,0,.501,false,true,.999));
  const rain=energy(1);
  assert.ok(rain<half&&half<clear&&half>(rain+clear)*.48&&half<(rain+clear)*.52);
  image.dispose();
});

test('all padded HDR faces are linear, finite and packed according to the renderer CubeUV layout',()=>{
  for(const ultra of [false,true]){
    const {image,refresh}=radianceMap(ultra);
    const n=ultra?64:32;
    const {width,height,data}=image.image;
    assert.equal(width,336);
    assert.equal(height,4*n);
    assert.equal(data.byteLength,336*1024*(ultra?2:1));
    assert.equal(image.type,T.HalfFloatType);
    assert.equal(image.colorSpace,T.LinearSRGBColorSpace);
    assert.equal(image.mapping,T.CubeUVReflectionMapping);
    assert.equal(image.generateMipmaps,false);
    assert.ok(refresh(noon,0));
    const read=(x,y,j=0)=>fromHalfFloat(data[4*(y*width+x)+j]);
    let peak=Infinity;
    for(let mip=Math.log2(n);mip>=-2;mip--){
      const side=2**Math.max(mip,4);
      const ox=48*Math.max(0,4-mip),oy=4*(n-side);
      for(let x=0;x<3*side;x++)for(let y=0;y<2*side;y++){
        for(let c=0;c<3;c++){
          const v=read(ox+x,oy+y,c);
          assert.ok(v>=0&&Number.isFinite(v));
        }
        assert.equal(read(ox+x,oy+y,3),1);
      }
      const top=read(ox+1.5*side,oy+.5*side);
      if(!Number.isFinite(peak))assert.ok(top>16);
      assert.ok(top<peak);
      assert.ok(read(ox+1.5*side,oy+1.5*side)<top);
      peak=top;
    }
    const before=image.version;
    assert.equal(refresh(noon,.002),false);
    assert.equal(refresh(new T.Vector3(.001,2,.002),0),false);
    assert.equal(image.version,before);
    const clear=read(1.5*n,.5*n);
    assert.ok(refresh(noon,0,true));
    assert.ok(read(1.5*n,.5*n)<clear*.25);
    assert.ok(refresh(noon,0,false,true));
    assert.ok(refresh(noon,0,false,true,true));
    image.dispose();
  }
});

test('lighting is inherited by new PBR objects, with no overrides of authored maps or external scene changes',()=>{
  const canvas=new EventTarget();
  const scene=new T.Scene(),map=new T.Texture();
  scene.environmentIntensity=.64;
  scene.background=new T.Color(0x463421);
  const a=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({envMap:map}));
  scene.add(a);
  assert.equal(skyLight(scene,{eco:true}),null);
  const bank=skyLight(scene,{canvas});
  const b=new T.Mesh(a.geometry,new T.MeshPhysicalMaterial());
  scene.add(b);
  assert.equal(skyLight(scene),null);
  assert.ok(bank.update(noon,.5));
  assert.equal(scene.environment,bank.image);
  assert.equal(a.material.envMap,map);
  assert.equal(b.material.envMap,null);
  assert.equal(scene.background.getHex(),0x463421);
  let count=0;
  bank.image.addEventListener('dispose',()=>count++);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(count,1);
  assert.ok(bank.update(noon,1));
  assert.equal(scene.environment,bank.image);
  bank.dispose();
  bank.dispose();
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(count,2);
  assert.equal(scene.environment,null);
  assert.equal(scene.environmentIntensity,.64);
  const again=skyLight(scene);
  scene.environment=map;
  scene.environmentIntensity=1.4;
  again.dispose();
  assert.equal(scene.environment,map);
  assert.equal(scene.environmentIntensity,1.4);
});
