import { pavilionDisplay } from './StarPavilions.js';
import { greenhouse } from './StarGreenhouse.js';
import { beam } from './StarCityPromenades.js';

const sides=[-1,1];
const brass=0xb77941,iron=0x20364c,ink=0x112237,oak=0x633336;
const gold=0xffc460,ivory=0xffe6c6,mint=0x74ffe0,glass=0x277c7a;
// The visitor can move from the street into the full depth of both halls.
function entrance(add,label,x,sign,tint,frame){
  const slab=(...args)=>add('box',...args);
  for(const z of [18.5,29.3]){
    slab(x,6.12,z,14.67,1.4,.85,iron);
    for(const dy of [-1,1])slab(x,6.12+dy*.68,z,14.71,.12,1.08,brass);
  }
  label(x,6.12,18.05,8.08,1.21,sign.toUpperCase(),tint,Math.PI);
  for(const s of sides){
    // Both exhibition cases continue the lintel beyond the jambs. Their
    // fronts are in the same display atlas as the cards on the stadium.
    const wing=x+s*9.094;
    slab(wing,3.2,18.55,3.24,6.84,.706,iron);
    slab(wing,5.979,18.229,3.136,.773,.504,ink);
    slab(wing,6.47,18.36,3.86,.193,1.335,0xd3d9d4);
    slab(wing,6.337,17.836,2.857,.062,.07,0xffebb5,0,true);
    slab(wing,.828,18.337,3.255,1.67,.636,frame);
    for(const d of sides){
      slab(wing+d*1.498,3.134,18.092,.15,6.22,.316,0xb7c4c5);
      slab(wing+d*1.398,3.566,17.924,.055,3.894,.04,tint,0,true);
    }
    slab(x+s*3.59,2.77,18.5,.51,5.55,.91,frame);
    slab(x+s*3.5,2.77,18.03,.095,5.46,.08,tint,0,true);
    for(const h of [.46,5.1])slab(x+s*3.59,h,18.5,.74,.46,.98,brass);
    add('star',x+5.25*s,6.17,17.92,.43,.43,.45,tint,0,true);
    for(const q of sides){
      add('column',x+s*6.79,3.1,24+q*5.45,.31,6.21,.31,iron);
      add('column',x+s*6.79,.51,24+q*5.45,.384,.91,.384,brass);
    }
    for(let i=0;i<5;i++){
      const radius=1.47;
      const a=i*Math.PI/10,b=a+Math.PI/10;
      const p=a=>[x+s*(1.85+radius*Math.cos(a)),3.94+radius*Math.sin(a),18.11];
      beam(add,p(a),p(b),.14,brass);
    }
  }
  add('tile',x,-.214,24,14,.42,12,frame===oak?0x704443:0x427981);
  slab(x,-.86,24,14,.91,12,iron);
}

function workshop({add,x,eco}){
  const slab=(...args)=>add('box',...args);
  const steel=0x5c7583,slate=0x20364d,alloy=0xc5cace;
  slab(x,3.11,29.643,14,6.22,.72,ink);
  for(const s of sides){
    const dx=x+s*5.25;
    slab(dx,2.77,18.5,3.17,5.54,.71,oak);
    slab(x+s*6.92,3.18,24,.44,6.4,11.86,oak);
    slab(x+s*3.61,8.11,24,12.85,.29,8.32,slate,Math.PI/2,false,s*.393);
    for(let i=0;i<7;i++)
      slab(x+s*3.61,8.11,18+i*2,.19,.53,8.33,steel,Math.PI/2,false,s*.393);
    slab(x+s*3.61,8.06,17.81,.22,.11,8.33,alloy,Math.PI/2,false,s*.393);
    for(const z of [18.5,29.62])for(let i=0;i<8;i++){
      const h=(8-i)*.353;
      slab(x+s*(i+.5)*.873,6.71+h*.5,z,.882,h,.147,iron);
      if(i<6)slab(x+s*(i+.5)*.873,6.969+h*.337,z-.097,.089,h*.811,.081,steel);
    }
    const height=11.2+s*1.41;
    add('trunk',dx,(height+6.85)*.5,26.8,1.11,height-6.85,1.11,oak);
    for(let i=0;i<3;i++){
      const y=height-i*.94;
      add('column',dx,y,26.8,.872,.33,.872,i%2?iron:steel);
    }
    add('column',dx,height+.173,26.8,.72,.034,.72,ink);
    for(const z of [20.085,24.085,28.085]){
      beam(add,[x+s*6.521,5.277,z],[x+s*3.761,7.939,z],.163,steel);
      beam(add,[x+s*5.288,6.548,z],[x,9.359,z],.133,alloy);
      const u=x+s*2.761;
      slab(u,7.139,z,.073,1.944,.085,steel);
      slab(u,6.054,z,.576,.128,1.624,alloy);
      slab(u,5.954,z,.491,.078,1.573,ivory,0,true);
      if(!eco)for(let k=-2;k<=2;k++)slab(u,5.91,z+.336*k,.509,.086,.049,steel);
      if(s>0)slab(x,6.591,z,13.32,.169,.173,slate);
    }
  }
  add('coin',x,8.03,18.11,1.13,.37,1.13,brass,0,false,Math.PI/2);
  add('coin',x,8.03,17.89,.94,.18,.94,iron,0,false,Math.PI/2);
  add('star',x,8.03,17.77,.68,.68,.57,gold,0,true);
}

export function buildHall(options){
  const {scene,add,d,label,eco}=options;
  const {x,index}=d;
  const green=index===2;
  entrance(add,label,x,d.sites[1].title,green?mint:gold,green?glass:oak);
  const display=pavilionDisplay(scene,add,x,green,eco);
  const glasshouse=green?greenhouse(options):workshop(options);
  return (t,night,eye,wet)=>{
    const range=(eye.x-x)**2+(eye.z-24)**2;
    display(t,night,range);
    glasshouse?.(t,night,range,wet);
  };
}
