import { Euler,MathUtils,Quaternion,Vector3 } from 'three';
import { support } from '../content/StarPace.js';
import { deployEquipment } from './TravellerEquipment.js';
const {smoothstep,clamp,lerp}=MathUtils;
const tau=Math.PI*2;
const still={phase:0,weight:0},vacant=[];

// Each host has a small piece of business while waiting. The offsets are
// in the shoulder's space, so the hand still meets the speaker's glasses,
// lapel or headset when the body breathes and turns. X, Y, Z, hand pitch,
// yaw and roll, finger extension, index pointing and gaze elevation.
const rest=[
  [.184,-.117,.428,-1.92,.67,-.29,.29,0,.42], // check the console
  [-.015,-.346,.163,-.914,-.76,-.22,.16,0,-.076], // hip
  [-.078,.102,.181,-2.44,-1.83,-.12,.87,.59,.023], // glasses
  [-.094,-.328,.218,-2.38,-1.49,-.067,.32,0,-.129], // lapel
  [.206,-.084,.398,-1.87,.97,-.31,.54,0,.437], // check the time
  [.069,-.143,.424,-2.13,-.227,.023,.34,0,.216], // loosen the fingers
  [-.076,.103,.112,-2.74,-1.86,-.16,.86,.53,-.003], // headset
  [.097,-.562,.067,-.212,.599,.085,.23,0,-.103], // survey the arena
  [-.041,.17,.221,-2.33,-1.95,-.073,.83,0,-.158], // shade the eyes
  [.073,-.293,.278,-1.574,-.451,-.074,.12,0,.202], // turn the wrist
  [.008,-.003,.386,-2.583,-.291,.164,.93,.61,-.243], // follow the lights
  [-.16,-.043,.338,-2.147,-1.349,.109,.56,0,.171], // inspect fingertips
  [.163,-.187,.412,-1.824,.691,-.317,.46,0,.442] // examine the glove
];
const checksConsole=[0,4];
const smile=[.45,.64,.19,-.11,.65,.49,.09,.08,.56,-.11,.81,.21,.23];
const grip=[.256,.178,.281,.436];

// Contact runs from the heel, across the ball and onto the toe. The
// three pivots come from the bottom ring of the shoe. Keep their ground
// positions fixed while the ankle rolls forward above them.
function soleHeight(angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return .001+Math.max(.092*c-.077*s,.092*c+.1576*s,.084044*c+.199*s);
}
function rollOffset(angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  if(angle<0)return .092*s-.077*(1-c);
  // At this angle the curved tip takes over from the ball of the foot.
  // Match both height and velocity as the pressure centre moves forward.
  return angle<.19?.092*s+.1576*(1-c):.084044*s+.199*(1-c)+.000757;
}

// Solve a pair of articulated segments in the pelvis frame. The ankle's
// horizontal velocity at both ends of flight matches the loaded shoe.
function step({leg,shin,kneecap,ankle,s},phase,weight,drop,sway,open,travel,arc,run,twist,rolling){
  const phi=((phase+(s>0?Math.PI:0))%tau+tau)%tau-Math.PI;
  const rate=travel/Math.PI;
  const start=rolling?-.139-.041*run:0;
  const finish=rolling?.294+.338*run:.021;
  const bias=-.011-.112*run;
  let pitch,z,lift=0;
  if(Math.abs(phi)<=arc){
    const t=.5+.5*phi/arc;
    pitch=start*(1-smoothstep(t,0,.341))+finish*smoothstep(t,.59,1);
    z=-phi*rate+bias+rollOffset(pitch);
  }else{
    const airborne=tau-2*arc;
    const t=((phi<0?phi+tau:phi)-arc)/airborne;
    const u=t*(1-t);
    const heel=smoothstep(t,0,.291)*(1-smoothstep(t,.291,.754));
    pitch=lerp(finish,start,smoothstep(t,.303,.85))+(.316+.418*run)*heel;
    const a=-arc*rate+rollOffset(finish),b=arc*rate+rollOffset(start);
    z=bias+lerp(a,b,t*t*(3-2*t))-airborne*rate*u*(1-2*t);
    lift=16*u*u*(.107+.245*run+(.058+.162*run)*(1-2*t));
  }
  pitch*=weight;
  z=lerp(.071*s,z,weight)+open*s*.142;
  const x=s*(.036+.06*open-.042*weight)-sway;
  const desired=1.016-drop-soleHeight(pitch)-lift*weight;
  const sin=Math.sin(twist),cos=Math.cos(twist);
  const localX=cos*(x+s*.095)-sin*z-s*.095;
  const localZ=cos*z+sin*(x+s*.095);
  // During recovery let the heel tuck under the thigh when the requested
  // stride exceeds the straight leg. Ease into extension to avoid an
  // impact at the knee a frame before touchdown.
  const flight=smoothstep(Math.abs(phi),arc,arc+.277);
  const loosen=weight*flight;
  const margin=.001+.023*loosen;
  const length=.9229-.011*loosen;
  const limit=Math.sqrt(Math.max(.01,length*length-localX*localX-localZ*localZ));
  const correction=Math.max(0,margin-Math.abs(desired-limit));
  const y=Math.min(desired,limit)-correction*correction/(4*margin);
  const span=Math.min(.922999,Math.hypot(localX,y,localZ));
  const hip=Math.acos(clamp((.466**2+span**2-.457**2)/(.932*span),-1,1));
  const angle=Math.acos(clamp((span**2-.466**2-.457**2)/(2*.466*.457),-1,1));
  const balance=Math.atan2(localX,y);
  leg.rotation.set(-Math.atan2(localZ,Math.hypot(localX,y))-hip,0,balance,'ZXY');
  shin.rotation.x=angle;
  kneecap.rotation.x=.5*angle;
  ankle.rotation.set(-leg.rotation.x-angle,0,-balance,'XZY');
  ankle.rotateY(s*(.114+.171*open)*(1-.8*weight)-twist);
  if(pitch)ankle.rotateX(pitch);
}

export function animate(b,{player,id,rank,cadence,cloak,flutter,controls,reduced}){
  const {head,hips,torso,eyes,brows,mouth,tail,fringe,nape,limbs,wing,bays,deck,console:bracer}=b;
  const tilt=[.085,-.072,.106,-.068][rank]??0;
  const elbow=[1.87,.94,1.21,1.86][rank]??.69;
  const strideLength=Math.PI/(player?3.1:4.2)/hips.parent.scale.x;
  const [rx,ry,rz,rpitch,ryaw,rroll,extension,indexLift,lookDown]=rest[id];
  const reading=checksConsole.includes(id);
  const cycle=5.1+id*.103;
  let clock=0,walk=still,speaking=false,greeting=0;
  const plate=new Quaternion(),face=new Quaternion(),slope=new Euler();
  const goal=new Vector3(),armSpace=new Quaternion(),target=new Quaternion();

  function reachFor(arm,forearm,lower,weight,roll=0){
    const upper=.334;
    const span=clamp(goal.length(),.119,upper+lower-.002);
    // In the shoulder plane, bend the elbow towards the ground.
    const yaw=Math.atan2(goal.x,goal.z);
    const pitch=Math.asin(clamp(goal.y/span,-1,1));
    const tilt=Math.acos(clamp((upper**2+span**2-lower**2)/(2*upper*span),-1,1));
    const flex=Math.acos(clamp((span**2-upper**2-lower**2)/(2*upper*lower),-1,1));
    target.setFromEuler(slope.set(-Math.PI/2-pitch,yaw,0,'YXZ'));
    target.multiply(armSpace.setFromEuler(slope.set(0,roll,0)));
    target.multiply(armSpace.setFromEuler(slope.set(tilt,0,0)));
    arm.quaternion.slerp(target,weight);
    target.setFromEuler(slope.set(-flex,0,0));
    forearm.quaternion.slerp(target,weight);
  }
  function pose(progress,{lp=8000,occupied=vacant,active=-1,draw=0,order=0,hit=0}={}){
    hips.parent.cached=false;
    const side=b.side;
    const occupiedHand=b.equipment==='kingdom'?1:reading||player?-1:1;
    const duel=clamp(progress,0,1);
    const recoil=clamp(hit,0,1)*duel;
    const pick=smoothstep(draw,0,1)*duel*(1-recoil);
    const point=smoothstep(order,0,1)*duel*(1-recoil)*(1-pick);
    const release=smoothstep(pick,.754,1);
    const approach=pick*(1-pick);
    const drive=smoothstep(point,.18,.78);
    const t=clock*cadence+.71*id,beat=Math.sin(t*2.39);
    const {phase,weight}=walk;
    const travel=walk.step??strideLength;
    const arc=walk.step?support(travel):Math.PI/2;
    const stride=Math.sin(phase)*weight;
    const loading=Math.cos(phase)*weight;
    const run=smoothstep(walk.step||0,.963,1.43);
    const twist=(.053+.051*run)*stride;
    const sway=Math.sin(t*1.42);
    const restTime=(t/cycle+.27*id)%1;
    const ease=smoothstep(restTime,.067,.261)*(1-smoothstep(restTime,.512,.707));
    const linger=reduced||speaking?0:(1-duel)*(1-greeting)*(1-weight);
    const idle=linger*ease,glance=reading?idle:0;
    const fidget=idle*Math.sin(6.7*t+.33*id);
    const direction=(b.equipment==='kingdom'?1:reading||player?-1:1)*(id===10?.395:id===7?.31:.18);
    const phrase=speaking?smoothstep(Math.sin(t*1.52+.33),-.91,-.17):0;
    const accent=speaking?.14+.86*phrase*(.5+.5*Math.sin(t*3.86)):0;
    const open=speaking?.52+.27*Math.sin(t*13.7)+.21*Math.sin(t*22):0;
    const wink=smoothstep(Math.cos((1.66+.009*(id%4))*t-.33),.985,.999);
    // Keep eyes open in the still poses used by the two campaigns.
    const flinch=smoothstep(recoil,.29,.86);
    const blink=Math.max(flinch,reduced?0:wink);
    const scan=Math.tanh(3*Math.sin(t*2.177+.8*id));
    const focus=speaking?.71:duel?.49:1;
    controls.look.value.set(.055*scan*focus+.323*direction*idle+side*(.107*pick+.079*approach),
      .026-.36*lookDown*idle+.027*beat*focus-.122*pick-.172*approach+.039*point);
    const effort=point+recoil;
    eyes.forEach((e,i)=>{
      const s=i*2-1;
      const listening=(i?.043:-.029)*phrase-.083*idle+.036*fidget;
      e.scale.y=(1-.902*blink)*(1-.148*duel-.091*point+.052*accent+listening);
      controls.lids.value.setComponent(i,e.scale.y);
      e.rotation.z=s*((speaking?tilt*(.53+.47*accent):.05)+.07*point+.206*flinch);
      brows[i].rotation.z=s*(duel*.207+speaking*tilt*(.28+accent)+effort*.134+.096*idle);
      brows[i].position.y=.119-.006*duel+accent*.007+i*.004*phrase-.005*recoil+.002*idle*i-.001*fidget-.004*point;
    });
    const gasp=smoothstep(effort,.31,.89);
    mouth.visible=!!speaking||gasp>0;
    // The lower face follows the jaw bone. Ink, tongue and teeth are
    // painted on the lips in bind coordinates, including in profile.
    const vowel=speaking?(.15+.81*phrase)*open:gasp*(1-.59*recoil);
    const width=.884+.096*smile[id]+.133*accent+.213*point-.215*open*open;
    const curve=smile[id]*(1-duel)+.267*accent-.089*duel-.719*effort;
    controls.voice.value.set(width,vowel,curve,recoil);
    controls.strain.value.set(point,flinch);
    mouth.position.y=.012-.009*vowel;
    mouth.scale.y=1+.07*vowel;
    mouth.rotation.z=.027*accent+.05*recoil*side+.019*tilt*phrase;
    const lateral=(.032-.013*run)*loading+.012*sway*(1-weight)+.047*recoil*side;
    // At a fixed world cadence the taller, wider hosts travel less in
    // hip space. Lower their pelvis according to the squared half-step
    // so the forward shin clears the heel without a crouch at contact.
    const landing=Math.sin(phase)**2;
    const compression=walk.step?.041+.071*landing:.048+.102*travel*travel*landing;
    const bounce=.028+.096*Math.cos(phase-.122)**2;
    const drop=lerp(.009,lerp(compression,bounce,run),weight)+.031*duel+.043*recoil;
    hips.position.set(lateral,1.016-drop,0);
    hips.rotation.y=twist;
    torso.position.y=.073+.005*beat+.009*weight*Math.sin(2*phase-.71);
    torso.rotation.y=.046*sway-.143*accent-.148*stride+.029*loading-twist+side*(.36*duel-.251*recoil)+direction*.36*idle;
    torso.rotation.x=.014*beat+.056*accent+(.049+.164*run)*weight+.053*duel+(rank===3?.24*greeting:0)-.216*recoil;
    torso.rotation.z=.018*sway+.025*accent+.039*loading-.086*recoil*side-.164*direction*idle;
    head.rotation.x=(speaking?.065*phrase*Math.sin(t*5.2):lookDown*idle)+.021*beat+
      greeting*(rank===3?.18:-.12)-(.043+.138*run)*weight-.04*duel+.31*pick+.19*approach-.099*recoil;
    head.rotation.y=(player?.04:.103)*Math.sin(t*1.66)+direction*idle+.13*accent+.118*stride-side*.31*duel;
    head.rotation.z=speaking?tilt*(.24+.19*sway):.022*sway+.043*point+.154*recoil*side+tilt*idle-.062*pick*side;
    // Both eyes track the same point. Counterturn while the face is
    // addressing the player or holding an opponent's gaze.
    if(speaking||duel){
      controls.look.value.x-=.47*(head.rotation.y+torso.rotation.y);
      controls.look.value.y+=.39*(head.rotation.x+torso.rotation.x-.31*pick);
    }
    tail.rotation.x=.053*beat+.31*weight+.047*stride-.22*recoil;
    tail.rotation.z=.042*sway-.103*stride;
    nape.rotation.x=.032*beat+.16*weight+.068*stride-.159*recoil;
    nape.rotation.z=.023*sway-.074*stride;
    for(let i=0;i<2;i++){
      const gust=Math.sin(t*3.23+i*.76);
      fringe[i].rotation.x=.023*gust+.092*weight-.061*pick+.168*recoil;
      fringe[i].rotation.z=.041*sway-.087*stride+.012*gust;
    }
    flutter(clock,weight,phase);
    cloak.rotation.x=.048+.267*weight+.041*Math.sin(clock*3)-.45*torso.rotation.x;
    cloak.rotation.z=-.064*stride+.024*Math.sin(clock*2.1);
    // Folding bays overlap in a fan in town and peel apart in sequence.
    const ready=smoothstep(duel,0,.81);
    const spread=.096+.904*ready-.062*weight*(1-ready);
    wing.rotation.z=side*(-1.33+1.26*spread);
    wing.rotation.y=side*(.12-.18*ready);
    wing.scale.set(.73+.27*ready,.69+.31*ready,.71+.29*ready);
    wing.position.set(side*(.126-.053*ready),.018,0);
    deck.rotation.z=.14*side;
    deck.rotation.x=.04+.13*ready;
    deck.position.y=.013+.013*release;
    deck.position.z=.006*release;
    controls.life.value=lp===null?-1:clamp(Math.round(lp),0,99999);
    controls.consoleLight.value.set(smoothstep(duel,.088,.71),.5+.69*Math.sin(clock*5.2)+release+.47*drive);
    for(let i=0;i<5;i++){
      const blade=bays[i],a=i-2;
      const factor=.072+.928*smoothstep(duel,.045*i,.69+.061*i)-.051*weight*(1-ready);
      blade.position.set(side*(.064+.129*i*factor),.011*a*a*factor,.021*i*(1-factor));
      blade.rotation.z=side*a*.167*factor;
      controls.pads.value[i]=i===active?2:occupied.includes(i)?1:0;
    }
    deployEquipment(b,duel);
    // Pose the console first. The free hand then aims at its actual
    // deck slot, including torso twist and the current folding angle.
    for(let i=0;i<2;i++){
      const limb=limbs[side===1?1-i:i];
      const {arm,forearm,wrist,fingers,thumb,thumbTip,s}=limb;
      step(limb,phase,weight,drop,lateral,duel,travel,arc,run,twist,walk.step);
      const equipped=s===side;
      const raise=speaking&&s===1;
      const waiting=s===occupiedHand?idle:0;
      const emphasis=raise?.32+.68*accent:0;
      arm.rotation.z=s*(.169+.036*beat+(raise&&rank===1?.26+.22*accent:0));
      arm.rotation.x=(.109+.294*run)*weight-(.304+.36*run)*stride*s-.081*loading*s-(raise?.33+.61*accent:.039);
      arm.rotation.y=raise&&rank===3?-.71:0;
      forearm.rotation.x=-lerp(equipped?.52:.23,.483+run*.749,weight)+.041*beat-.228*stride*s;
      forearm.rotation.y=0;
      forearm.rotation.z=0;
      if(raise){
        forearm.rotation.x-=elbow*(.69+.31*phrase);
        forearm.rotation.z=rank===3?-.71:.2*Math.sin(t*3.2);
      }
      wrist.rotation.x=(.05*stride+.11*loading)*s;
      wrist.rotation.z=s*.081+(raise?.28*Math.sin(t*3.3):0);
      wrist.rotation.y=emphasis*(rank===3?.054:rank===0?-.41:.47);
      if(waiting){
        goal.set(rx,ry+.006*fidget,rz);
        reachFor(arm,forearm,.287,waiting,-s*(id===7?.89:id===6||id===2?.627:.43));
        if(player)forearm.rotateY(1.34*waiting);
        target.copy(arm.quaternion).multiply(forearm.quaternion).invert().multiply(
          face.setFromEuler(slope.set(rpitch+.028*fidget,ryaw+.034*fidget,rroll+.017*fidget,'YXZ')));
        const angle=2*Math.acos(clamp(Math.abs(target.w),0,1));
        wrist.quaternion.slerp(target,waiting*(angle>1.17?1.17/angle:1));
      }
      if(greeting&&s===1){
        arm.rotation.z+=greeting*(rank===1?.93:.31);
        arm.rotation.x-=greeting*(rank===2?1.18:.79);
        forearm.rotation.x-=elbow*greeting;
        forearm.rotation.z+=greeting*(rank===3?-.79:.31*Math.sin(clock*6));
        wrist.rotation.z+=.43*greeting*Math.sin(clock*8);
      }
      if(duel){
        const d=duel*(.985+.015*Math.sin(clock*3));
        arm.rotation.x=lerp(arm.rotation.x,equipped?-.73:-.21,d);
        arm.rotation.z+=s*((equipped?.28:.19)*d+(equipped?.107:.241)*recoil);
        arm.rotation.y+=s*(equipped?-.54:.08)*d;
        forearm.rotation.x=lerp(forearm.rotation.x,equipped?-1.31:-.93,d)-(equipped?.167:.442)*recoil;
        forearm.rotation.z-=s*(equipped?.83:.41)*d;
        wrist.rotation.y-=s*d*.18;
      }
      if(equipped){
        // Counter-rotate the hinge as the arm comes up. Both the left and
        // right trays unfold outwards, away from the jacket and free hand.
        plate.copy(torso.quaternion).multiply(arm.quaternion).multiply(forearm.quaternion).invert();
        face.setFromEuler(slope.set(-.84+.025*beat-1.11*glance,side*(.074-.481*glance),side*.058,'XYZ'));
        plate.multiply(face);
        bracer.rotation.set(0,side*1.41,side*.17);
        bracer.quaternion.slerp(plate,Math.max(ready,glance));
      }else if(pick||point){
        const weight=pick?pick+.534*approach:point;
        const elbow=limbs[side===1?1:0].forearm;
        if(pick){
          // Approach from above the tray before closing on the top edge.
          // Use the lifted Deck as the reference for the last few mm.
          goal.set(-side*(.141+.072*approach),.041+.071*approach,.112+.176*approach-.001*release)
            .applyQuaternion(deck.quaternion).add(deck.position)
            .applyQuaternion(bracer.quaternion).add(bracer.position)
            .applyQuaternion(elbow.quaternion).add(elbow.position)
            .applyQuaternion(elbow.parent.quaternion).add(elbow.parent.position).sub(arm.position);
        }else{
          const wind=point*(1-point);
          goal.set(-.101*s+.412*wind*s,.056+.322*wind,.752-1.024*wind)
            .applyQuaternion(armSpace.copy(torso.quaternion).invert());
        }
        reachFor(arm,forearm,pick?.287:.388,weight,pick?-.67*approach*s:-.327*(1-point)*s);
        if(pick){
          // Lay the hand parallel to the packet. Its index and thumb close
          // on opposite sides of the lip for either arm configuration.
          target.copy(arm.quaternion).multiply(forearm.quaternion).invert()
            .multiply(elbow.parent.quaternion).multiply(elbow.quaternion)
            .multiply(bracer.quaternion).multiply(deck.quaternion)
            .multiply(armSpace.set(-.5,.5*side,.5*side,.5));
          wrist.quaternion.slerp(target,weight);
        }else{
          wrist.rotation.y-=s*point*.15;
          wrist.rotation.x+=.39*point*(1-point);
          wrist.rotation.z+=s*.21*(drive-point);
        }
      }
      // These rings rotate along the bend bisector, keeping the outside
      // of the elbow round when the hand comes up near the face.
      limb.crook.quaternion.identity().slerp(forearm.quaternion,.5);
      const relax=clamp(Math.max(s===1?Math.max(emphasis,greeting):0,duel*(equipped?.46:1),waiting*extension),0,1);
      const held=equipped?0:pick;
      const command=equipped?0:drive+waiting*indexLift;
      const loosen=equipped?.37:1;
      thumb.rotation.z=-s*(.19+.23*relax-.246*held);
      thumb.rotation.x=-.18-.29*relax+.62*held-.125*(equipped?0:release);
      thumbTip.rotation.z=-s*(.27-.18*relax+.18*command);
      thumbTip.rotation.x=.081*beat+.088*relax;
      for(let i=0;i<4;i++){
        const {base,middle,tip}=fingers[i];
        const gesture=emphasis*Math.sin(t*4.77+i*1.21)+waiting*Math.sin(t*7.52+i*.91)+.15*weight*Math.sin(phase+.46*i);
        const bend=command*(i===3?-.17:1);
        const close=equipped?.102*release:smoothstep(pick,.531+.076*i,.741+.076*i);
        const load=equipped?drive*.109+.191*recoil:close*grip[i];
        const flex=(1-.76*relax)*(.52-.073*i)+.052*gesture+load+.068*weight;
        base.rotation.x=-(i-1.5)*(.052+.097*relax)*loosen*(1-.96*held-.41*command);
        base.rotation.z=-s*(.76*flex+1.16*bend+(.049+.023*i)*held);
        middle.rotation.z=-s*(flex+.059*beat+.97*Math.max(0,bend)+.056*gesture)*(1-.89*held);
        tip.rotation.z=-s*(.64*flex+.71*Math.max(0,bend)+.048*gesture)*(1-.72*held);
      }
    }
  }
  return {
    duelPose:pose,
    update(t,movement=still,talking=false,salute=0,duel=0){
      clock=reduced?id:t;walk=movement;speaking=talking;greeting=salute;
      pose(duel);
    }
  };
}
