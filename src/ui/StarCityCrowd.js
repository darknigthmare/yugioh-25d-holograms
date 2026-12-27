import * as T from 'three';
import { embroider,tailoredParts } from './TravellerTailoring.js';

// Each pose rewrites the visible prefix. Three uploads the complete arrays
// on creation/context restoration, then only these ranges on later frames.
function uploadPose(attribute,count){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}

// Keep the articulated rigs as the source of the poses. The camera only
// sees the shared meshes below. The close cape retains its individual
// embroidery, while the crowd uses the same silhouette with fewer folds.
function distantCape(source){
  const grid=new T.PlaneGeometry(1,1,7,4);
  const position=grid.attributes.position;
  const {widthSegments,heightSegments}=source.parameters;
  for(let i=0;i<position.count;i++){
    const u=Math.round(i%8*widthSegments/7),v=Math.round(Math.floor(i/8)*heightSegments/4);
    const j=v*(widthSegments+1)+u, attr=source.attributes.position;
    position.setXYZ(i,attr.getX(j),attr.getY(j),attr.getZ(j));
  }
  grid.computeVertexNormals();
  return grid;
}

export function crowdBatches(scene,parts,people,wearable,eco) {
  const groups=new Map(), samples=[];
  const lowOrb=new T.SphereGeometry(1,6,4), lowCape=distantCape(parts.cloak);
  const lowSleeve=new T.CylinderGeometry(.76,1,1,5,1,true);
  const lowCoat=new T.MeshStandardMaterial({roughness:.83,side:T.DoubleSide});
  const cloth=new T.MeshStandardMaterial({roughness:.63,metalness:.1});
  const metal=new T.MeshStandardMaterial({roughness:.24,metalness:.48});
  const light=new T.MeshBasicMaterial({toneMapped:false});
  const white=new T.Color(0xffffff);
  const cut=!eco&&tailoredParts();
  function batch(g,m){
    const key=g.id+'-'+m.id;
    if(!groups.has(key))groups.set(key,{g,m,n:0});
    const group=groups.get(key);
    group.n++;
    return group;
  }
  for(const person of people){
    const {root}=person.actor;
    const elements=[];
    root.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry, m=o.material;
      if(g===parts.shade){
        const group=batch(g,parts.contact);
        elements.push({o,near:group,far:group,portrait:group});
        o.layers.set(1);
        return;
      }
      const isCape=m.vertexColors;
      const size=Math.max(o.scale.x,o.scale.y,o.scale.z);
      const small=size<.084;
      const onGlove=o.parent===wearable;
      if(isCape){
        if(cut&&o.userData.braid)embroider(o);
        elements.push({o,far:batch(lowCape,lowCoat),tint:o.userData.thread||person.tint});
        return;
      }
      o.layers.set(1);
      if(onGlove&&small&&!m.isMeshBasicMaterial)return;
      const material=m.isMeshBasicMaterial?light:m.metalness>.25?metal:cloth;
      // Use the little sphere for knuckles, lenses and glove rivets even
      // in close-up. Keep palms and visor lights visible at both distances.
      const miniature=(onGlove&&g!==parts.block)||(g===parts.orb&&size<.1);
      const near=batch(miniature?lowOrb:g,material);
      const drop=onGlove||o.userData.detail||(small&&o.name!=='visor');
      const far=drop?null:g===parts.orb&&!miniature?batch(lowOrb,material):g===parts.tube?batch(lowSleeve,material):near;
      // The single fitted shell replaces all the primitive layers below it.
      // Preserve the cheap originals in both the eco and distant passes.
      const style=cut&&o.userData.cut;
      const portrait=style==='underlay'?null:style?batch(cut[style],cut.material):near;
      elements.push({o,near,far,onGlove,portrait});
    });
    samples.push({root,elements,position:new T.Vector3(),bound:new T.Sphere()});
  }
  for(const group of groups.values()){
    const mesh=new T.InstancedMesh(group.g,group.m,group.n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,white);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.castShadow=group.m!==light&&group.m!==parts.contact;
    mesh.name='Animated duelists';
    scene.add(mesh);
    group.mesh=mesh;
  }
  const matrix=new T.Matrix4(), frustum=new T.Frustum();
  return (camera,level=0)=>{
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh} of groups.values())mesh.count=0;
    for(const {root,elements,position,bound} of samples){
      if(!root.visible)continue;
      position.copy(root.position);position.y+=1;
      const range=position.distanceTo(camera.position);
      const close=range<(eco?7.8:10.4-level*.82);
      const portrait=cut&&range<5.4&&level<3;
      const visible=range<48&&frustum.intersectsSphere(bound.set(position,1.64));
      if(visible)root.updateMatrixWorld();
      for(const {o,near,far,onGlove,tint,portrait:tailored} of elements){
        if(!near)o.visible=close&&visible;
        if(!visible||near&&!o.visible)continue;
        if(onGlove&&(!wearable.visible||range>10))continue;
        const group=portrait?tailored:close?near:far;
        if(!group)continue;
        const mesh=group.mesh;
        mesh.setMatrixAt(mesh.count,o.matrixWorld);
        mesh.setColorAt(mesh.count++,tint||o.material.color||white);
      }
    }
    for(const {mesh} of groups.values()){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      uploadPose(mesh.instanceMatrix,mesh.count);
      uploadPose(mesh.instanceColor,mesh.count);
    }
  };
}
