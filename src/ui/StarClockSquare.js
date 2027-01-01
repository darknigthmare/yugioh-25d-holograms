import * as T from 'three';
import { wetSurface } from './StarRain.js';
import { clockBasin,clockGate,clockScreen,clockSquare,inClockCafe,inClockSquare } from '../content/StarClockSquare.js';
import { streetSegment } from '../content/StarWalkways.js';
import { streams } from './StarRiver.js';
import { clockHeight,clockTower } from './StarClockTower.js';
import { trees } from './StarPlaceTrees.js';
import { glazing } from './StarGreenhouse.js';
import { printPlaza } from './StarClockPrints.js';
import { cafeClip,clockCafe } from './StarClockCafe.js';
import { clockStreet } from './StarClockStreet.js';
import { clockSignal } from './StarClockSignal.js';
import { bridgeEntrance } from './StarBridges.js';

const steel=0x465b6b,pearl=0xcddee2,ink=0x182e47,tide=0x69dae9;
const sides=[-1,1];
const {x,z,r}=clockBasin;

function jetRing(scene,eco){
  return streams(scene,'Place de l’Horloge · gerbes',7.23,eco,jet=>{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
      jet(x+1.01*c,1.08,z+1.01*s,1.97*c,-.694,1.97*s,.066,a+Math.PI/2,
        i%2?0xbdf7ff:0x61d9eb,i*.113,true);
    }
  });
}

function approach(add){
  add('box',x,-.987,38.44,25.852,1.853,28.96,steel);
  add('box',clockGate.x,-.787,19.049,6.11,1.427,10.025,steel);
  add('tile',clockGate.x,-.055,19.122,5.84,.104,10.076,0xb7c1c8);
  add('tile',x,-.055,38.455,25.85,.104,28.59,0xb1bfc9);
  for(const s of sides){
    const u=clockGate.x+s*2.761;
    add('box',u,.376,19.291,.149,.821,10.416,ink);
    add('box',u,.798,19.291,.21,.068,10.416,pearl);
    add('box',u,1.04,19.291,.11,.078,10.416,tide,0,true);
    for(let i=0;i<=6;i++)add('box',u,.531,14.119+1.72*i,.161,1.09,.1,steel);
  }
  add('box',x,.349,52.118,24.21,.713,.244,steel);
  add('box',x,.712,52.118,24.21,.092,.331,pearl);
  add('box',x,1.086,52.118,24.21,.06,.133,tide,0,true);
  for(let i=-6;i<=6;i++)add('box',x+i*2,.541,52.118,.119,1.118,.196,ink);
}

function cafeCamera(p,eye,aim,pitch){
  if(p.x>83.37||Math.abs(p.z-clockScreen.z)>13)return;
  const inside=inClockCafe(p);
  if(inside||eye.x<76.677&&Math.abs(eye.z-clockScreen.z)<5.4){
    // Keep the eye on the near side of the door lintel. Narrow rooms
    // pull the shoulder in, but the menu board stays at eye level.
    const gap=Math.hypot(p.x-eye.x,p.z-eye.z);
    const facing=gap>.1?(eye.x-p.x)/gap:0;
    const read=(1-T.MathUtils.smoothstep(Math.hypot(p.x-clockScreen.x,p.z-clockScreen.z),2.16,2.964))*
      T.MathUtils.smoothstep(facing,.578,.912);
    let distance=Math.min(2.42-1.313*read,gap);
    if(!inside&&eye.x<p.x)distance=Math.min(distance,
      Math.max(.39,(p.x-75.298)/Math.max(.001,-facing)));
    if(distance<gap){
      eye.x=p.x+(eye.x-p.x)*distance/gap;
      eye.z=p.z+(eye.z-p.z)*distance/gap;
    }
    if(aim)aim.y=1.576+.254*read-1.6*pitch;
    eye.y=1.612+distance*(.184+.636*pitch);
  }
  const underAwning=Math.min(p.z,eye.z)<clockScreen.z+5.4&&Math.max(p.z,eye.z)>clockScreen.z-5.4;
  if(Math.min(p.x,eye.x)<77.342&&underAwning)
    eye.y=Math.min(eye.y,inside?2.36:2.616);
}

function squareCamera(p,eye){
  // The visiting camera already respects the walls. Watch the shallow
  // awnings as the arm passes back under the overhead departure sign.
  const gate=Math.min(p.z,eye.z)<20.41&&Math.max(p.z,eye.z)>18.82;
  if(gate&&Math.min(p.x,eye.x)<97.51&&Math.max(p.x,eye.x)>90.56)
    eye.y=Math.min(3.616,eye.y);
  bridgeEntrance(p,eye,clockGate);
  if(eye.x>97.821&&eye.z>=24.022)eye.y=Math.min(2.169,eye.y);
  if(eye.z<25.919&&Math.min(eye.x,p.x)<91.116)eye.y=Math.min(2.653,eye.y);
  if(eye.x<76.391&&eye.z>=25.408)eye.y=Math.min(eye.y,2.184);
}

export function clockPlaza({scene,add,eco,reduced,state,exhibits=[]}){
  approach(add);
  const garden=trees(scene,eco);
  const prints=printPlaza(scene,eco,state,exhibits);
  const windows=glazing(scene,eco,'Place de l’Horloge · vitrines');
  const options={scene,add,eco,garden,panel:prints.panel,pane:windows.pane};
  const cafe=clockCafe(options);
  clockStreet(options);
  const report=prints.finish();
  const plant=garden.finish(scene,'Place de l’Horloge');
  const glass=windows.finish();
  const spray=jetRing(scene,eco),tower=clockTower(scene,eco);
  const signal=clockSignal(scene,state);
  const dial=new T.Box3(new T.Vector3(x-1.819,clockHeight-1.63,z-1.819),
    new T.Vector3(x+1.819,clockHeight+1.96,z+1.819));
  const rendezvous=new T.Box3(
    new T.Vector3(clockSquare.x-1.6,.001,clockSquare.z-.84),
    new T.Vector3(clockSquare.x+1.6,3.8,clockSquare.z+.84));
  const tv=new T.Box3(new T.Vector3(69.71,1.152,42.81),new T.Vector3(70.573,2.581,44.772));
  const pole=new T.Box3(new T.Vector3(x-.407,.06,z-.407),new T.Vector3(x+.407,5.383,z+.407));
  const block=new T.Vector3();
  return {
    clip:cafeClip(eco),
    draw(t,eye,night,weather,slot,view,sweep){
      const range=Math.hypot(eye.x-x,eye.z-z),time=reduced?0:t;
      tower(range,time,night,weather,slot,sweep);
      spray(range<(eco?32:49),time,night,5);
      plant(time,night,range**2);
      glass(time,night,range**2,wetSurface(weather,.72));
      const p=state?.spot||eye;
      cafe(p,range,night,time);
      report(range);
      signal.draw(time,eye,night,view);
    },
    camera(p,eye,aim,pitch=0){
      // A low camera can use the outside edge of the basin as its stop.
      if(!inClockSquare(p)){
        if(p.z>8&&p.z<=clockGate.z&&p.x>84&&p.x<102.41&&eye.z>clockGate.z)squareCamera(p,eye);
        return;
      }
      if(eye.z<51.52&&!streetSegment(p,eye)){
        // The general city camera keeps 56 cm between avatar and lens.
        // A door jamb can be closer. Tighten this arm only at a doorway
        // or a shopfront, falling back to eye level at a flush wall.
        const dx=eye.x-p.x,dz=eye.z-p.z,span=Math.hypot(dx,dz);
        const contact=Math.max(.12,span-.49);
        if(span>contact)eye.lerp({x:p.x,y:1.6,z:p.z},1-contact/span);
      }
      cafeCamera(p,eye,aim,pitch);
      if(inClockCafe(p))return;
      squareCamera(p,eye);
      const dx=eye.x-p.x,dz=eye.z-p.z,len=Math.hypot(dx,dz);
      if(len<.32)return;
      const a=p.x-x,b=p.z-z,side=Math.abs(a*dz-b*dx)/len;
      if(aim&&a*dx+b*dz>0){
        const centre=1-T.MathUtils.smoothstep(side,1.31,7.127);
        const raised=1-T.MathUtils.smoothstep(Math.abs(pitch),.045,.24);
        const weight=centre*raised*T.MathUtils.smoothstep(len,2.1,5.3);
        const across=(1-T.MathUtils.smoothstep(Math.abs(a),1.84,4.622))*
          (1-T.MathUtils.smoothstep(Math.abs(b-10.126),1.812,5.33))*
          T.MathUtils.smoothstep(len,3.8,5.52)*centre;
        // On the south axis a small shoulder offset lets the other
        // player and the dial both remain visible behind the avatar.
        eye.x+=across*1.853;
        aim.x+=across*.101;
        aim.y+=weight*.857;
      }
      if(side>=r+.08)return;
      const hit=-(a*dx+b*dz)/len-Math.sqrt((r+.08)**2-side*side);
      if(hit>=0&&hit<len)eye.lerp({x:p.x,y:1.6,z:p.z},1-Math.max(.21,hit-.11)/len);
    },
    pick(ray,p){
      if(!inClockSquare(p))return;
      if(inClockCafe(p)){
        if(ray.intersectsBox(tv))return clockScreen;
        return;
      }
      if(ray.intersectsBox(dial))return clockSquare;
      // Standing on the mat in first person must leave the street
      // tappable behind the rival. The opaque pole blocks the far side.
      if(ray.origin.z<z&&ray.intersectBox(pole,block))return;
      if(!rendezvous.containsPoint(ray.origin)&&ray.intersectsBox(rendezvous)||signal.picked(ray))return clockSquare;
    }
  };
}
