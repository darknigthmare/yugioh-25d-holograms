// The southern promenade branches from the east suspension bridge. Its gate
// and the playable rendezvous share their coordinates with the 3D scenery.
export const clockGate={x:94,z:13.85,halfWidth:2.3};
export const clockBasin={x:87,z:36,r:4};
export const clockCourt={left:75.5,right:98.5,top:25.2,bottom:51.6};
export const cafeFloor={left:71.019,right:74.17,top:40.847,bottom:46.733};
export const cafeDoor={left:cafeFloor.right,right:clockCourt.left,top:42.689,bottom:44.891};
export const cafeTitle='Café de l’Horloge';
export const clockScreen={
  id:'clock-screen',kind:'clock-screen',title:'TV du Café · Localisation',
  x:70.501,z:43.79,stand:{x:72.431,z:43.79},district:2
};
export const clockSquare={
  id:'clock-square',kind:'clock-square',title:'Place de l’Horloge',
  x:87,z:45,stand:{x:87,z:47.25},district:2
};

export function inClockCafe(p){
  if(!(p.x>=cafeFloor.left&&p.x<clockCourt.left))return false;
  const room=p.x<=cafeFloor.right?cafeFloor:cafeDoor;
  return p.z>=room.top&&p.z<=room.bottom;
}

export function inClockSquare(p){
  if(p.z<clockCourt.top)return p.z>clockGate.z&&Math.abs(p.x-clockGate.x)<=clockGate.halfWidth;
  return p.x>=clockCourt.left&&p.x<=clockCourt.right&&p.z<=clockCourt.bottom||inClockCafe(p);
}

// Tangent strips let both manual and guided walks follow the curved coping
// without crossing the water. Each adjacent strip shares an entire edge.
export const clockFloors=[{
  left:clockGate.x-clockGate.halfWidth,right:clockGate.x+clockGate.halfWidth,
  top:clockGate.z,bottom:clockCourt.top
},cafeFloor,cafeDoor];
const {x,z,r}=clockBasin,clearance=r+.42;
const breaks=[0,.35,.60,.78,.9,.97,1].map(t=>t*clearance);
clockFloors.push({...clockCourt,bottom:z-clearance},{...clockCourt,top:z+clearance});
for(let i=1;i<breaks.length;i++){
  const a=breaks[i-1],b=breaks[i],h=Math.sqrt(clearance*clearance-a*a);
  for(const [top,bottom] of [[z-b,z-a],[z+a,z+b]]){
    clockFloors.push({left:clockCourt.left,right:x-h,top,bottom},
      {left:x+h,right:clockCourt.right,top,bottom});
  }
}
