import { distance, gate, pedestrianRoute } from './StarCircuit.js';
import { onBridge, onArcade, onPier, nearestDock, docks, inValley } from './StarWalkways.js';
import { railZone, railArrival, transitDuration } from './StarTransit.js';
import { crossingTime } from './StarFerries.js';

// There is no northbound path behind the Club. Even the two central
// fields are served by a side pier, at the end of their own valley gate.
const pier=p=>inValley(p)?docks[p.x<0?1:2]:nearestDock(p);

function transfer(spot,place,preference,reduced){
  if(!preference||preference==='foot'||['boarding','embark'].includes(place.kind))return {};
  if((place.kind==='valley'||place.valley)&&inValley(spot))return {reason:'valley'};
  if(place.kind==='dock')return {reason:'pier'};
  if(preference==='sea'){
    const start=pier(spot),end=pier(place);
    if(start===end)return {reason:'same-pier'};
    return {start,end,from:start.title,to:end.title,seconds:reduced?2:crossingTime(start,end)};
  }
  if(preference==='train'){
    if(['vista','school'].includes(place.kind)||onBridge(spot)||onArcade(spot)||onPier(spot))
      return {reason:'promenade'};
    const from=railZone(spot),to=railZone(place);
    if(from===to)return {reason:'same-station'};
    return {start:from.station,end:to.station,from:from.title,to:to.title,seconds:reduced?2:transitDuration};
  }
  return {};
}

function walk(start,end,champion){
  const steps=pedestrianRoute(start,end,champion);
  if(!steps.length)return null;
  let metres=0,last=start;
  for(const p of steps){metres+=distance(last,p);last=p;}
  return {metres,points:metres?[start,...steps]:[]};
}

// From the valley a closer landing on the chart can mean a long detour
// on foot. Compare the public walking paths to the actual gangways.
export function closestBerth(state){
  let best=nearestDock(state.spot),distance=Infinity;
  for(const dock of docks){
    const path=walk(state.spot,gate(dock),state.champion);
    if(path&&path.metres<distance){best=dock;distance=path.metres;}
  }
  return best;
}

// A shortcut must be reachable on both sides. The planner and controller
// share the boarding thresholds and the final interaction point.
export function planJourney(state,place,preference,reduced=false){
  if(!place?.title)return null;
  const {spot,champion}=state,end=gate(place);
  const direct=walk(spot,end,champion);
  if(!direct)return null;
  const ride=transfer(spot,place,preference,reduced);
  const foot=reason=>({place,end,mode:'foot',reason,metres:direct.metres,
    walks:direct.metres?[direct.points]:[],ride:null});
  if(!ride.start)return foot(ride.reason);
  const train=preference==='train';
  const gap=distance(spot,ride.start);
  const ready=train?gap<3.15:gap<=3.15;
  const arrival=train?railArrival(ride.end.district):gate(ride.end);
  const first=ready?{metres:0,points:[]}:walk(spot,gate(ride.start),champion);
  const last=walk(arrival,end,champion);
  if(!first||!last)return foot('promenade');
  // At zone seams, the nominal departure point can be farther away
  // than the destination itself. Avoid walking back past the goal.
  if(Math.max(first.metres,last.metres)>=direct.metres)return foot('shorter');
  const walks=[first.points,last.points].filter(p=>p.length);
  return {place,end,mode:preference,metres:first.metres+last.metres,walks,ride};
}
