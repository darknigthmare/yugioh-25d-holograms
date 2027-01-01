import { clipFloor,covered } from './WalkSegments.js';
import { corridors } from './StarWalkways.js';

// Local metres. The lower hall, gate lanes, two escalators and central
// stairs meet on level landings. Track ballast is never a walkable floor.
export const gateZ=4.4, gateLanes=[-4.8,-2.4,0,2.4,4.8], escalatorX=4.72;
export const steps=14,tread=.32,landing=1.6,rise=.17;
export const flight=steps*tread,topZ=-(2*flight+landing),platformY=2*steps*rise;
export const platformEdge=-18.7,booking={x:0,z:12.15},stairsTop={x:0,z:topZ-2.1};
export const boardingZ=platformEdge+1.36;
export const counterZ=10.36, counterGap=2.15;
export const displayCards=[4,5,7];
export function stationDesk({x,z}){
  if(Math.abs(x)<6.13||Math.abs(z-counterZ)>counterGap*1.5)return;
  const index=Math.max(0,Math.min(2,Math.round((z-counterZ)/counterGap)+1));
  return {x:Math.sign(x)*7.06,z:counterZ+(index-1)*counterGap,desk:x>0?'ticket':'poster',index};
}

function rect(left,right,top,bottom){return {left,right,top,bottom};}
const hall=[
  rect(-8.04,8.04,gateZ+1.51,15),
  ...gateLanes.map(x=>rect(x-.68,x+.68,gateZ-1.51,gateZ+1.51)),
  rect(-8.04,8.04,0,gateZ-1.51),
  rect(-2.24,2.24,topZ,0),
  ...[-escalatorX,escalatorX].map(x=>rect(x-.87,x+.87,topZ,0)),
  rect(-28.5,28.5,platformEdge+.9,topZ-.93),
  rect(-5.65,5.65,topZ-.93,topZ)
];
const route=corridors(hall);
export const inStation=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&hall.some(r=>
  r.left<=p.x&&p.x<=r.right&&r.top<=p.z&&p.z<=r.bottom);
export function stationSegment(p,q){
  if(!inStation(p)||!inStation(q))return false;
  const spans=[];
  for(const r of hall){
    const span=clipFloor(p,q.x-p.x,q.z-p.z,r);
    if(span)spans.push(span);
  }
  return covered(spans);
}

export function throughStation(p,q){
  if(!inStation(p)||!inStation(q))return [];
  if(stationSegment(p,q))return [q];
  return route(p,q);
}

export function stationHeight(z){
  const run=Math.min(flight,Math.max(0,-z))+Math.min(flight,Math.max(0,-z-flight-landing));
  return rise*run/tread;
}
export function stationTrain(p){
  const u=Math.min(1,p.passage/2.95);
  const open=Math.min(1,Math.max(0,(p.passage-3.1)/.8));
  return {x:-72*(1-u)**2,dir:1,open:open*open*(3-2*open)};
}

export function stationArea({x,z}){
  if(z<=topZ)return 'Quai central';
  if(z<0)return Math.abs(x)<3?'Escalier':'Escalator';
  return z<gateZ+1.52?'Portillons':'Hall des départs';
}

export function stationStep(p,dx,dz){
  const x=p.x+dx,z=p.z+dz;
  if(stationSegment(p,{x,z}))return {x,z};
  // Walk sideways along a gate or railing, including at the end of a flight.
  if(dz&&stationSegment(p,{x:p.x,z}))return {x:p.x,z};
  if(dx&&stationSegment(p,{x,z:p.z}))return {x,z:p.z};
  return p;
}

export function stationPosition(){
  return {...booking,y:0,yaw:0,pitch:0,bearing:Math.PI,first:false,path:[],
    walk:{phase:0,weight:0},to:null,passage:0};
}
