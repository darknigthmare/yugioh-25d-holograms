import { getSceneryOutput } from '../audio.js';
import { basinCentres, onBridge, onPier } from '../content/StarWalkways.js';
import { inClub } from '../content/StarClub.js';
import { landAt, islands } from '../content/BeaconStory.js';
import { sheltered } from './StarRain.js';
import { transitDuration } from '../content/StarTransit.js';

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

// Return one nearby source at a time. Travelling twice as fast raises the
// pitch of the motor and changes the spray.
export function cityAcoustics(p,yaw,weather,sluice){
  const {x,z}=p;
  if(inClub(p))return null;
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

export function transportAcoustics(view,focus,elapsed){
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
  falls:[[1090,1840,.093,.71],[224,283,.14,.8]],
  fountain:[[2560,3200,.058,1.1],[846,718,.12,2.1]],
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
