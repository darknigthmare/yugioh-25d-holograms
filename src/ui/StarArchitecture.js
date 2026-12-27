import * as T from 'three';

// The pavement has a solid plinth underneath. Only its top face catches
// light. Keep the original box's UVs, footprint and top altitude.
export function pavingFace(){
  return new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,.5,0);
}

// A single draw per geometry/material across all districts. Keep immutable
// source matrices and compact the visible instances into the GPU buffer.
// Adjacent items stay contiguous when the camera moves slightly.
export function architecture(scene,geometry,lit,matte,paving,lamps,lighting) {
  const groups=new Map(), dummy=new T.Object3D();
  function add(shape,x,y,z,w,h,d,color,angle=0,light=false,tilt=0) {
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
    const key=shape+(light?'*':'');
    if(!groups.has(key))groups.set(key,{shape,light,list:[]});
    dummy.position.set(x,y,z);
    dummy.rotation.set(tilt,angle,0,'YXZ');
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    // The projected detail budget is more generous for lit panels and
    // structural spans. A world-space radius keeps long rails in view.
    const radius=(shape==='box'||shape==='tile'?.5:1)*Math.hypot(w,h,d);
    const range=shape==='tile'?92:Math.min(181,29+size*(light?71:46));
    const shade=!light&&shape!=='tile'&&h>.19&&size>.43;
    groups.get(key).list.push({x,y,z,shade,radius,range,matrix:dummy.matrix.clone(),color:new T.Color(color)});
  }

  function finish() {
    const batches=[];
    for(const {shape,light,list} of groups.values()){
      batches.push({list,geometry:geometry[shape],material:light?lit:shape==='tile'?paving:matte,
        name:'City · '+shape+(light?' · illuminated':''),receiveShadow:!light});
    }
    groups.clear();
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

// Both campaigns use world coordinates. Frustum culling the complete mesh
// misses off-screen instances because the mesh spans the entire map.
export function visibleBatches(scene,groups) {
  const batches=groups.map(({geometry,material,name,receiveShadow=false,list,renderOrder=0})=>{
    const mesh=new T.InstancedMesh(geometry,material,list.length);
    mesh.name=name;
    mesh.renderOrder=renderOrder;
    mesh.receiveShadow=receiveShadow;
    mesh.castShadow=list.some(item=>item.shade);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,list[0].color);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    scene.add(mesh);
    return {mesh,...partition(list),previous:new Int32Array(list.length).fill(-1)};
  });
  const frustum=new T.Frustum(), vp=new T.Matrix4(), sphere=new T.Sphere();
  const prior=new T.Matrix4(),priorEye=new T.Vector3();
  let priorLevel=-1,priorShadows;
  return (camera,shadows,level=0)=>{
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const eye=camera.position;
    if(priorLevel===level&&priorShadows===shadows&&priorEye.equals(eye)&&prior.equals(vp))return;
    priorLevel=level;
    priorShadows=shadows;
    priorEye.copy(eye);
    prior.copy(vp);
    frustum.setFromProjectionMatrix(vp);
    const budget=1-.12*level;
    for(const {mesh,items,cells,previous} of batches){
      let n=0,changed=false,i=0;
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
          const item=items[i],{x,y,z,radius,range,shade}=item;
          const p=sphere.center.set(x,y,z);
          const distanceSq=p.distanceToSquared(eye);
          if(distanceSq>(range*budget+radius)**2)continue;
          sphere.radius=radius;
          if(!frustum.intersectsSphere(sphere)&&
            !(shadows&&shade&&distanceSq<(21+radius)**2))continue;
          if(previous[n]!==i){
            previous[n]=i;
            mesh.setMatrixAt(n,item.matrix);
            mesh.setColorAt(n,item.color);
            changed=true;
          }
          n++;
        }
      }
      mesh.count=n;
      mesh.visible=n>0;
      if(!n||!changed)continue;
      for(const buffer of [mesh.instanceMatrix,mesh.instanceColor]){
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0,n*buffer.itemSize);
        buffer.needsUpdate=true;
      }
    }
  };
}
