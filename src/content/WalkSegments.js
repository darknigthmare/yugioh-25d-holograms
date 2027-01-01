// Clip the walking segment p + t * (dx,dz), 0 <= t <= 1, to one floor.
// For an angled bridge, use coordinates in its local frame.
export function clipFloor(p,dx,dz,r){
  if(!dx&&(p.x<r.left||p.x>r.right)||!dz&&(p.z<r.top||p.z>r.bottom))return;
  const x1=dx?((dx>0?r.left:r.right)-p.x)/dx:0;
  const z1=dz?((dz>0?r.top:r.bottom)-p.z)/dz:0;
  const x2=dx?((dx>0?r.right:r.left)-p.x)/dx:1;
  const z2=dz?((dz>0?r.bottom:r.top)-p.z)/dz:1;
  const start=Math.max(0,x1,z1),end=Math.min(1,x2,z2);
  if(start<=end)return {start,end};
}

// Shared thresholds can give slightly different parameters in two local
// coordinate systems. Only absorb floating point error, never a real gap.
export function covered(spans){
  let reach=0;
  for(const {start,end} of spans.sort((a,b)=>a.start-b.start)){
    if(start>reach+1e-10)return false;
    reach=Math.max(reach,end);
    if(reach>=1-1e-10)return true;
  }
  return false;
}
