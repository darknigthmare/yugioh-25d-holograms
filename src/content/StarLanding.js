import { boardFlight,deckStep } from './StarFlight.js';

// Local metres on the island, measured from the axis of the tower.
// A pair of overlapping quays keeps the sea below the player, with a
// 48 cm rail setback for shoulders and shoes. No coordinates are saved.
export const apron=Object.freeze({
  y:3.26,left:-10.08,right:10.08,front:-32.24,back:-13.41,
  end:26.8,low:-23.66,high:-17.73
});
export const landingStops=Object.freeze([
  {id:'lift',label:'Ascenseur',x:0,z:-14.75,action:'Monter'},
  {id:'radio',label:'Poste radio',x:23.47,z:-20.695,action:'Écouter'},
  {id:'dock',label:'Quai de service',x:-23.47,z:-20.695,action:'Observer'}
].map(stop=>Object.freeze(stop)));

const margin=.48;
const {left,right,front,back,end,low,high}=apron;
const apronWidth=right-left-2*margin;
export const landingArea=apronWidth*(back-front-2*margin)+(2*end-2*margin-apronWidth)*(high-low-2*margin);
const clamp=(x,a,b)=>Math.max(a+margin,Math.min(x,b-margin));
const line=x=>Math.abs(x)<=right-margin;
const cross=z=>z>=low+margin&&z<=high-margin;
export function onLanding({x,z}){
  return Number.isFinite(x)&&Number.isFinite(z)&&
    (line(x)&&z>=front+margin&&z<=back-margin||cross(z)&&Math.abs(x)<=end-margin);
}
export function landingPoint(x,z,last){
  if(line(x)||last&&line(last.x)&&!cross(last.z)){
    return {x:clamp(x,left,right),z:clamp(z,front,back)};
  }
  return {x:clamp(x,-end,end),z:clamp(z,low,high)};
}

export function land(){
  return {...boardFlight(),x:0,z:-29.62,yaw:Math.PI,bearing:0,pitch:-.086,ashore:true,destination:null};
}
export function islandTarget(point,goal){
  point.lookout=null;
  point.track=!!goal?.id;
  if(!goal||!onLanding(goal)){
    point.destination=point.aim=null;
    return;
  }
  const transfer=!cross(point.z)&&!line(goal.x)||!line(point.x)&&!cross(goal.z);
  point.aim=transfer?{x:0,z:(low+high)*.5}:{x:goal.x,z:goal.z};
  point.destination=transfer?{x:goal.x,z:goal.z}:null;
}
export function moveAshore(point,dt,guided,keys,stick,reduced){
  const before=point.aim;
  if([...'jlik','home'].some(key=>keys.has(key)))point.track=false;
  const orient=before&&point.track;
  const dx=orient?before.x-point.x:0,dz=orient?before.z-point.z:0;
  const foot=deckStep(point,dt,guided,keys,stick,reduced,landingPoint);
  if(orient&&Math.hypot(dx,dz)>.01){
    // On the last few metres, face the panel directly even if a diagonal
    // approach started from the edge of the pier.
    const tail=!point.destination&&Math.hypot(point.x-before.x,point.z-before.z)<3.47&&
      landingStops.find(s=>s.x===before.x&&s.z===before.z);
    const heading=tail?tail.x?-Math.sign(tail.x)*Math.PI/2:Math.PI:Math.atan2(-dx,-dz);
    const delta=heading-point.yaw;
    const factor=reduced?1:1-Math.exp(-7.23*dt);
    point.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*factor;
    point.pitch+=((tail&&!tail.x?-.17:-.026)-point.pitch)*factor;
  }
  if(point.destination&&before&&!point.aim){
    if(Math.hypot(point.x-before.x,point.z-before.z)<.001)point.aim=point.destination;
    point.destination=null;
  }
  return foot;
}
export function pierHint(point){
  const d=stop=>Math.hypot(stop.x-point.x,stop.z-point.z);
  const target=point.destination||point.aim;
  const post=target?landingStops.find(s=>s.x===target.x&&s.z===target.z):
    landingStops.find(s=>d(s)<(s.x?3.04:2.06));
  const distance=d(post||landingStops[0]);
  return {post:post||landingStops[0],distance,near:!target&&!!post};
}
