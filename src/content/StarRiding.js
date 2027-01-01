// Distances are local to the circuit. Driving never changes a campaign save.
export const ridingCircuit=Object.freeze({radius:28,straight:120,width:11,length:240+56*Math.PI});
import { ridingMachines,runnerProfile } from './StarRidingCatalogue.js';
export { ridingMachines,runnerProfile } from './StarRidingCatalogue.js';
export const ridingLaneLimit=machine=>Math.max(.35,Math.min(4.1,ridingCircuit.width/2-runnerProfile(machine).width/2-.55));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const number=(v,f=0)=>Number.isFinite(v)?v:f;
export function ridingPoint(distance,lane=0){
  const {length,radius:r,straight:s}=ridingCircuit;
  let u=((number(distance)%length)+length)%length,x,z,dx,dz,bend=0;
  if(u<s){x=-s/2+u;z=r;dx=1;dz=0;}
  else if((u-=s)<Math.PI*r){const a=u/r;x=s/2+r*Math.sin(a);z=r*Math.cos(a);dx=Math.cos(a);dz=-Math.sin(a);bend=1;}
  else if((u-=Math.PI*r)<s){x=s/2-u;z=-r;dx=-1;dz=0;}
  else{u-=s;const a=u/r;x=-s/2-r*Math.sin(a);z=-r*Math.cos(a);dx=-Math.cos(a);dz=Math.sin(a);bend=1;}
  if(bend){const a=Math.atan2(Math.abs(dx),Math.abs(dz));bend=Math.min(1,(Math.PI/2-a)*r/4);}
  const offset=clamp(number(lane),-4.1,4.1);
  return {x:x-dz*offset,y:.035+offset*.17*bend,z:z+dx*offset,
    yaw:Math.atan2(-dx,-dz),bank:.17*bend,dx,dz};
}
export function boardRiding(machine='yusei-go'){
  return {distance:0,lane:-1.55,speed:0,steer:0,travel:0,elapsed:0,paused:false,cruise:false,first:false,
    machine:ridingMachines.some(m=>m.id===machine)?machine:ridingMachines[0].id};
}
export function ridingStep(p,dt,keys=new Set(),controls={}){
  if(p.paused||p.inspection)return false;
  let time=clamp(number(dt),0,.1);
  if(!time)return false;
  const held=(...names)=>names.some(k=>keys.has(k));
  const gas=Boolean(controls.gas||held('arrowup','z','w'));
  const brake=Boolean(controls.brake||held('arrowdown','s',' '));
  const steer=clamp(number(controls.steer)+Number(held('arrowright','d'))-Number(held('arrowleft','q','a')),-1,1);
  while(time>1e-8){
    const step=Math.min(time,1/120),was=p.speed;
    const target=gas?42:p.cruise?22:0;
    const acceleration=brake?-16:gas&&p.speed<target?7.4:p.cruise&&p.speed<target?5.1:-1.55-.0021*p.speed*p.speed;
    p.speed=clamp(p.speed+acceleration*step,0,42);
    const travelled=(was+p.speed)*.5*step;
    p.distance=(p.distance+travelled)%ridingCircuit.length;
    p.travel+=travelled;p.elapsed+=step;
    p.steer+=(steer-p.steer)*(1-Math.exp(-step*8));
    const edge=ridingLaneLimit(p.machine);
    p.lane=clamp(p.lane+p.steer*Math.min(4.6,p.speed*.18)*step,-edge,edge);
    time-=step;
  }
  return p.speed>.001;
}
export function ridingTelemetry(p){
  return {speed:Math.round(p.speed*3.6),lap:Math.floor(p.travel/ridingCircuit.length)+1,
    metres:Math.floor(p.travel),progress:Math.round(p.distance/ridingCircuit.length*100)};
}
