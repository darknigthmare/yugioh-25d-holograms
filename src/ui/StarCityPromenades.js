import * as T from 'three';
import { grandstand } from './TravellerSeats.js';
import { trees } from './StarPlaceTrees.js';
import { fireflies } from './StarBreeze.js';
import { gardenWheel } from './StarWheel.js';
import { paperLanterns } from './StarPaperLanterns.js';
import { sailboats } from './StarSailboats.js';
import { cargoWharf,cranes } from './StarWharf.js';

const tau=Math.PI*2, sides=[-1,1];
const ink=0x172b42,slate=0x365073,brass=0xb77941,sand=0xdfbd8b,wood=0x6a3730;
const coral=0xad352e,teal=0x16877c,deep=0x125657;
const sun=0xffcb70,cream=0xffe6a8,pearl=0x98ffe8;

// Align the local Y axis with the segment using the city's YXZ convention.
export function beam(add,a,b,width,color,light=false){
  const [x,y,z]=a,[u,v,w]=b,dx=u-x,dy=v-y,dz=w-z;
  add('box',(x+u)/2,(y+v)/2,(z+w)/2,width,Math.hypot(dx,dy,dz),width,color,
    Math.atan2(dx,dz),light,Math.atan2(Math.hypot(dx,dz),dy));
}

function apron(add,x){
  // Four quarters are enough for near-frustum culling. Their metre-scale
  // paving shares the street's shadows, irradiance, rain and reflections.
  for(const a of sides)for(const b of sides)
    add('tile',x+a*9,-.055,9*b,18,.1,18,0xb0aaa2);
}

function festoon(add,lights,a,b,count,dip){
  let last=a;
  for(let i=1;i<=count;i++){
    const t=i/count;
    const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*dip*t*(1-t):0));
    const point=[x,y,z];
    beam(add,last,point,.027,ink);
    if(i<count){
      lights.push([x,y-.4,z]);
      add('rock',x,y-.4,z,.15,.187,.15,i%3===0?cream:0xff7350,0,true);
    }
    last=point;
  }
}

function crane(add,mid,s,eco){
  const {x:u,z,trolley}=cranes(s),x=mid+u;
  const steel=0x2d3d53,ochre=0xd98a33;
  add('box',x,-.575,z,5.91,2.52,6.85,steel);
  add('box',x,.715,z,5.95,.169,6.89,0x82969c);
  add('box',x,.924,z,4.211,.327,4.19,ink);
  for(const s of sides){
    add('box',x+2.151*s,1.14,z,.164,.77,4.58,ochre);
    add('box',x,1.14,z+2.152*s,4.412,.77,.166,steel);
    if(!eco)for(let k=-4;k<=4;k++){
      add('box',x+2.246*s,1.219,z+k*.479,.043,.346,.192,ink,Math.PI/2,false,.46);
    }
    beam(add,[x+s*1.632,1.17,z-1.436],[x+s*.623,9.361,z-.619],.084,cream);
  }
  for(const d of sides){
    for(const n of sides){
      beam(add,[x+d*1.72,.1,z+n*1.39],[x+d*.66,9.3,z+n*.58],.32,ochre);
    }
    for(let i=0;i<4;i++){
      const y=1+i*2,r=1.54-i*.23,b=i%2?1:-1;
      beam(add,[x+r*b,y,z+r*d*.88],[x-(r-.23)*b,y+2,z+(r-.23)*d*.88],.13,steel);
      add('box',x,y,z+d*r*.88,r*2,.13,.14,ochre);
    }
  }
  add('coin',x,9.16,z,1.76,.64,1.76,steel);
  add('box',x,10.14,z,2.4,1.75,2.2,ochre);
  add('box',x,10.29,z,2.48,.93,2.26,ink);
  for(let i=-1;i<=1;i++)add('box',x+i*.75,10.32,z-1.16,.65,.76,.05,i?0x64899a:cream,0,!i);
  add('box',x,11.02,z,2.87,.17,2.55,steel);
  add('box',x-s*2.37,10.11,z,2.26,1.48,1.94,steel);
  for(const d of sides){
    const zz=z+d*.59;
    for(let i=-3;i<9;i++){
      for(const row of [0,.83]){
        const y=11.4+i*.29+row;
        beam(add,[x+s*i,y,zz],[x+s*(i+1),y+.29,zz],.16,ochre);
      }
      const y=11.4+i*.29;
      beam(add,[x+s*i,y+(i%2?.83:0),zz],[x+s*(i+1),y+.29+(i%2?0:.83),zz],.104,steel);
    }
    beam(add,[x-s*2.7,11,zz],[x,15.46,zz],.094,ink);
    beam(add,[x,15.46,zz],[x+s*8.9,14.74,zz],.069,ink);
    beam(add,[x,11.87,zz],[x,15.46,zz],.14,ochre);
    const dx=mid+trolley;
    add('box',dx,13.592,zz,.828,.28,.238,ink);
    add('coin',dx,13.694,zz,.217,.34,.217,0xcacdd1,0,false,Math.PI/2);
    add('coin',dx,13.694,zz+d*.163,.114,.071,.114,ochre,0,false,Math.PI/2);
    if(!eco&&d>0){
      for(const i of [1,3,5,7]){
        const v=x+s*i;
        const y=11.4+i*.29;
        add('box',v,y,z,.129,.143,1.347,steel);
        add('box',v,y-.116,z,.36,.076,.835,cream,0,true);
      }
    }
  }
  add('box',mid+trolley,13.793,z,.379,.319,1.419,steel);
  add('orb',x,15.53,z,.13,.18,.13,0xff6457,0,true);
}

export function harbour({scene,add,x,champion,eco,label}){
  add('box',x,-.89,0,36,1.68,36,0x522f37);
  apron(add,x);
  const lights=[];
  for(const s of sides){
    crane(add,x,s,eco);
    add('box',x+s*14.578,-.678,19.413,8.205,1.894,2.391,ink);
    for(const k of [10.617,14.4,18.614]){
      add('column',x+s*k,-.734,19.758,.169,2.102,.169,wood);
      add('column',x+s*k,.206,19.758,.219,.122,.219,brass);
    }
    add('column',x+s*16.62,4.36,18.39,.129,9.35,.129,ink);
    festoon(add,lights,[x+s*5.73,7.18,18.12],[x+s*16.62,8.7,18.39],9,1.26);
  }
  for(const z of [-15.6,-11.8,-7.8,-3.9,0,3.9,7.33,14.73,17.5]){
    if(champion&&z===0)continue;
    add('column',x+18.28,.96,z,.22,5.25,.22,wood);
    add('column',x+18.28,3.43,z,.246,.13,.246,brass);
    lights.push([x+18.28,3.86,z]);
    add('rock',x+18.28,3.86,z,.16,.17,.16,0xff8167,0,true);
  }
  // An overhead lantern walk is clear of the track, bridge and sight lines.
  for(const [z,gap,height] of [[-11.42,.74,8.78],[2,3.1,8.33],[16.27,-.67,9.14]]){
    for(const s of sides){
      // On the spectator side tension the wire from the roof, with no
      // post in front of the portraits or the centre stairways.
      if(s>0||z===2)add('column',x+s*18.31,height/2-.23,z+s*gap,.088,height+.57,.088,ink);
      else add('column',x+s*18.31,(height+7.82)/2,z+s*gap,.074,height-7.66,.074,ink);
    }
    festoon(add,lights,[x-18.31,height,z-gap],[x+18.31,height,z+gap],eco?19:25,z===2?1.76:1.28);
  }
  add('box',x-18.71,2.32,2,.56,4.89,5.68,ink);
  for(const h of [.46,3.22,4.81])add('box',x-18.71,h,2,.68,.155,6.22,brass);
  label(x-18.41,4.03,2,5.06,.96,'JETÉE DES LANTERNES',cream,Math.PI/2);
  for(let i=0;i<10;i++){
    add('star',x-18.36,1.22+(i%2)*1.12,-.14+Math.floor(i/2)*1.07,.33,.33,.32,sun,Math.PI/2,true);
  }
  const lanterns=paperLanterns(scene,eco,lights);
  const ships=sailboats(scene,eco);
  const wharf=cargoWharf(scene,x,eco);
  return (t,dusk,eye)=>{
    lanterns(t,dusk,eye);
    ships(t,dusk,eye);
    wharf(t,dusk,eye);
  };
}



export function gardens({scene,add,x,eco,label}){
  const garden=trees(scene.parent||scene,eco);
  // A lower forecourt around the greenhouse. Keep the two lines through
  // the station, glasshouse and bridge perfectly flush for walking.
  add('box',x,-1.23,1.5,53,1.91,46,0x263e48);
  apron(add,x);
  for(const s of sides){
    // A double row of blossom trees and a low herbaceous border.
    const u=x+12.65*s;
    add('box',u,.02,19.41,10.22,.91,2.34,deep);
    add('box',u,.48,18.43,10.32,.19,.53,0xa9bbc0);
    for(let i=0;i<13;i++){
      const px=x+s*(8.23+i*.76);
      garden.crown(px,.924,19.3,.781,.494,i%3?'jade':'rose');
      garden.border(px,.44,18.54,.87,.792,5,0x589555,0);
      if(i%3===0)garden.border(px,.51,18.76,.99,1.48,7,0x30865a);
    }
    for(const i of [9.47,14.58]){
      const px=x+i*s;
      garden.plant(add,px,21.36,8.36+1.1*Math.sin(px),i<10||s>0);
      garden.plant(add,px+1.77*s,25.89,10.71+1.56*Math.cos(px),i>10,'oak');
    }
    for(const depth of [-13.84,16.96]){
      const px=x+s*19.86;
      garden.plant(add,px,depth>0?depth:-12.61,depth>0?6.24:4.7,true);
    }
    // Tree roots stay behind the railings. The row at the station is
    // trimmed below track height, with a footpath behind it at z=-20.3.
    for(let i=0;i<4;i++){
      const px=x+s*(6+i*3.3);
      add('box',px,.28,-18.68,3.27,1.04,1.39,deep);
      add('box',px,.83,-18.68,3.27,.13,1.41,0xc0c7c1);
      for(const q of sides){
        garden.crown(px+q*.72,1.19,-18.73,.744,.61,i%2?'rose':'jade');
        garden.border(px+q*.73,.78,-18.36,.91,.85,5,0x529e43,0);
      }
    }
    // Twin pools of foliage. A canopy of climbing plants frames the
    // entrance to the overlook from either direction.
    const px=x+s*18.75;
    add('box',px,-.12,2.37,1.32,1.1,7.88,deep);
    for(let i=0;i<10;i++){
      const z=2.28+(i-4.5)*.705;
      garden.border(px-s*.35,.43,z,1.13,.97,5,0x94bb4b,0);
      garden.crown(px,.93,z,.66,.54,i%3?'lime':'rose');
      garden.border(px,.67,z,1.11,1.25,7,0x176545);
    }
    for(const z of [-1.47,6.13]){
      add('column',px,1.9,z,.134,4.53,.134,deep);
      for(const h of [.22,3.98])add('coin',px,h,z,.209,.25,.209,0xb7c9c4);
      add('column',px,4.41,z,.164,.59,.164,0xffdb9c,0,true);
      add('cone',px,4.79,z,.29,.26,.29,deep);
      beam(add,[px,2.74,z],[px,3.57,z+(z<0?1:-1)],.108,deep);
      garden.crown(px,2.36,z,.74,1.73,'rose');
    }
    add('box',px,3.8,2.33,.34,.93,7.88,deep);
    add('box',px,3.32,2.33,.5,.057,7.66,pearl,0,true);
    for(let i=0;i<9;i++)garden.border(px,4.09,-1.23+.87*i,1.28,.97,2,0x5ca963,0);
    label(px-.19*s,3.8,2.33,7.17,.82,s>0?'BELVÉDÈRE DES LUCIOLES':'JARDINS DE VERRE',pearl,-s*Math.PI/2);
  }
  for(let i=0;i<5;i++){
    const px=x-18.56,z=-12.3+i*2.09;
    add('box',px,.446,z,1.34,1.36,2.02,deep);
    add('box',px,1.12,z,1.41,.148,2.08,0xb7c9c4);
    if(i>0&&i%2===0)garden.plant(add,px-1.11,z,8.2+i*.42,true);
    for(const side of sides)garden.border(px+.33,1.18,z+side*.51,.98,.69,5,0x43ac7d,0);
    // Wisteria trellis, with separate rib and tie rods.
    add('column',px,3.7,z,.105,5.55,.105,deep);
    beam(add,[px,4.37,z],[px+2.55,6.47,z],.126,deep);
    add('box',px+2.14,6.52,z,5.24,.16,.13,deep);
    for(let k=0;k<4;k++){
      const ax=px+.744+k*1.188;
      garden.crown(ax,6.57,z,.873,.553,k%3?'rose':'jade');
      for(let f=0;f<3;f++)garden.border(ax+Math.cos(f*8.6)*.254,5.35+.24*Math.cos(f*3.22+i),z+.29*f,
        .57,1.33,2,0xae74a5,0);
    }
  }
  for(let j=0;j<7;j++)add('box',x-18.7+j*.719,6.61,-8.12,.075,.103,9.12,0x8eaaa8);
  garden.plant(add,x-23.48,1.28,7.47,false,'oak');
  garden.plant(add,x-21.87,18.24,7.47,true);
  garden.plant(add,x+23.81,1.93,9.23,true);
  const canopy=garden.finish(scene,'Jardins de verre');
  const wheel=gardenWheel(scene,add,eco);
  const swarm=fireflies(scene,x+12,eco);
  return (t,dusk,eye)=>{
    const range=(eye.x-x)**2+eye.z**2;
    canopy(t,dusk,range);
    wheel(t,dusk,eye);
    swarm(t,dusk,range);
  };
}

export function stands(add,label,x,eco,root){
  const s=Math.sign(x),accent=s<0?sun:pearl,paint=s<0?coral:teal;
  const white=0xe7ede9,alloy=0x9caeb7,steel=0x425366;
  const seats=[];
  for(const [index,z] of [-7,11].entries()){
    const px=x+s*18.35;
    for(let tier=0;tier<4;tier++){
      const dx=px+s*(.8+tier*1.14),y=.56+tier*.56;
      add('box',dx,y*.5-.71,z,1.16,y+1.43,9.79,steel);
      add('box',dx-s*.56,y-.04,z,.13,.15,9.81,tier%2?alloy:ink);
      add('box',dx-.724*s,y-.371,z,.332,.183,1.36,alloy);
      add('box',dx-.981*s,y-.496,z,.263,.093,1.36,steel);
      add('box',dx-.9*s,y-.312,z,.036,.03,1.37,accent,0,true);
      for(let j=0;j<10;j++){
        const zz=z+(j-4.5)*.907;
        if(j===4||j===5)continue;
        add('box',dx,y+.108,zz,.62,.129,.675,(tier+j)%3?paint:white);
        if(!eco)add('box',dx+s*.307,y+.38,zz,.66,.54,.076,(tier+j)%3?paint:white,Math.PI/2,false,.119*s);
        if((tier*3+j+index)%5===0||(eco&&j%3===0))continue;
        // The middle aisle remains clear. Facing and height are measured
        // from the top of each bench, including its stepped concrete base.
        const n=j+13*tier+index,shirt=[slate,0x596687,paint,0xaa6057,0x2c8a93,sand,0x9071b2][n%7];
        seats.push({x:dx-s*.058,y:y+.172,z:zz,angle:-Math.PI*s/2+.102*Math.cos(n),
          size:1.04+.095*Math.sin(n),shirt,style:n%4===0?2:n%2});
      }
    }
    for(const dir of sides){
      const zz=z+4.75*dir;
      add('box',px+s*5.29,3.81,zz,.314,9.68,.29,steel);
      beam(add,[px+s*5.29,4.17,zz],[px+s*.21,8.01,zz],.146,alloy);
      beam(add,[px+s*5.29,8.04,zz],[px+s*.21,8.04,zz],.149,steel);
      add('column',px+s*5.29,9.37,zz,.044,3.28,.044,ink);
      add('box',px+s*5.29,10.27,zz-dir*.872,.044,1.22,1.76,paint);
      for(const side of sides)add('star',px+s*5.29+side*.048,10.27,zz-dir*.872,.418,.418,.33,white,Math.PI/2,true);
      for(let j=0;j<3;j++){
        const x=px+s*(.94+j*1.52);
        add('box',x,7.66,zz,1.54,.069,.086,steel);
        beam(add,[x-.75*s,7.69,zz],[x,8.09,zz],.07,alloy);
        beam(add,[x+.75*s,7.69,zz],[x,8.09,zz],.07,alloy);
      }
      const lamp=zz-dir*1.87;
      add('box',px+s*.52,7.64,lamp,.34,.65,1.91,ink);
      for(let k=0;k<5;k++)for(const r of sides)
        add('box',px+s*.33,7.63+r*.141,lamp+(k-2)*.34,.073,.198,.28,cream,0,true);
      // Narrow handrails frame the centre steps.
      beam(add,[px+.54*s,1.09,z+dir*.767],[px+4.4*s,2.964,z+dir*.767],.06,alloy);
      for(const step of [0,2,3]){
        add('box',px+(.54+step*1.14)*s,.731+step*.56,z+dir*.767,.057,.744,.061,alloy);
      }
    }
    // The asymmetric wing shelter also supports the rival's portrait.
    const tail=z+(index?1:-1)*.86;
    for(let i=-6;i<=6;i++){
      const h=8.239+.329*Math.cos(i*.418);
      add('box',px+s*2.65,h,tail+i*.93,.94,.18,5.67,Math.abs(i)===6?paint:white,Math.PI/2,false,-s*.064);
      add('box',px-s*.18,h-.189,tail+i*.93,.098,.244,.946,paint);
      add('box',px-s*.243,h-.263,tail+i*.93,.026,.057,.934,accent,0,true);
    }
    add('box',px+s*5.21,4.68,z,.27,7.43,9.83,ink);
    add('box',px+s*5.021,5.91,z,.123,1.54,8.27,alloy);
    label(px+s*4.941,5.91,z,7.96,1.36,'ARÈNE 0'+(index+1),accent,-s*Math.PI/2);
    for(const h of [3.86,7.04])add('box',px+4.92*s,h,z,.074,.061,9.62,accent,0,true);
    for(let j=-5;j<=5;j++)add('box',px+s*5.02,2.44,z+j*.82,.128,2.88,.716,j%3?slate:paint);
  }
  return grandstand(root,seats,eco);
}
