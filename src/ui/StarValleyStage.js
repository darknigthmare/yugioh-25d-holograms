import * as T from 'three';
import { wetSurface } from './StarRain.js';
import { projection } from './StarValleyProjection.js';
import { valleys,aqueduct,litSeals } from '../content/StarValley.js';
import { inValley } from '../content/StarWalkways.js';
import { valleyEast } from './StarValleyEast.js';
import { valleyWest } from './StarValleyWest.js';
import { aqueductWalks } from './StarAqueduct.js';
import { arcadeStone } from './StarAqueductStone.js';
import { runningWater } from './StarRiver.js';
import { valleyStreet } from './StarValleyStreet.js';
import { fieldExhibits,fieldGallery,fieldPick } from './StarValleyGallery.js';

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
  const arches=arcadeStone(scene,eco);
  const water=runningWater(scene,eco);
  const street=valleyStreet(options);
  const gallery=fieldGallery({...options,exhibits});
  const camera=valleyCamera();
  const projections=valleys.map(v=>projection(scene,v,exhibits));
  let stamp,passed;
  return {
    camera,cull:arches.cull,
    draw(t,eye,night,view,focus,state,flow,weather='clear'){
      const seals=state.seals;
      // The record is append-only during a session. Import creates a new stage.
      if(!passed||stamp!==seals?.length){passed=litSeals(state);stamp=seals?.length;}
      const landscape=view==='photo'&&focus?.shot?.startsWith('field-');
      const overlook=view==='valley'&&focus===aqueduct||flow?.scene===0||landscape&&focus.shot==='field-aqueduct';
      const wet=wetSurface(weather);
      east(t,eye,night,passed,overlook,wet);
      west(t,eye,night,passed,overlook,wet);
      river(t,eye,night,passed,flow);
      arches.draw(flow?.time??t,night,wet);
      water(eye,t,night,state.sluice,flow);
      street(t,eye,night,seals);
      gallery(eye,seals);
      const hide=view==='table'||landscape||view==='confluence'||view==='talk'||view==='film'||view==='versus'||view==='combat';
      projections.forEach((v,i)=>v.draw(t,eye,hide||view==='valley'&&focus===valleys[i],seals));
    },
    pick(ray,p){
      if(!inValley(p))return;
      const card=fieldPick(ray,p);
      if(card||p.z> -36)return card;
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
    for(const z of [-2.84,-44.12])bound(54*s,z,8.35,.871,4.73,z<-3?7.53:6.32);
    // Keep an orbiting camera in front of the exhibition panels and
    // their waist-high rails, including at the service end of the pier.
    for(const d of [-1,1])bound(54*s+d*5.27,-31.78,3.54,24.3,0,5.67);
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
    // At the court, ease the view up from the seal to the card. From the
    // aqueduct, lift it only when facing a guide. Do not steer a side view.
    const ease=T.MathUtils.smoothstep,facing=(eye.z-p.z)/Math.max(.01,Math.hypot(eye.x-p.x,eye.z-p.z));
    if(facing>.46&&p.z>=-76&&p.z< -64){
      const court=valleys.find(v=>Math.abs(p.x-v.x)<4);
      if(!court)return;
      const u=ease(p.z,-76,-71)*(1-ease(p.z,-69,-64))*ease(facing,.46,.91)*(1-ease(Math.abs(p.x-court.x),1.41,4));
      aim.y+=u*1.76;
      eye.y+=u*.76;
    }else if(facing<-.6&&p.z<=-89){
      const guide=fieldExhibits.find(e=>Math.abs(p.x-e.x)<3);
      if(!guide)return;
      const u=ease(-facing,.6,.94)*(1-ease(Math.abs(p.x-guide.x),1.14,3));
      aim.y+=u*1.51;
      eye.y+=u*.38;
    }
  };
}
