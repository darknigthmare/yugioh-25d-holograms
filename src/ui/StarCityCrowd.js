import * as T from 'three';
import { embroider,tailoredParts,trimCoat } from './TravellerTailoring.js';

// Each pose rewrites the visible prefix. Three uploads the complete arrays
// on creation/context restoration, then only these ranges on later frames.
function uploadPose(attribute,count){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}

function distantCape(source,split=false){
  const cols=split?13:7,rows=split?5:4;
  const panels=Math.floor(cols/2);
  const stripe=[.63,.43,.89,1.31,.74,1.06,.53];
  const grid=new T.PlaneGeometry(1,1,cols,rows);
  const position=grid.attributes.position;
  const colors=[];
  const {widthSegments,heightSegments}=source.parameters;
  for(let i=0;i<position.count;i++){
    const x=i%(cols+1),y=Math.floor(i/(cols+1));
    const outer=split?Math.min(x,cols-x):x;
    const step=Math.round(outer*Math.floor(widthSegments/2)/panels);
    const u=split?(x<=panels?step:widthSegments-step):Math.round(x*widthSegments/cols);
    const v=Math.round(y*heightSegments/rows);
    const j=v*(widthSegments+1)+u,attr=source.attributes.position;
    position.setXYZ(i,attr.getX(j),attr.getY(j),attr.getZ(j));
    if(split){
      const shade=stripe[outer];
      const hem=y===rows?1.49:1;
      colors.push(shade*hem,shade*hem,shade*hem);
    }
  }
  if(split){
    // Keep both tails and their side inserts in the instanced mesh.
    // Colour comes from the same per-instance coat tint as the close view.
    grid.setIndex(Array.from(grid.index.array).filter((_,j)=>Math.floor(j/6)%cols!==panels));
    grid.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  }
  grid.computeVertexNormals();
  return grid;
}

export function crowdBatches(scene,parts,people,wearable,eco){
  const groups=new Map(),samples=[];
  const lowCape=distantCape(parts.cloak);
  const lowCoat=distantCape(parts.tailcoat,true);
  const jacket=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const lining=new T.MeshLambertMaterial({side:T.DoubleSide});
  const light=new T.MeshBasicMaterial({toneMapped:false});
  const white=new T.Color(0xffffff);
  const cut=!eco&&tailoredParts();
  // The trophies live on the rigid forearm. The insignia turns with
  // the hand. Both use the same materials as the ceremonial close-up.
  const gloveSeat=right=>new T.Matrix4().makeRotationFromEuler(new T.Euler(0,(right?1:-1)*Math.PI/2,Math.PI))
    .premultiply(new T.Matrix4().makeRotationZ(right?-.132:.132))
    .scale(new T.Vector3(.109,.109,.089)).setPosition(right?.036:-.036,-.272,0);
  function batch(g,m){
    const key=g.id+'-'+m.id;
    if(!groups.has(key))groups.set(key,{g,m,n:0});
    const group=groups.get(key);
    group.n++;
    return group;
  }
  for(const {actor} of people){
    const {root,cloth,material}=actor,elements=[];
    const gloveWrist=wearable?.parent===actor.starWrist?actor.starWrist:actor.leftWrist;
    const cuff=gloveSeat(gloveWrist===actor.starWrist);
    if(cut&&actor.flowing){
      if(cloth.userData.ceremony)embroider(cloth);
      else trimCoat(cloth);
    }
    root.traverse(o=>{
      if(!o.isMesh||o.isSkinnedMesh)return;
      // The transparent monocle keeps its own shader and vertex colours.
      for(let p=o;p;p=p.parent)if(p.userData?.duelGazer)return;
      if(o===cloth){
        if(actor.flowing){
          const far=o.userData.ceremony?batch(lowCape,lining):batch(lowCoat,jacket);
          elements.push({o,far,tint:o.userData.thread});
        }
        return;
      }
      o.layers.set(1);
      const g=o.geometry,m=o.material;
      if(g===parts.shade){
        const group=batch(g,parts.contact);
        elements.push({o,near:group,far:group,portrait:group});
      }else if(o.parent===wearable){
        if(!o.userData.inlay)return;
        const group=batch(g,light);
        o.updateMatrix();
        const seat=o.userData.inlay==='cuff'?new T.Matrix4().multiplyMatrices(cuff,o.matrix):null;
        elements.push({o,near:group,portrait:group,onGlove:true,seat});
      }else{
        const near=batch(g,m.isMeshBasicMaterial?light:lining);
        const style=cut&&o.userData.cut;
        const portrait=style?batch(cut[style],cut.material):near;
        elements.push({o,near,portrait});
      }
    });
    if(wearable?.parent===gloveWrist){
      wearable.scale.setScalar(.086);
      wearable.position.set(-.012,-.012,0);
      wearable.rotation.set(0,gloveWrist===actor.starWrist?Math.PI/2:-Math.PI/2,Math.PI);
      const {leather,metal}=wearable.userData;
      if(leather)material.userData.glove.value=leather;
      if(metal)material.userData.seam.value=metal;
    }
    samples.push({actor,elements,gloveWrist,position:new T.Vector3(),bound:new T.Sphere()});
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
  const matrix=new T.Matrix4(),frustum=new T.Frustum();
  return (camera,level=0)=>{
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh} of groups.values())mesh.count=0;
    let closeCount=0;
    for(const sample of samples){
      const {position,bound,actor:{root}}=sample;
      position.copy(root.position);position.y+=1;
      const range=position.distanceTo(camera.position);
      sample.visible=root.visible&&range<48&&frustum.intersectsSphere(bound.set(position,1.64));
      sample.close=sample.visible&&range<(eco?7.8:10.4-level*.82);
      sample.portrait=sample.visible&&cut&&range<5.4&&level<3;
      // The chase camera sits just outside dialogue distance. Keep
      // the hero's hair and coat animated there while the street is clear.
      sample.hero=sample.visible&&cut&&range<7.53&&!level&&sample.actor.player;
      if(sample.close)closeCount++;
    }
    for(const {actor,elements,gloveWrist,visible,close,portrait,hero} of samples){
      const {surfaces,surface,cloth,root,body}=actor;
      // Close shots usually contain the speaking host or the two duelists.
      // A dense cluster gets the same ribbing at the street resolution.
      const individual=(portrait||hero)&&closeCount<=2;
      const quality=individual?2:close?1:0;
      if(visible)surface(quality);
      for(let i=0;i<surfaces.length;i++)if(surfaces[i])surfaces[i].visible=visible&&i===quality;
      cloth.visible=individual&&actor.flowing;
      body.cached=!visible;
      if(!visible)continue;
      root.updateMatrixWorld();
      body.cached=true;
      for(const {o,near,far,onGlove,seat,tint,portrait:tailored} of elements){
        if(near&&!o.visible||onGlove&&!wearable.visible)continue;
        const group=o===cloth?individual?null:far:portrait?tailored:close?near:far;
        if(!group)continue;
        const mesh=group.mesh;
        mesh.setMatrixAt(mesh.count,seat?matrix.multiplyMatrices(gloveWrist.parent.matrixWorld,seat):o.matrixWorld);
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
