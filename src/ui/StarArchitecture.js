import * as T from 'three';

// The pavement has a solid plinth underneath. Only its top face catches
// light. Keep the original box's UVs, footprint and top altitude.
export function pavingFace(){
  return new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,.5,0);
}

// A single draw per geometry/material across all districts. Keep immutable
// source matrices and compact the visible instances into the GPU buffer.
// Adjacent items stay contiguous when the camera moves slightly.
export function architecture(scene,geometry,lit,matte,paving,lamps,lighting,finishSurface,probes) {
  const groups=new Map(), dummy=new T.Object3D();
  function add(shape,x,y,z,w,h,d,color,angle=0,light=false,tilt=0,mark=null) {
    if(!mark)probes?.add(x,y,z,w,h,d,angle,color,light,shape!=='box'&&shape!=='tile');
    const size=Math.max(w,h,d);
    if(!light)lighting?.base(shape,x,y,z,w,h,d,angle,tilt);
    if(light&&y>.94&&y<15&&(
      shape==='star'||(shape==='orb'||shape==='rock')&&size>.105||
      shape==='box'&&Math.min(w,h,d)>.12&&size<.92
    )){
      const radius=Math.min(3.1,.89+3*size);
      lamps.point(x,y,z,color,radius);
      lighting?.bulb(x,y,z,color,radius);
    }
    if(shape==='orb'&&size<.15)shape='rock';
    if(shape==='tube'&&Math.max(w,d)<.67)shape='column';
    const arena=!light&&shape==='tube'&&y<.07&&h<.055&&w>2;
    const key=shape+(light?'*':arena?' mat':'');
    if(!groups.has(key))groups.set(key,{shape,light,arena,list:[]});
    dummy.position.set(x,y,z);
    dummy.rotation.set(tilt,angle,0,'YXZ');
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    // The projected detail budget is more generous for lit panels and
    // structural spans. A world-space radius keeps long rails in view.
    const radius=(shape==='box'||shape==='tile'?.5:1)*Math.hypot(w,h,d);
    const range=shape==='tile'?92:Math.min(181,29+size*(light?71:46));
    const shade=!light&&shape!=='tile'&&h>.19&&size>.43;
    groups.get(key).list.push({x,y,z,shade,radius,range,mark,matrix:dummy.matrix.clone(),color:new T.Color(color)});
  }

  function finish() {
    const batches=[];
    for(const {shape,light,arena,list} of groups.values()){
      const rubber=arena&&matte.isMeshStandardMaterial?new T.MeshStandardMaterial({roughness:.91,metalness:.025}):null;
      if(rubber)finishSurface?.(rubber,'rubber');
      if(rubber)probes?.apply(rubber);
      batches.push({list,geometry:geometry[shape],material:light?lit:shape==='tile'?paving:rubber||matte,
        name:'City · '+shape+(light?' · illuminated':''),receiveShadow:!light});
    }
    groups.clear();
    probes?.build();
    return visibleBatches(scene,batches);
  }
  return {add,finish};
}

// Furniture, paving and waterfront towers do not move. Group by block once
// at load time. Each sphere encloses the *entire* objects, including spans
// over water, so rejecting it can never remove part of a bridge or a shadow.
function partition(list){
  if(list.length<=80)return {items:list,cells:[{end:list.length}]};
  const map=new Map();
  for(const item of list){
    const key=Math.floor(item.x/12)+':'+Math.floor(item.z/12);
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(item);
  }
  const items=[],cells=[],point=new T.Vector3(),box=new T.Box3();
  for(const block of map.values()){
    box.makeEmpty();
    for(const {x,y,z} of block)box.expandByPoint(point.set(x,y,z));
    const center=box.getCenter(new T.Vector3());
    let radius=0,range=0,shade=false;
    for(const item of block){
      radius=Math.max(radius,point.set(item.x,item.y,item.z).distanceTo(center)+item.radius);
      range=Math.max(range,item.range);
      shade||=item.shade;
      items.push(item);
    }
    cells.push({end:items.length,bound:new T.Sphere(center,radius),range,shade});
  }
  return {items,cells};
}

// The GPU buffers grow with the number in sight, not the total number of
// objects on the map. WebGL cannot resize a live attribute. Dispose only
// the two old instance attributes before replacing them on the same mesh.
// Geometry, materials, transforms and scene references stay valid.
function fitInstances(mesh,required,limit){
  const capacity=mesh.instanceMatrix.count;
  if(required<=capacity)return;
  let next=capacity;
  while(next<required)next=Math.min(limit,Math.ceil(next*1.5));
  mesh.dispose();
  for(const key of ['instanceMatrix','instanceColor']){
    const old=mesh[key],array=new Float32Array(next*old.itemSize);
    array.set(old.array);
    mesh[key]=new T.InstancedBufferAttribute(array,old.itemSize).setUsage(T.DynamicDrawUsage);
  }
}

// Both campaigns use world coordinates. Frustum culling the complete mesh
// misses off-screen instances because the mesh spans the entire map.
export function visibleBatches(scene,groups) {
  const batches=groups.filter(group=>group.list.length).map(({geometry,material,name,receiveShadow=false,list,renderOrder=0})=>{
    const mesh=new T.InstancedMesh(geometry,material,Math.min(list.length,128));
    mesh.name=name;
    mesh.renderOrder=renderOrder;
    mesh.receiveShadow=receiveShadow;
    mesh.castShadow=list.some(item=>item.shade);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,list[0].color);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    scene.add(mesh);
    const {items,cells}=partition(list);
    // Store just the 12 affine coefficients and the colour. Once the
    // constructor returns, the thousands of Matrix4s and Color objects
    // used to author the world can be collected.
    const packed=new Float32Array(items.length*15);
    const bounds=new Float64Array(items.length*5);
    const flags=new Uint8Array(items.length),marks=new Int32Array(items.length);
    for(let i=0;i<items.length;i++){
      const {x,y,z,shade,range,radius,mark,matrix,color}=items[i];
      const k=i*5,m=i*15,e=matrix.elements;
      bounds[k]=x;bounds[k+1]=y;bounds[k+2]=z;bounds[k+3]=radius;bounds[k+4]=range;
      flags[i]=shade?1:0;
      marks[i]=mark??-1;
      for(let j=0;j<4;j++){
        packed[m+j*3]=e[j*4];
        packed[m+j*3+1]=e[j*4+1];
        packed[m+j*3+2]=e[j*4+2];
      }
      color.toArray(packed,m+12);
    }
    return {mesh,cells,bounds,flags,marks,packed,previous:new Int32Array(items.length).fill(-1)};
  });
  const frustum=new T.Frustum(), vp=new T.Matrix4(), sphere=new T.Sphere();
  const prior=new T.Matrix4(),priorEye=new T.Vector3();
  let priorLevel=-1,priorShadows,priorCourt;
  function draw(camera,shadows,level=0,coveredCourt=-1){
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const eye=camera.position;
    if(priorLevel===level&&priorShadows===shadows&&priorCourt===coveredCourt&&priorEye.equals(eye)&&prior.equals(vp))return;
    priorCourt=coveredCourt;
    priorLevel=level;
    priorShadows=shadows;
    priorEye.copy(eye);
    prior.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    const budget=1-.12*level;
    for(const {mesh,cells,bounds,flags,marks,packed,previous} of batches){
      let n=0,first=Infinity,last=-1,i=0;
      for(const {end,bound,range,shade} of cells){
        if(bound){
          const d=bound.center.distanceToSquared(eye);
          if(d>(range*budget+bound.radius)**2||!frustum.intersectsSphere(bound)&&
            !(shadows&&shade&&d<(21+bound.radius)**2)){
            i=end;
            continue;
          }
        }
        for(;i<end;i++){
          if(coveredCourt>=0&&marks[i]===coveredCourt)continue;
          const k=i*5,radius=bounds[k+3],range=bounds[k+4];
          const p=sphere.center.set(bounds[k],bounds[k+1],bounds[k+2]);
          const distanceSq=p.distanceToSquared(eye);
          if(distanceSq>(range*budget+radius)**2)continue;
          sphere.radius=radius;
          if(!frustum.intersectsSphere(sphere)&&
            !(shadows&&flags[i]&&distanceSq<(21+radius)**2))continue;
          if(previous[n]!==i){
            previous[n]=i;
            if(first===Infinity)first=n;
            last=n;
          }
          n++;
        }
      }
      mesh.count=n;
      mesh.visible=n>0;
      if(last<0)continue;
      fitInstances(mesh,n,previous.length);
      const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array;
      for(let j=first;j<=last;j++){
        const k=previous[j]*15,v=j*16;
        for(let l=0;l<4;l++){
          matrices[v+l*4]=packed[k+l*3];
          matrices[v+l*4+1]=packed[k+l*3+1];
          matrices[v+l*4+2]=packed[k+l*3+2];
        }
        matrices[v+15]=1;
        colors[j*3]=packed[k+12];
        colors[j*3+1]=packed[k+13];
        colors[j*3+2]=packed[k+14];
      }
      for(const buffer of [mesh.instanceMatrix,mesh.instanceColor]){
        // A second cull can precede the actual upload. Keep the union
        // with that pending range so hidden rows never come back stale.
        const pending=buffer.updateRanges[0];
        const begin=Math.min(first*buffer.itemSize,pending?.start??Infinity);
        const end=Math.max((last+1)*buffer.itemSize,pending?pending.start+pending.count:0);
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(begin,end-begin);
        buffer.needsUpdate=true;
      }
    }
  }
  draw.report=()=>{
    let authored=0,visible=0,capacity=0,sourceBytes=0,instanceBytes=0;
    for(const {mesh,packed,flags,marks,bounds,previous} of batches){
      authored+=previous.length;
      if(priorLevel>=0)visible+=mesh.count;
      capacity+=mesh.instanceMatrix.count;
      sourceBytes+=packed.byteLength+flags.byteLength+marks.byteLength+bounds.byteLength+previous.byteLength;
      instanceBytes+=mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength;
    }
    return {batches:batches.length,authored,visible,capacity,sourceBytes,instanceBytes};
  };
  return draw;
}
