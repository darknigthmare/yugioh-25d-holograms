import * as T from 'three';
import { createHologramMonsterModel } from './HologramMonsterModels.js';
import { illustratedModel } from './CombatVisualProfiles.js';
import { createModelScreenLod } from './ModelScreenLod.js';

// Projection is downstream of the public zone filter. Both campaigns and
// regular Duels can use the same local meshes, without requiring the city,
// the opponent portraits or a second WebGL renderer in a regular Duel.
function release(root){
  root.removeFromParent();
  const materials=new Set(),geometries=new Set(),skeletons=new Set();
  root.traverse(o=>{
    if(o.isSkinnedMesh)skeletons.add(o.skeleton);
    if(o.geometry)geometries.add(o.geometry);
    if(o.material)materials.add(o.material);
  });
  for(const s of skeletons)s.dispose();
  for(const m of materials)m.dispose();
  for(const g of geometries)g.dispose();
}

function projection(entry){
  const id=entry.publicCardId;
  if(!illustratedModel(id))return null;
  const defense=entry.position==='defense',player=entry.owner==='player';
  const model=createHologramMonsterModel({id},{defense,projection:false,facing:player?1:-1});
  const root=new T.Group();
  root.name='Projection';
  root.rotation.y=player?2.16:-.51;
  model.traverse(o=>{o.castShadow=false;});
  // A zone has a pitch of 2.25 scene units. Use its true width and the radial
  // footprint of the whole pose, including wings and tails. A long tail
  // must not push the head into the row in front of the card.
  const box=new T.Box3().setFromObject(model);
  const size=box.getSize(new T.Vector3());
  const scale=Math.min(2.97/Math.max(.25,size.y),2.19/Math.max(.25,size.x),3.12/Math.max(.25,size.z));
  const centre=box.getCenter(new T.Vector3());
  model.position.set(-centre.x*scale,.21-box.min.y*scale,-centre.z*scale);
  model.scale.multiplyScalar(scale);
  root.add(model);
  const lod=createModelScreenLod(root,new T.Vector3(0,.21+size.y*scale/2,0),
    .5*scale*Math.max(size.x,size.y,size.z),{local:true});
  return {root,model,lod,anchor:entry.object,id,owner:entry.owner,position:entry.position,
    close(){lod.dispose();release(root);}};
}

// An optional pair of campaign actors can share the layer with the models.
export function castOccludesField(camera,bounds){
  if(!bounds)return false;
  const origin=camera.getWorldPosition(new T.Vector3()),target=new T.Vector3(),hit=new T.Vector3();
  const ray=new T.Ray();ray.origin.copy(origin);
  for(const z of [-7.2,-3.4,0,3.4,7.2])for(const x of [-4.5,-2.25,0,2.25,4.5]){
    target.set(x,.7,z);ray.direction.subVectors(target,origin).normalize();
    if(ray.intersectBox(bounds,hit)&&origin.distanceTo(hit)<origin.distanceTo(target)-.05)return true;
  }
  return false;
}

export function createPublicDuelModels(scene,people=[],contact=null){
  const crowd=new T.Group();
  crowd.name=people.length?'Duel de campagne':'Projections du Duel';
  if(contact)crowd.add(contact);
  for(const person of people)crowd.add(person.group);
  const figures=new Map();
  scene.add(crowd);
  let closed=false;
  const projected=new T.Vector3();
  function sync(entries){
    if(closed)return [];
    for(const [key,figure] of figures){
      const current=entries.get(key);
      if(current&&figure.anchor===current.object&&figure.id===current.publicCardId&&
        figure.owner===current.owner&&figure.position===current.position)continue;
      figure.close();
      figures.delete(key);
    }
    for(const [key,entry] of entries){
      let figure=figures.get(key);
      if(!figure){
        try{figure=projection(entry);}catch{continue;}
        if(!figure)continue;
        figures.set(key,figure);
        crowd.add(figure.root);
      }
      figure.root.position.copy(entry.object.position);
    }
    return [...figures.keys()];
  }
  function draw(camera,height,summary,clock,signals,entries){
    if(closed)return;
    camera.updateMatrixWorld();
    for(const [index,member] of people.entries()){
      const owner=index===0?'player':'opponent';
      const {group}=member;
      projected.copy(group.position);projected.y+=member.focusY??2.95;
      projected.project(camera);
      // The console lens can be closer than the player's hand. Do not
      // let a stray sleeve appear at the very edge in that view.
      const occludes=castOccludesField(camera,member.bodyOcclusion);
      group.userData.occludesCards=occludes;
      group.visible=!occludes&&Math.abs(projected.x)<1.07&&projected.z<1&&Math.abs(projected.y)<1.12;
      if(group.visible)member.paint(clock,summary?.[owner+'LP']??null,signals.get(owner)?.getGestureState(),entries);
    }
    for(const {lod} of figures.values())lod.update(camera,height);
  }
  function close(){
    if(closed)return;
    closed=true;
    for(const figure of figures.values())figure.close();
    figures.clear();
    release(crowd);
  }
  return {sync,draw,close,model:key=>figures.get(key)?.model};
}
