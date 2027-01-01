import { getSceneryOutput } from '../audio.js';
import { basinCentres, onBridge, onPier } from '../content/StarWalkways.js';
import { inClub } from '../content/StarClub.js';
import { landAt, islands } from '../content/BeaconStory.js';
import { sheltered } from './StarRain.js';
import { transitDuration } from '../content/StarTransit.js';
import { clockBasin,clockScreen,inClockCafe,inClockSquare } from '../content/StarClockSquare.js';
import { inAquarium,lagoon,tank } from '../content/StarAquarium.js';
import { escalatorX,platformEdge,stationTrain,topZ } from '../content/StarStation.js';

const key='ygo_bay_sound_v1';
const clamp=value=>Math.max(0,Math.min(value,1));
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
const fields=['cavern','water','gravel','grass','leaves','ridge'];

// A direction is relative to the camera. Reduce hard panning at the
// listener's feet so walking through a source never swaps ears abruptly.
function source(p,yaw,x,z,kind,reach=18,power=1){
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  if(d>=reach)return null;
  const pan=.86*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,d);
  return {kind,pan,level:power*(1-d/reach)**1.25};
}

// Sheltered sources use the same short noise buffer as the street. The
// counter, glass entrance and fountain have distinct centres in the scene.
function squareSound(p,yaw,weather){
  if(inClockCafe(p)){
    const {x,z}=clockScreen;
    const steam=source(p,yaw,x-.2,z-3.032,'steam',4.26,.62);
    const tv=source(p,yaw,x,z,'fan',8,.28);
    return steam?.level>(tv?.level||0)?steam:tv;
  }
  const {x,z}=clockBasin;
  const spray=source(p,yaw,x,z,'fountain',20,weather==='rain'?.83:1);
  if(sheltered(p))return null;
  if(weather==='rain'||spray?.level>.56)return spray;
  const surf=source(p,yaw,p.x,52.8,'water',7,.56);
  if(surf?.level>(spray?.level||0))return surf;
  const tree=source(p,yaw,74.329,limit(p.z,26.432,36.421),'leaves',7,.49);
  return tree?.level>(spray?.level||0)?tree:spray;
}

// A pump hums under the sheltered nursery. Follow the rim of the
// larger tank so its water is audible along both side galleries.
function tankSound(p,yaw,weather){
  const wet=weather==='rain'&&!sheltered(p);
  const reef=source(p,yaw,lagoon.x,lagoon.z,'bubbles',9.72,wet?.66:.9);
  const {x,z,rx,rz}=tank;
  const a=Math.atan2((p.x-x)/rx,(p.z-z)/rz);
  const pool=source(p,yaw,x+.878*rx*Math.sin(a),z+.864*rz*Math.cos(a),
    'aquarium',11.4,wet?.63:.971);
  const bay=wet?null:source(p,yaw,p.x,52.8,'water',7,.64);
  if(reef?.level>Math.max(pool?.level||0,bay?.level||0))return reef;
  return bay?.level>(pool?.level||0)?bay:pool;
}

// Return one nearby source at a time. Travelling twice as fast raises the
// pitch of the motor and changes the spray.
export function cityAcoustics(p,yaw,weather,sluice){
  const {x,z}=p;
  if(inClub(p))return null;
  if(inClockSquare(p))return squareSound(p,yaw,weather);
  if(inAquarium(p))return tankSound(p,yaw,weather);
  if(sluice){
    const falls=source(p,yaw,limit(x,-22,22),-94,'falls',14);
    if(falls)return falls;
    const fountain=source(p,yaw,limit(x,9.18,15.31),19.09,'fountain',10);
    if(fountain)return fountain;
    const lock=source(p,yaw,(x<0?-1:1)*54,limit(z,-40.2,0),'water',8,.76);
    if(lock)return lock;
  }
  if(sheltered(p))return null;
  if(z< -45){
    for(const [i,u] of basinCentres.entries()){
      const field=source(p,yaw,u,-72,fields[i],17);
      if(field)return field;
    }
  }
  if(weather==='rain')return null;
  if(onBridge(p)||onPier(p))return {kind:'water',pan:.22,level:.72};
  if(x>103)return source(p,yaw,132,2,'leaves',25);
  if(x< -103)return source(p,yaw,-132,2,'water',25);
  return null;
}

export function islandAcoustics(p,yaw){
  const land=landAt(p);
  if(land<0)return {kind:'ridge',pan:-.21,level:.66};
  if(land===0)return source(p,yaw,0,14,'water',23);
  const centre=islands[land];
  return source(p,yaw,centre.x,centre.z,land===1?'leaves':'ridge',25);
}

// Follow the train in station coordinates. The arrival clock starts on
// the stairs and is already past the door animation in reduced motion.
function stationSound(p){
  const yaw=p.yaw||0;
  if(p.passage>0&&p.passage<3.9){
    const train=stationTrain(p),x=limit(p.x,train.x-28.5,train.x+28.5);
    const speed=clamp(1-p.passage/2.95);
    const sound=source(p,yaw,x,platformEdge,train.open?'door':'rail',29,train.open?.6:.26+.75*speed);
    if(sound)return {...sound,speed};
  }
  if(p.z<=topZ)return source(p,yaw,p.x,platformEdge,'fan',14,.39);
  const side=limit(p.x/2.5,-1,1)*escalatorX;
  return source(p,yaw,side,limit(p.z,topZ,0),'fan',19,.42);
}

export function transportAcoustics(view,focus,elapsed){
  if(view==='concourse'&&focus)return stationSound(focus);
  // The shop's ceiling projector runs above the display counter.
  if(view==='shop'&&focus)return source(focus,focus.yaw||0,0,-4.962,'fan',17,.31);
  if(view==='rail'){
    const since=elapsed-.86,remaining=transitDuration-.86-elapsed;
    const speed=clamp(Math.min(since,remaining)/.98);
    const cabin=!!focus.passenger;
    return speed>0?{kind:'rail',level:cabin?.59:.88,speed,pan:cabin?.14:0,cabin}:
      {kind:'door',level:cabin?.8:.57,pan:remaining<0?.65:-.65};
  }
  if(view==='sea'||view==='crossing'||view==='strait'){
    const fraction=view==='crossing'?clamp(elapsed/focus.duration):0;
    const speed=view==='sea'?focus.pose.speed:view==='crossing'?
      4*fraction*(1-fraction):clamp(elapsed*.92);
    if(speed<.04)return view==='sea'?{kind:'water',pan:0,level:.6}:null;
    const deck=view==='sea'&&focus.deck;
    return {kind:'engine',level:(.42+.58*speed)*(deck?.7:1),speed,pan:limit((focus?.turn||0)*.18,-.34,.34)};
  }
  return null;
}

// Cutoffs in Hz, gain and resonance. Only noise and mechanical vibration.
// Every layer stops on the audio clock, independent of the animation loop.
const textures={
  water:[[446,1940,.077,.71],[2810,1203,.039,1.3]],
  aquarium:[[176,373,.107,.82],[970,1730,.044,1.12]],
  bubbles:[[135,191,.077,1.11],[1254,2920,.057,3.68],[741,1382,.042,2.1]],
  falls:[[1090,1840,.093,.71],[224,283,.14,.8]],
  fountain:[[2560,3200,.058,1.1],[846,718,.12,2.1]],
  steam:[[3780,5550,.058,.88],[2230,3280,.051,1.64]],
  fan:[[162,169,.128,3.8],[623,571,.059,.97]],
  leaves:[[3010,1570,.051,.77],[4300,4950,.022,2.2]],
  ridge:[[422,279,.093,1.62],[820,1440,.043,3.8]],
  cavern:[[137,104,.14,4.1],[620,799,.021,7.3]],
  gravel:[[1100,550,.084,.95],[2590,3870,.019,2.32]],
  grass:[[785,1469,.071,.93],[1940,2410,.032,1.71]],
  door:[[4140,688,.067,1.1],[172,68,.13,1.39]],
  engine:[[249,381,.14,.87],[867,1661,.065,.72]],
  rail:[[155,218,.107,1.21],[840,619,.061,1.23]]
};
export function playScenery(sound,step=0){
  if(!sound||!Object.hasOwn(textures,sound.kind)||!(sound.level>0))return null;
  const {kind,cabin}=sound;
  const speed=clamp(sound.speed||0);
  try{
    const audio=getSceneryOutput();
    if(!audio)return null;
    const {ctx,out,noise}=audio,t=ctx.currentTime;
    const motor=kind==='rail'||kind==='engine',door=kind==='door';
    const duration=motor?.71:door?.39:1.34;
    const gain=ctx.createGain(),pan=limit(sound.pan||0,-.96,.96);
    const end=t+duration,attack=door?.046:motor?.145:.38;
    const envelope=gain.gain;
    envelope.setValueAtTime(0,t);
    envelope.linearRampToValueAtTime(clamp(sound.level),t+attack);
    envelope.setValueAtTime(clamp(sound.level),end-attack*1.1);
    envelope.linearRampToValueAtTime(0,end);
    let panner;
    try{
      panner=ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan,t);
      panner.connect(out);
    }catch{panner=null;}
    gain.connect(panner||out);
    const frequency=1+.088*Math.sin(2.4*step);
    const offset=.071*(1+Math.sin(4.3*step));
    for(const [from,to,level,q] of textures[kind]){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
      src.buffer=noise;
      filter.type='bandpass';
      filter.Q.setValueAtTime(q,t);
      const scale=motor?(.62+.52*speed)*(cabin?.59:1):frequency;
      filter.frequency.setValueAtTime(from*scale,t);
      filter.frequency.exponentialRampToValueAtTime(to*scale,end);
      amp.gain.setValueAtTime(level,t);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(gain);
      src.start(t,offset);
      src.stop(end);
    }
    if(motor){
      const base=kind==='rail'?82+71*speed:45+53*speed;
      const motorGain=ctx.createGain(),rotor=ctx.createOscillator();
      rotor.type='triangle';
      rotor.frequency.setValueAtTime(base,t);
      rotor.frequency.linearRampToValueAtTime(base*(1.021+.025*Math.cos(step*2)),end);
      motorGain.gain.setValueAtTime(.034,t);
      rotor.connect(motorGain);
      motorGain.connect(gain);
      rotor.start(t);
      rotor.stop(end);
    }
    return ()=>{
      const now=ctx.currentTime;
      if(now>=end)return;
      try{
        envelope.cancelAndHoldAtTime(now);
        envelope.linearRampToValueAtTime(0,now+.017);
      }catch{gain.disconnect();}
    };
  }catch{return null;}
}

export function campaignSound(win,play=playScenery){
  let enabled=true,active=null,previous=null,last='',next=0,tick=0;
  try{enabled=win.localStorage.getItem(key)!=='off';}catch{}
  function silence(){
    previous?.();active?.();previous=active=null;
    next=0;last='';
  }
  // No intervals, retained AudioContext, or looped sources while the world
  // is covered. Skip missed pulses after a slow frame or a hidden tab.
  function sample(now,source){
    if(!enabled||now<next)return;
    const sound=source();
    if(!sound){silence();next=now+180;return;}
    if(sound.kind!==last)silence();
    last=sound.kind;
    const motor=last==='rail'||last==='engine';
    previous?.();
    previous=active;
    active=play(sound,++tick);
    next=now+(motor?580:last==='door'?900:1120);
  }
  function toggle(button){
    enabled=!enabled;
    silence();
    try{win.localStorage.setItem(key,enabled?'on':'off');}catch{}
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=caption();
  }
  const caption=()=>enabled?'Ambiance des lieux activée':'Ambiance des lieux coupée';
  const button=attr=>`<button type="button" data-${attr}="scenery" aria-pressed="${enabled}">${caption()}</button>`;
  return {sample,button,toggle,silence,get enabled(){return enabled;}};
}
