import { railStops,transitDuration } from '../content/StarTransit.js';

// The district identifiers predate the valley stops. Physical line order
// matters both for turning at a terminus and for the strip maps on the signs.
export const railLine=[...railStops].sort((a,b)=>a.station.x-b.station.x);
const timetable=[...railLine,...railLine.slice(1,-1).reverse()];
const dwell=3.6, leg=dwell+transitDuration, ramp=.23;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){
  const u=clamp(t);
  return u*u*(3-2*u);
}

// Integral of a trapezoidal speed profile. The two ramps meet the stopped
// position at speed zero and, unlike a sine wave, cruise at constant speed.
function distance(t){
  const u=clamp(t);
  if(u<ramp)return u*u/(2*ramp*(1-ramp));
  if(u>1-ramp)return 1-(1-u)*(1-u)/(2*ramp*(1-ramp));
  return (u-ramp/2)/(1-ramp);
}

function pose(from,to,u,open=0,closing=false){
  const a=from.station.x,b=to.station.x;
  return {x:a+(b-a)*distance(u),dir:Math.sign(b-a),open,closing};
}

// The public shuttle shares the player's clock. It stops at all five
// platforms. The doors interlock before traction and after braking.
export function localTrain(t){
  const stops=t/leg,index=Math.floor(stops);
  const a=(index%timetable.length+timetable.length)%timetable.length;
  const from=timetable[a],to=timetable[(a+1)%timetable.length];
  const seconds=t-index*leg,closing=seconds>dwell-.92&&seconds<dwell;
  const open=smooth((seconds-.08)/.55)*smooth((dwell-.14-seconds)/.57);
  return pose(from,to,(seconds-dwell)/transitDuration,open,closing);
}

// Choosing a destination reserves a direct trip, including when a guided
// walk continues from the other platform. Duration and skip are unchanged.
const departure=.86,arrival=transitDuration-.86;
export function expressTrain({from,to},elapsed){
  const open=smooth((departure-.13-elapsed)/.57)+smooth((elapsed-arrival-.09)/.55);
  const ride=pose(railStops[from],railStops[to],(elapsed-departure)/(arrival-departure),open,elapsed<departure);
  ride.phase=elapsed<departure?'Fermeture des portes':elapsed<arrival-.85?'Trajet direct':
    elapsed<arrival?'Entrée en gare':'Ouverture des portes';
  return ride;
}

function stopTime(stop,dir){
  const i=railLine.indexOf(stop);
  return (dir<0&&i!==0?timetable.length-i:i)*leg;
}

export function railService(start,reduced){
  let offset=stopTime(start,1),stop=null,until=0;
  return (view,t,elapsed,zone,focus,frame)=>{
    if(frame)return {x:frame.rail,dir:-1,open:0};
    if(reduced)return view==='rail'?expressTrain(focus,0):localTrain(stopTime(zone,1)+1);
    if(view==='rail'){
      const ride=expressTrain(focus,elapsed);
      // A skip cuts to the same dwell as a complete trip. The next local
      // starts at the destination, not back at the old ambient clock.
      stop=railStops[focus.to];
      until=stopTime(stop,ride.dir)+.86;
      offset=until-t;
      return ride;
    }
    if(view==='station'){
      if(stop!==zone){
        const train=localTrain(t+offset);
        const remaining=zone.station.x-train.x;
        // A cut to the platform skips the wait for the next local. If one
        // is already braking on this platform, keep its distance and speed.
        const arrivalTime=stopTime(zone,Math.sign(remaining)||train.dir);
        let phase=.08+.55*train.open;
        if(remaining){
          const prev=railLine[railLine.indexOf(zone)-Math.sign(remaining)];
          const fraction=Math.abs(remaining/(prev.station.x-zone.station.x));
          phase=-transitDuration*Math.min(ramp,Math.sqrt(2*ramp*(1-ramp)*fraction));
        }
        offset=arrivalTime+phase-t;
        until=arrivalTime+1;
        stop=zone;
      }
      offset=Math.min(offset,until-t);
    }else stop=null;
    return localTrain(t+offset);
  };
}
