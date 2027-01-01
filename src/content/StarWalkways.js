import { clipFloor,covered } from './WalkSegments.js';
import { clockFloors,clockGate,inClockSquare } from './StarClockSquare.js';
import { aquariumFloors,aquariumGate,inAquarium } from './StarAquarium.js';

// Floor rectangles are shared by free movement, tap-to-walk, camera limits
// and guided routes. Their intersections are doors, never open water.
export const quayZ=11;
export const bridgeHalfWidth=2.85;
export const arcadeZ=29.85, arcadeHalfWidth=1.89;
export const basinCentres=[-94,-54,-17,17,54,94];
export const terraces=[
  {id:'astrolabe',x:-60,z:30,title:'Esplanade du couchant',district:1,
    text:'Depuis la pierre du cadran, on peut lire les étoiles à rebours. La plus basse se reflète dans la Jetée des lanternes.'},
  {id:'orbits',x:60,z:30,title:'Observatoire des marées',district:2,
    text:'Les six anneaux du grand instrument se superposent. Leur centre pointe droit vers la fenêtre de la Serre des prismes.'}
].map(place=>({...place,kind:'vista'}));

export const schools=[
  {id:'classic',title:'Cour des origines',x:-33,z:24.83,skills:'Sacrifice · Rituel · Fusion'},
  {id:'extra',title:'Cour de l’Extra Deck',x:33,z:24.83,skills:'Synchro · Xyz · Lien'}
].map(place=>({...place,kind:'school'}));

export const docks=[
  {id:'club',x:0,title:'Ponton du Club',hue:0xffdf8f},
  {id:'lanterns',x:-60,title:'Ponton du couchant',hue:0xff9865},
  {id:'tides',x:60,title:'Ponton des marées',hue:0x63ffe4}
].map((place,index)=>({...place,index,kind:'dock',z:53,stand:{x:place.x,z:50.74}}));

function rectangle(x1,x2,z1,z2){
  return {left:Math.min(x1,x2),right:Math.max(x1,x2),top:z1,bottom:z2};
}
const inside=(r,p)=>p.x>=r.left&&p.x<=r.right&&p.z>=r.top&&p.z<=r.bottom;
const gallery=rectangle(-12.15,12.15,22,46.2);
const foyer=rectangle(-1.54,1.54,17.6,22);
const boulevards=[rectangle(-17.6,17.6,-17.6,17.6),gallery,foyer,
  rectangle(-3.4,3.4,-28.5,-17.6),rectangle(-6.4,6.4,-28.5,-19)];
const spans=[],arcades=[],seafront=[];
for(const {x} of docks)seafront.push(rectangle(x-9.56,x+9.56,49.4,53.35));
for(const s of [-1,1]){
  const x=s*120;
  boulevards.push(
    rectangle(s*17.6,s*28.5,-3.4,3.4),rectangle(s*19,s*28.5,-6.4,6.4),
    rectangle(x-17.6,x+17.6,-17.6,17.6),rectangle(x-3.2,x+3.2,17.6,19),rectangle(x-6.4,x+6.4,19,28.5)
  );
  spans.push(rectangle(s*17.6,s*102.4,quayZ-bridgeHalfWidth,quayZ+bridgeHalfWidth),
    rectangle(s*50.7,s*69.3,3.4,36.6));
  arcades.push(rectangle(s*12.15,s*50.7,arcadeZ-arcadeHalfWidth,arcadeZ+arcadeHalfWidth),
    rectangle(s*24.3,s*41.7,21.5,39.6));
  // Two doors on either side of the Club's back wall. The other piers
  // each have a straight gangway through the arch behind the astrolabe.
  seafront.push(rectangle(s*7.43,s*9.15,46.2,49.4),
    rectangle(s*60-2.57,s*60+2.57,36.6,49.4));
}
const valley=[rectangle(-106.5,106.5,-93,-89),rectangle(-106.5,106.5,-63,-57)];
for(const x of basinCentres){
  valley.push(rectangle(x-12.5,x+12.5,-76,-47),rectangle(x-2.3,x+2.3,-89,-76));
  if(Math.abs(x)===54)valley.push(rectangle(x-3,x+3,-47,3.4));
}
const floors=[...boulevards,...spans,...arcades,...seafront,...valley,...clockFloors,...aquariumFloors];
const finalFloors=[...floors,rectangle(-102.4,-91,-3.2,3.2),rectangle(-101,-91,-6.4,6.4)];
export const inClub=p=>p.z>17.6&&(inside(gallery,p)||inside(foyer,p));
export const onArcade=p=>arcades.some(r=>inside(r,p))&&Math.abs(p.x)<50.7&&!inClub(p);
export const onBridge=p=>Math.abs(p.x)>17.6&&Math.abs(p.x)<102.4&&spans.some(r=>inside(r,p));
export const terraceAt=p=>onBridge(p)&&Math.abs(Math.abs(p.x)-60)<=9.3?terraces[+(p.x>0)]:null;
export const nearestDock=p=>docks[p.x< -30?1:p.x>30?2:0];
export const onPier=p=>seafront.some(r=>inside(r,p));
export const inValley=p=>p.z<3.4&&valley.some(r=>inside(r,p));

export function accessible(p,champion=false) {
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&(champion?finalFloors:floors).some(r=>inside(r,p));
}

// Place a temporary street performance on one uninterrupted slab. The
// caller supplies the furthest points reached by the actors and lens.
// Prefer the existing bearing and keep the encounter in the same aisle.
// The original post, walkable area and interaction coordinates never move.
export function streetFrame(p,left,right,back,front){
  const facing=p.angle||0;
  let best,cost=Infinity;
  for(let turn=0;turn<4;turn++){
    const angle=Math.PI/2*turn;
    const c=Math.round(Math.cos(angle)),s=Math.round(Math.sin(angle));
    const x0=Math.min(-c*left,c*right)+Math.min(-s*back,s*front);
    const x1=Math.max(-c*left,c*right)+Math.max(-s*back,s*front);
    const z0=Math.min(s*left,-s*right)+Math.min(-c*back,c*front);
    const z1=Math.max(s*left,-s*right)+Math.max(-c*back,c*front);
    const change=1-Math.cos(facing-angle);
    for(const r of floors){
      if(r.right-r.left<x1-x0||r.bottom-r.top<z1-z0)continue;
      const x=Math.max(r.left-x0,Math.min(p.x,r.right-x1));
      const z=Math.max(r.top-z0,Math.min(p.z,r.bottom-z1));
      const score=(x-p.x)**2+(z-p.z)**2+change*(p.goal?1:9);
      if(score>=cost||!streetSegment(p,{x,z}))continue;
      best={x,z,angle};
      cost=score;
      if(!score)return best;
    }
  }
  return best||{x:p.x,z:p.z,angle:facing};
}
// A diagonal stride can end on a pier yet pass through a corner of the
// club wall. Test the entire segment, including where two rooms meet.
export function streetSegment(p,q,champion=false){
  if(!accessible(q,champion))return false;
  const rooms=champion?finalFloors:floors;
  if(rooms.some(r=>inside(r,p)&&inside(r,q)))return true;
  const spans=[];
  for(const r of rooms){
    const span=clipFloor(p,q.x-p.x,q.z-p.z,r);
    if(span)spans.push(span);
  }
  return covered(spans);
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function corridors(rooms){
  const stops=[];
  for(const [i,r] of rooms.entries())for(let j=0;j<i;j++){
    const a=rooms[j], l=Math.max(a.left,r.left),u=Math.max(a.top,r.top);
    const b=Math.min(a.bottom,r.bottom),right=Math.min(a.right,r.right);
    if(l<=right&&u<=b)stops.push({x:(l+right)/2,z:(u+b)/2});
  }
  // Nodes sharing a rectangle are connected by a safe straight segment.
  // Cache all routes between fixed doorways for the lifetime of the map.
  // A stop can belong to three rooms on a shared edge. Resolve those
  // memberships once, even on the many short steps around the reservoirs.
  const doors=stops.map(a=>rooms.filter(r=>inside(r,a)));
  const links=stops.map((a,i)=>stops.map(b=>doors[i].some(r=>inside(r,b))?distance(a,b):Infinity));
  const via=links.map(row=>row.map((_,j)=>j));
  for(let k=0;k<stops.length;k++)for(let i=0;i<stops.length;i++){
    const row=links[i],first=row[k],next=links[k];
    if(first===Infinity)continue;
    for(let j=0;j<stops.length;j++){
      const cost=first+next[j];
      if(cost<row[j]){
        row[j]=cost;
        via[i][j]=via[i][k];
      }
    }
  }
  function nearby(p){
    const indices=[];
    for(let i=0;i<doors.length;i++)if(doors[i].some(r=>inside(r,p)))indices.push(i);
    return indices;
  }
  return (p,q)=>{
    if(rooms.some(r=>inside(r,p)&&inside(r,q)))return [q];
    let best=Infinity,from,to;
    const exits=nearby(q);
    for(const i of nearby(p)){
      const entry=distance(p,stops[i]);
      for(const j of exits){
        const cost=entry+links[i][j]+distance(stops[j],q);
        if(cost<best){best=cost;from=i;to=j;}
      }
    }
    if(from===undefined)return [];
    const path=[];
    let last=p;
    for(let i=from;;i=via[i][to]){
      const next=stops[i];
      if(distance(last,next)>.0001&&distance(next,q)>.0001)path.push({...next});
      last=next;
      if(i===to)break;
    }
    path.push(q);
    return path;
  };
}
const route=corridors(floors), championRoute=corridors(finalFloors);
const plaza=p=>inClockSquare(p)||inAquarium(p);
// The curved basin has many short tangent strips. Collapse the strip
// crossings to visible waypoints so the camera stays steady around it.
function acrossSquare(p,path,champion){
  const steps=[];
  for(let i=0;i<path.length;i++){
    let target=path[i];
    const gate=target.x<0?aquariumGate:clockGate;
    if(target.x===gate.x&&target.z===gate.z&&i+1<path.length){
      // Approach the turn from the middle of the bridge instead of
      // gradually pushing the player's shoulder against the railing.
      const before=!plaza(p)&&Math.abs(p.x-gate.x)>4;
      const after=plaza(p)&&Math.abs(path[i+1].x-gate.x)>4;
      if(before||after)target={x:gate.x,z:quayZ};
    }else if(plaza(p)){
      for(let j=path.length-1;j>i;j--){
        const q=path[j];
        if(plaza(q)&&streetSegment(p,q,champion)){target=q;i=j;break;}
      }
    }
    steps.push(target);
    p=target;
  }
  return steps;
}
export function pedestrianRoute(p,q,champion=false){
  if(!accessible(p,champion)||!accessible(q,champion))return [];
  const path=(champion?championRoute:route)(p,q);
  if(!plaza(p)&&!plaza(q))return path;
  if(streetSegment(p,q,champion))return [q];
  return acrossSquare(p,path,champion);
}
