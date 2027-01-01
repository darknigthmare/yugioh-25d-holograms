import { Vector2 } from 'three';

// Three normally clears renderer.info immediately after the shadow pass.
// Reset once before it, then let the lens accumulate its own passes. A
// successful reflection already propagated the same transforms down the
// world tree and updated this frame's shadow map. All excluded objects
// were still part of that propagation.
export function renderWorld(renderer,scene,camera,mirror){
  const {info}=renderer,reset=info.autoReset,update=scene.matrixWorldAutoUpdate;
  const shared=mirror?.metrics.shadows&&renderer.shadowMap;
  const automatic=shared?.autoUpdate;
  try{
    if(mirror?.metrics.width>0)scene.matrixWorldAutoUpdate=false;
    if(shared)shared.autoUpdate=shared.needsUpdate=false;
    info.autoReset=false;
    info.reset();
    renderer.render(scene,camera);
  }finally{
    if(shared)shared.autoUpdate=automatic;
    info.autoReset=reset;
    scene.matrixWorldAutoUpdate=update;
  }
}

// setPixelRatio also resizes the old viewport. In particular a shrinking
// adaptive viewport can briefly allocate a full-size, high-DPI framebuffer.
export function sizeBuffer(renderer,w,h,ratio){
  const size=renderer.getSize(new Vector2());
  if(size.x!==w||size.y!==h||renderer.getPixelRatio()!==ratio)
    renderer.setDrawingBufferSize(w,h,ratio);
}

// Images still decoding must survive GPU loss. Cancel them only on exit.
const pending=new WeakMap();
export function onExhibitClose(texture,cancel){
  pending.set(texture,cancel);
}

// A room may clone a tower or borrow a billboard. Walk hidden meshes as
// well as visible ones, and follow shader samplers when checking ownership.
function resources(root,scoped){
  const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
  const objects=[];
  const protectedMaps=new Set();
  function sampler(value,protect=false){
    if(value?.isTexture&&!value.isRenderTargetTexture){
      textures.add(value);
      if(protect||scoped&&value.userData?.sharedCampaignResource)protectedMaps.add(value);
    }else if(Array.isArray(value))for(const element of value)sampler(element,protect);
  }
  root.traverse(o=>{
    if(o.isInstancedMesh||o.isLight)objects.push(o);
    if(o.isSkinnedMesh)skeletons.add(o.skeleton);
    if(o.geometry)geometries.add(o.geometry);
    if(Array.isArray(o.material))for(const m of o.material)materials.add(m);
    else if(o.material)materials.add(o.material);
  });
  for(const material of materials){
    const shared=scoped&&material.userData?.sharedCampaignResource;
    for(const value of Object.values(material))if(value?.isTexture)sampler(value,shared);
    // At whole-scene shutdown the sky and renderer release their own
    // samplers. A local eviction must check whether they are borrowed.
    if(scoped&&material.uniforms)for(const u of Object.values(material.uniforms))sampler(u?.value,shared);
  }
  if(scoped){sampler(root.background);sampler(root.environment);}
  return {objects,geometries,materials,textures,skeletons,protectedMaps};
}

function releaseTree(root,final,scene){
  const local=resources(root,!!scene),keep=scene&&resources(scene,true);
  if(!scene&&!final&&root.environment?.userData?.sharedCampaignResource)
    local.textures.add(root.environment);
  const shared=r=>scene&&r.userData?.sharedCampaignResource;
  for(const o of local.objects){
    if(shared(o))continue;
    o.dispose?.();
    if(o.isLight&&o.shadow)o.shadow.map=o.shadow.mapPass=null;
  }
  // The three resolution levels share the same bone texture.
  for(const key of ['skeletons','geometries','materials'])for(const r of local[key])
    if(!shared(r)&&!keep?.[key].has(r))r.dispose();
  const retained=keep&&new Set([...keep.textures,...local.protectedMaps].map(t=>t.image));
  for(const texture of local.textures){
    if(local.protectedMaps.has(texture)||keep?.textures.has(texture))continue;
    if(final){
      pending.get(texture)?.();
      pending.delete(texture);
      if(texture.isCanvasTexture&&!retained?.has(texture.image))texture.image.width=texture.image.height=1;
    }
    texture.dispose();
  }
}

export function releaseDistrict(scene,root){
  root.removeFromParent();
  releaseTree(root,true,scene);
}

// Approximate graphics storage for eviction. Count an atlas once even if
// several panels use it. Exposed byte lengths, unlike driver VRAM, can be
// compared deterministically across devices and after a context restore.
export function districtBytes(root){
  const {objects,geometries,textures,protectedMaps}=resources(root,true);
  const buffers=new Set(),images=new Set();
  function add(attribute){
    const array=attribute?.array??attribute?.data?.array;
    if(array?.buffer)buffers.add(array.buffer);
  }
  for(const g of geometries)if(!g.userData?.sharedCampaignResource){
    for(const attr of Object.values(g.attributes))add(attr);
    add(g.index);
  }
  for(const mesh of objects){
    add(mesh.instanceMatrix);
    add(mesh.instanceColor);
  }
  let bytes=0;
  for(const buffer of buffers)bytes+=buffer.byteLength;
  for(const texture of textures){
    if(protectedMaps.has(texture))continue;
    const image=texture.image;
    if(!image?.width||!image.height||images.has(image))continue;
    images.add(image);
    bytes+=image.data?.byteLength??image.width*image.height*4;
  }
  return bytes;
}

export function campaignResources(renderer,scene,mirror,sky){
  const canvas=renderer.domElement;
  let closed=false;
  function release(final){
    mirror?.dispose();
    sky?.dispose();
    releaseTree(scene,final);
  }
  // Three installs a fresh set of GPU resource listeners after a restore.
  // Remove the previous set before their WebGL handles become foreign.
  const lost=()=>release(false);
  canvas.addEventListener('webglcontextlost',lost);
  return ()=>{
    if(closed)return;
    closed=true;
    canvas.removeEventListener('webglcontextlost',lost);
    release(true);
    renderer.dispose();
    if(!renderer.getContext().isContextLost())renderer.forceContextLoss();
  };
}
