import { meetings } from '../content/StarMeetings.js';
import { pedestrianRoute,streetSegment } from '../content/StarWalkways.js';
import { distance } from '../content/StarCircuit.js';

// Keep to the left on shared bridge spans. At an angled exit, only move
// the waypoint if both adjacent segments still clear the door jambs.
function lane(from,goal,champion){
  const path=pedestrianRoute(from,goal,champion);
  for(let i=0;i<path.length-1;i++){
    const a=path[i-1]||from,b=path[i+1],p=path[i];
    const width=.84/(distance(a,b)||1);
    const q={x:p.x+(b.z-a.z)*width,z:p.z-(b.x-a.x)*width};
    if(streetSegment(a,q,champion)&&streetSegment(q,b,champion))path[i]=q;
  }
  return path;
}

// Reserve a gap at the doors. On two straight legs the closest approach
// is the projection onto their relative velocity over the shared interval.
function crossing(a,b){
  const track=b.path||[];
  let t=0,i=-1,j=-1,x=a.x,z=a.z,u=b.x,v=b.z;
  while(i<a.path.length||j<track.length){
    const p=a.path[i],q=track[j];
    const d=p?Math.hypot(p.x-x,p.z-z)/a.speed:i<0?a.delay-t:Infinity;
    const e=q?Math.hypot(q.x-u,q.z-v)/b.speed:j<0?(b.delay||0)-t:Infinity;
    const w=Math.min(d,e);
    if(w>1e-8){
      const ax=p?(p.x-x)/d:0,az=p?(p.z-z)/d:0;
      const bx=q?(q.x-u)/e:0,bz=q?(q.z-v)/e:0;
      const dx=ax-bx,dz=az-bz;
      const h=Math.max(0,Math.min(w,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz||1)));
      if(Math.hypot(x-u+h*dx,z-v+h*dz)<1.17)return {x:u+bx*h,z:v+bz*h,index:i};
      x+=ax*w; z+=az*w; u+=bx*w; v+=bz*w; t+=w;
    }
    if(d<=w)i++;
    if(e<=w)j++;
  }
}

// Changing the hour halfway across a bridge can leave two rivals in
// the same lane. Give way, then try the adjoining lane when standing
// still would block someone coming from the opposite direction.
function pass(p,entered,champion){
  const conflict=()=>{
    for(const q of entered){
      const hit=crossing(p,q);
      if(hit)return hit;
    }
  };
  const hit=conflict();
  if(!hit)return true;
  for(let n=1;n<=12;n++){
    p.delay=n*.36;
    if(!conflict())return true;
  }
  p.delay=0;
  const i=hit.index,a=p.path[i-1]||p,b=p.path[i];
  if(!b)return false;
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  for(const d of [1.32,1.92,2.52])for(const offset of [0,.5,-.5,1,-1])for(const side of [-1,1]){
    const angle=yaw+side*(Math.PI/2+offset);
    const q={x:hit.x+d*Math.sin(angle),z:hit.z+d*Math.cos(angle)};
    if(!streetSegment(a,q,champion)||!streetSegment(q,b,champion))continue;
    p.path.splice(i,0,q);
    for(let n=0;n<6;n++){
      p.delay=n*.62;
      if(!conflict())return true;
    }
    p.delay=0;
    p.path.splice(i,1);
  }
  return false;
}

// Graphics quality changes rebuild the scene. The walkers belong to this
// visit, so keep their routes independent of the renderer and the save.
const walks=new WeakMap();

export function cityRivals(state){
  if(walks.has(state))return walks.get(state);
  let guests=[],active=[],period,round;
  function plan(next,departing){
    const count=state.history.length;
    if(next===period&&round===count)return guests;
    const advanced=round!=null&&round<count;
    period=next;
    round=count;
    guests=meetings(state,period);
    // Keep the canonical destinations immutable. The map, journey planner
    // and signature check all rely on the same appointment objects.
    active=guests.map(goal=>{
      const from=active.find(p=>p.index===goal.index)||
        (advanced||departing?.index===goal.index?goal.venue:null);
      if(!from||distance(from,goal)<1e-6)return goal;
      const path=lane(from,goal,state.champion);
      return {...goal,x:from.x,z:from.z,goal,path,delay:0,
        speed:(next==='rain'?3.76:2.33)+.078*(goal.index%5)};
    });
    const entered=active.filter(v=>!v.goal);
    const queue=active.filter(v=>v.goal).sort((a,b)=>a.path.length-b.path.length);
    for(const p of queue){
      if(!pass(p,entered,state.champion)){
        // A rival already on the narrow approach takes precedence over
        // an earlier reservation coming from the open square.
        const q=entered.find(v=>v.goal&&crossing(p,v));
        if(q){
          const delay=q.delay;
          q.delay=0;
          const others=entered.filter(v=>v!==q);
          if(!pass(p,others,state.champion)||!pass(q,[...others,p],state.champion))q.delay=delay;
        }
      }
      entered.push(p);
    }
    for(const p of queue){
      p.metres=p.path.reduce((d,q,i)=>d+distance(i?p.path[i-1]:p,q),0);
    }
    return guests;
  }
  function step(dt,view,focus){
    if(view==='photo'||view==='talk'||!dt)return active;
    for(const [i,p] of active.entries()){
      if(!p.goal)continue;
      const progress=dt*(view==='await-rival'&&focus?.rapid||1);
      const delay=Math.min(p.delay,progress);
      p.delay-=delay;
      let budget=(progress-delay)*p.speed;
      while(p.path.length&&budget>0){
        const q=p.path[0],d=distance(p,q);
        const travel=Math.min(d,budget);
        p.metres=Math.max(0,p.metres-travel);
        budget-=travel;
        if(d>travel){
          p.x+=(q.x-p.x)*travel/d;
          p.z+=(q.z-p.z)*travel/d;
        }else{
          p.x=q.x;
          p.z=q.z;
          p.path.shift();
        }
      }
      if(!p.path.length)active[i]=p.goal;
    }
    return active;
  }
  const route={plan,step,get moving(){return active.some(v=>v.goal);},get active(){return active;}};
  walks.set(state,route);
  return route;
}
