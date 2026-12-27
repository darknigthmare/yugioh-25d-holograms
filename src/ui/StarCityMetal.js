import * as T from 'three';

// A tile is stamped once. Its pigments, roughness and normal all follow
// the same seams, rivets and abrasion, even across a texture wrap.
export function pavingMaterial(eco) {
  const size=eco?64:128, count=size*size;
  const albedo=new Uint8Array(4*count),rough=new Uint8Array(4*count);
  const height=new Float32Array(count);
  let seed=5;
  const grain=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(let y=0;y<size;y++){
    const brush=grain()*7;
    for(let x=0;x<size;x++){
      const i=x+y*size;
      const u=(Math.min(x,size-1-x)+.5)/size,v=(Math.min(y,size-1-y)+.5)/size;
      const edge=Math.min(u,v,(u+v-.096)*.707);
      const bolt=Math.hypot(u-.106,v-.106);
      const stamped=T.MathUtils.smoothstep(edge,.012,.038);
      const seam=1-T.MathUtils.smoothstep(Math.abs(edge-.059),.002,.013);
      const stud=1-T.MathUtils.smoothstep(bolt,.014,.025);
      const scratch=brush+12*grain();
      height[i]=.5*stamped-.23*seam+.29*stud+scratch*.002;
      const c=Math.min(255,173+55*stamped-41*seam+27*stud+scratch);
      albedo.set([c,c,c,255],4*i);
      const r=174-54*stamped+61*seam-52*stud+scratch*2;
      rough.set([r,r,r,255],4*i);
    }
  }
  function map(data) {
    const tex=new T.DataTexture(data,size,size);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.generateMipmaps=true;
    tex.anisotropy=eco?1:4;
    tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  const material=eco?new T.MeshLambertMaterial({map:map(albedo)}):
    new T.MeshStandardMaterial({map:map(albedo),metalness:.27,roughness:.55});
  material.map.colorSpace=T.SRGBColorSpace;
  if(!eco) {
    const normal=new Uint8Array(count*4);
    const sample=(x,y)=>height[(x+size)%size+((y+size)%size)*size];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const dx=sample(x-1,y)-sample(x+1,y),dy=sample(x,y-1)-sample(x,y+1);
      const m=127/Math.hypot(dx,dy,1);
      normal.set([128+m*dx,128+m*dy,128+m,255],4*(x+y*size));
    }
    material.roughness=1;
    material.roughnessMap=map(rough);
    material.normalMap=map(normal);
  }
  return material;
}
