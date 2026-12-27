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

export function campaignResources(renderer,scene,mirror,sky){
  const canvas=renderer.domElement;
  let closed=false;
  function release(final){
    mirror?.dispose();
    sky?.dispose();
    const geometries=new Set(),materials=new Set(),textures=new Set();
    // LOD changes can leave every instance in a batch hidden.
    scene.traverse(o=>{
      if(o.isInstancedMesh||o.isLight)o.dispose?.();
      if(o.isLight&&o.shadow)o.shadow.map=o.shadow.mapPass=null;
      if(o.geometry)geometries.add(o.geometry);
      if(Array.isArray(o.material))for(const m of o.material)materials.add(m);
      else if(o.material)materials.add(o.material);
    });
    for(const g of geometries)g.dispose();
    for(const m of materials){
      for(const value of Object.values(m)){
        if(value?.isTexture&&!value.isRenderTargetTexture)textures.add(value);
      }
      m.dispose();
    }
    for(const texture of textures){
      if(final){
        pending.get(texture)?.();
        pending.delete(texture);
        if(texture.isCanvasTexture)texture.image.width=texture.image.height=1;
      }
      texture.dispose();
    }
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
