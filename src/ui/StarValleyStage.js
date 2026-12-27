import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { valleys,aqueduct,litSeals } from '../content/StarValley.js';
import { inValley } from '../content/StarWalkways.js';
import { valleyEast } from './StarValleyEast.js';
import { valleyWest } from './StarValleyWest.js';
import { aqueductWalks } from './StarAqueduct.js';
import { runningWater } from './StarRiver.js';

const dark=0x203552, brass=0xbc8748;
function projection(scene,place,exhibits){
  const root=new T.Group();
  scene.add(root);
  root.name=place.title+' · Terrain';
  root.position.set(place.x,5.48,place.z);
  const texture=new T.Texture();
  if(globalThis.Image){
    const picture=new Image();
    let disposed=false;
    onExhibitClose(texture,()=>{disposed=true;});
    picture.src=place.src;
    exhibits.push(picture.decode().then(()=>{
      if(disposed)return;
      texture.image=picture;
      texture.needsUpdate=true;
    }).catch(()=>{}));
  }
  texture.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(2.48,3.62),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  root.add(panel);
  const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),14);
  // Only the parent moves. Three can reuse the local bounding sphere.
  root.add(trim);
  const matrix=new T.Matrix4(),tint=new T.Color();
  let n=0;
  function box(x,y,z,w,h,d,c){
    trim.setMatrixAt(n,matrix.makeScale(w,h,d).setPosition(x,y,z));
    trim.setColorAt(n++,tint.setHex(c));
  }
  box(0,0,-.091,2.52,3.68,.125,dark);
  for(const s of [-1,1]){
    box(s*1.292,0,-.065,.096,3.89,.165,brass);
    box(0,s*1.889,-.065,2.62,.109,.182,brass);
    box(s*1.364,0,-.075,.029,3.04,.115,place.hue);
    for(const d of [-1,1]){
      box(s*1.29,d*1.83,-.06,.185,.229,.197,place.hue);
    }
  }
  for(const x of [-.54,0,.54])box(x,-2.083,0,.41,.091,.063,0x354962);
  const bounds=new T.Sphere(root.position,1.96);
  let sealCount=0;
  return {
    pick:ray=>root.visible&&ray.intersectsSphere(bounds),
    draw(t,eye,hide,seals){
      const distance=eye.distanceToSquared(root.position);
      root.visible=!hide&&distance<39**2&&distance>4.16**2;
      if(!root.visible)return;
      root.position.y=5.81+Math.sin(t*1.65+.083*place.x)*.119;
      root.rotation.y=Math.atan2(eye.x-place.x,eye.z-place.z);
      // Seals are append-only. A hidden panel catches up when it reappears.
      if(sealCount===(seals?.length??0))return;
      sealCount=seals?.length??0;
      for(const [i,id] of place.steps.entries())trim.setColorAt(11+i,tint.setHex(seals?.includes(id)?0xffdd85:0x354962));
      trim.instanceColor.needsUpdate=true;
    }
  };
}

export function valleyShot(place,eye,aim,mobile,t,reduced){
  const turn=reduced?0:Math.sin(t*.32);
  if(place===aqueduct){
    eye.set(-2.6+turn*3.1,mobile?9.5:6.7,mobile?-69.4:-80.9);
    aim.set(0,mobile?.24:4.41,-98.6);
  }else{
    const x=place.x;
    eye.set(x+2.7+turn*2.35,mobile?6.92:4.56,mobile?-53.7:-56.24);
    aim.set(x,mobile?1.26:3.88,-73.8);
  }
}

export function valleyStage({scene,add,addLabel,eco,exhibits}){
  const options={scene,add,addLabel,eco};
  const east=valleyEast({...options,places:valleys.slice(3)});
  const west=valleyWest({...options,places:valleys.slice(0,3)});
  const river=aqueductWalks(options);
  const water=runningWater(scene,eco);
  const camera=valleyCamera();
  const projections=valleys.map(v=>projection(scene,v,exhibits));
  let stamp,passed;
  return {
    camera,
    draw(t,eye,night,view,focus,state,flow){
      const seals=state.seals;
      // The record is append-only during a session. Import creates a new stage.
      if(!passed||stamp!==seals?.length){passed=litSeals(state);stamp=seals?.length;}
      const landscape=view==='photo'&&focus?.shot?.startsWith('field-');
      const overlook=view==='valley'&&focus===aqueduct||flow?.scene===0||landscape&&focus.shot==='field-aqueduct';
      east(t,eye,night,passed,overlook);
      west(t,eye,night,passed,overlook);
      river(t,eye,night,passed,flow);
      water(eye,t,night,state.sluice,flow);
      const hide=view==='table'||landscape||view==='confluence'||view==='talk'||view==='film'||view==='versus';
      projections.forEach((v,i)=>v.draw(t,eye,hide||view==='valley'&&focus===valleys[i],seals));
    },
    pick(ray,p){
      if(!inValley(p)||p.z> -36)return;
      if(Math.abs(p.x)<22&&p.z< -82&&ray.intersectsSphere(new T.Sphere(new T.Vector3(0,4.6,-95),3)))return aqueduct;
      const i=projections.findIndex(v=>v.pick(ray));
      return valleys[i];
    }
  };
}

// A floor ray cannot see the arch spanning a road. Bound overhead structures
// independently and shorten the arm before a lintel would cross the player.
export function valleyCamera(){
  const beams=[],hit=new T.Vector3(),ray=new T.Ray();
  const bound=(x,z,width,depth,base,top)=>{
    beams.push(new T.Box3(new T.Vector3(x-width/2-.2,base-.17,z-depth/2-.2),
      new T.Vector3(x+width/2+.2,top+.17,z+depth/2+.2)));
  };
  for(const s of [-1,1]){
    for(const z of [-2.84,-44.12])bound(54*s,z,8.35,.57,4.87,6.32);
    for(const v of valleys.slice(0,3)){
      bound(v.x+s*13.075,-60,1,8.8,4.29,5.76);
    }
  }
  for(const v of valleys.slice(0,3))bound(v.x,-79.67,12.32,2.74,5.01,17);
  return (p,eye,aim)=>{
    ray.origin.set(p.x,1.59,p.z);
    const end=ray.direction.subVectors(eye,ray.origin).length();
    if(end<.04)return;
    ray.direction.divideScalar(end);
    let distance=end;
    for(const beam of beams){
      if(ray.intersectBox(beam,hit)){
        distance=Math.min(distance,Math.max(.15,ray.origin.distanceTo(hit)-.19));
      }
    }
    ray.at(distance,eye);
    // Keep the entire projected card above the duellist in the frame.
    if(eye.z>p.z&&p.z>=-76&&p.z< -64&&valleys.some(v=>Math.abs(p.x-v.x)<4)){
      const u=T.MathUtils.smoothstep(p.z,-76,-71)*(1-T.MathUtils.smoothstep(p.z,-69,-64));
      aim.y+=u*1.76;
      eye.y+=u*.76;
    }
  };
}
