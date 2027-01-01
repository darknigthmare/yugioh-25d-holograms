import * as T from 'three';
import { rearOffset } from './BeaconCourts.js';
import { islands } from '../content/BeaconStory.js';

const sides=[-1,1],tau=2*Math.PI;
const gold=0xcb8844,brass=0xf5c775,cream=0xffdb94,ivory=0xffebc3,ink=0x182338;
const red=0x9f3434,clay=0xd25534,oak=0x713b33,plaster=0xe6b788;
const green=0x216865,jade=0x48a986,moss=0x519c53,leaf=0x89c356,mint=0x85ffdc;
const purple=0x4b3678,blue=0x314d83,violet=0x955ab7,pearl=0xffbdff;
const stone=0x47506e,rock=0x343f58;

export function coastalTowns({add,label,eco,obstacles,buildings=[]}){
  const block=(...args)=>add('box',...args);
  const post=(x,y,z,r,h,c,l=false)=>add('pillar',c,x,y,z,r,h,r,0,0,0,l);
  const lamp=(x,y,z,c,r=.2)=>add('shard',c,x,y,z,r,1.66*r,r,0,0,0,true);
  function beam(a,b,w,c,lit=false){
    const [x,y,z]=a,[u,v,q]=b,dx=u-x,dy=v-y,dz=q-z;
    block(c,(x+u)/2,(y+v)/2,(z+q)/2,w,Math.hypot(dx,dy,dz),w,
      Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy),0,lit);
  }
  function span(a,b,n,drop,light,rope){
    const at=i=>{
      const t=i/n;
      return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t-4*t*(1-t)*drop,a[2]*(1-t)+b[2]*t];
    };
    for(let i=0;i<n;i++){
      const p=at(i);
      beam(p,at(i+1),.057,rope);
      if(!i)continue;
      block(gold,p[0],p[1]-.12,p[2],.062,.24,.062);
      lamp(p[0],p[1]-.4,p[2],i%2?light:ivory,.172);
    }
  }
  function sign(x,y,z,w,text,tint){
    block(ink,x,y,z+.64,w+.14,1.18,.47);
    for(const s of sides){
      block(brass,x,y+s*.58,z+.64,w+.58,.14,.56);
      block(gold,x+s*1.61,y,z,.27,.87,1.46);
    }
    block(ink,x,y,z-.64,w+.14,1.18,.47);
    for(const s of sides)block(brass,x,y+s*.58,z-.64,w+.58,.14,.56);
    label(x,y,z+.893,w,1.08,text.toUpperCase(),tint);
    label(x,y,z-.893,w,1.08,text.toUpperCase(),tint,Math.PI);
  }

  // Working quay. The hoists stand on piles behind the market, well
  // outside the gangways to the other two islands.
  function port(){
    for(const s of sides){
      const x=s*19.7;
      block(rock,x,-1.62,1,7.36,3.28,17.4);
      block(oak,x,.04,1,7.48,.24,17.58);
      for(let j=0;j<4;j++){
        const z=5.81-j*3.48,shade=[clay,red,0x297382,red][j];
        const h=3.82+(j%3)*1.3;
        const px=x+s*(j%2)*.82;
        obstacles.push({x:px,z,r:2.41});
        block(plaster,px,h*.5,z,4.27,h,3.27);
        buildings.push({region:0,x:px-s*2.15,y:.04,z,h:h-.06,w:3.26,angle:-s*Math.PI/2});
        if(j===0||j===3)buildings.push({region:0,x:px,y:.04,z:z+(j===0?1.65:-1.65),
          h:h-.06,w:4.19,angle:j===0?0:Math.PI});
        for(const q of sides){
          block(shade,px,h+.78,z+q*.96,5.1,.24,2.52,0,q*.61);
          block(oak,px-s*2.19,h+.72,z+q*.86,.21,.23,2.16,0,q*.61);
          block(oak,px-s*2.16,h*.5,z+q*1.48,.16,h,.16);
        }
        block(brass,px,h+1.54,z,5.24,.17,.16);
        for(const y of [2.4,h-.09])block(oak,px-s*2.16,y,z,.17,.18,3.31);
        for(const q of sides){
          block(oak,px-s*2.17,h-1.11,z+q*.61,.083,1.42,.97);
          block(cream,px-s*2.24,h-1.11,z+q*.61,.061,1.12,.77,0,0,0,true);
          block(oak,px-s*2.29,h-1.11,z+q*.61,.063,1.24,.073);
        }
        block(oak,px-s*2.16,1.14,z,.14,2.21,1.24);
        for(let i=-3;i<=3;i++){
          block(i%2?shade:ivory,px-s*2.69,2.38,z+.459*i,.46,.142,1.62,Math.PI/2,s*-.32);
          block(i%2?shade:ivory,px-s*3.43,2.01,z+.459*i,.46,.31,.16,Math.PI/2);
        }
        lamp(px-s*2.41,1.74,z+1.1,cream,.21);
      }
      // Fishing slips, hull fenders, end windows and cargo make the
      // waterfront readable from the sea and from the bridge approaches.
      for(const q of sides){
        const pz=q===1?7.46:-6.28,px=q===1?x:x+s*.82;
        block(oak,px,1.8,pz,3.98,.12,.16);
        block(oak,px,3.68,pz,3.98,.16,.17);
        for(const dx of sides){
          block(oak,px+dx*1.12,2.77,pz,.98,1.32,.19);
          block(cream,px+dx*1.12,2.77,pz,.79,1.17,.23,0,0,0,true);
          block(oak,px+dx*1.12,2.77,pz,.071,1.23,.27);
        }
      }
      for(let j=0;j<6;j++){
        const px=x+s*(1.72+(j%3)*1.3),pz=8.77+Math.floor(j/3)*1.38;
        const h=1.22+(j%4?0:1.04);
        block(oak,px,h*.5,pz,1.21,h,1.24);
        for(const q of sides)block(gold,px+.39*q,h*.5,pz,.067,h+.024,1.29);
      }
      for(let j=0;j<8;j++){
        const px=x+s*(4.42+Math.sin(j*.5)),pz=11.4-j*2.83;
        const h=1.23+1.09*Math.pow(Math.sin(j),2);
        add('stone',j%3?stone:rock,px,-1.69,pz,2.67,h,2.24,1.38*j);
        if(j%2)continue;
        post(px,.04,pz,.26,4.72,oak);
        post(px,2.23,pz,.3,.21,brass);
        lamp(px,2.72,pz,cream,.28);
      }
      for(let j=0;j<9;j++){
        const px=x+s*(1.55+j*.33),pz=9.51+j*.64;
        block(oak,px,.11,pz,2.84,.22,.59,s*.47);
        if(!(j%4))for(const q of sides){
          post(px+1.11*q,.23,pz-q*s*.55,.18,5.48,oak);
          post(px+1.11*q,2.89,pz-q*s*.55,.222,.18,brass);
        }
      }
      const cx=x+s*3;
      block(ink,cx,-.4,-5.7,2.86,3.28,2.56);
      post(cx,5.73,-5.7,.406,10.14,oak);
      beam([cx+s*3.14,8,-5.7],[cx-s*6.28,10,-5.7],.52,oak);
      beam([cx,4,-5.7],[cx-s*2.73,9.3,-5.7],.37,gold);
      beam([cx,10.8,-5.7],[cx-s*6.28,10,-5.7],.077,ink);
      block(oak,cx+s*2.58,7.42,-5.7,1.26,1.12,1.56);
      const hook=cx-s*5.59;
      block(ink,hook,7.8,-5.7,.083,4.43,.083);
      block(oak,hook,5.18,-5.7,1.72,1.42,1.53);
      for(const q of sides)block(brass,hook+.61*q,5.18,-5.7,.16,1.46,1.58);
      span([cx,10.65,-5.7],[6*s,9.31,-rearOffset],10,2.64,cream,oak);
      // Stern lights and mooring piles flank the arrival panorama.
      for(let j=0;j<6;j++){
        const px=s*(4.17+j*1.82),z=18.3-Math.sin(j*.224)*4.1;
        post(px,.3,z,.29,5.43,oak);
        post(px,2.88,z,.366,.21,gold);
        lamp(px,3.26,z,cream,.26);
        if(j)beam([px,1.23,z],[px-1.82*s,1.23,18.3-Math.sin((j-1)*.224)*4.1],.181,oak);
      }
    }
    span([-6,8.52,-rearOffset],[6,8.52,-rearOffset],11,1.79,cream,oak);
    // Clock and ship's bell hang in the open arch.
    for(const s of sides){
      for(const y of [5.99,6.45,6.94]){
        const w=1.76-(y-5.99)*.75;
        add('cone',red,s*3.95,y+.6,0,w,1.26,w);
        post(s*3.95,y,0,w,.115,gold);
      }
    }
    sign(0,8.95,0,7.72,islands[0].title,cream);
    post(0,9.92,0,.18,.89,brass);
    add('cone',red,0,10.38,0,1.18,.96,1.18);
    lamp(0,11.02,0,cream,.34);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/16,b=a+Math.PI/16;
      const at=t=>[2.96*Math.cos(t),5.41+2.96*Math.sin(t),.51];
      beam(at(a),at(b),.14,brass);
      if(i%2===0)lamp(...at(a),cream,.119);
    }
  }

  function garden({x,z}){
    // The hanging gardens sit on two tiers of rock under the great tree.
    const centre=z-24.8;
    for(const s of sides){
      const px=x+s*8.74;
      post(px,-1.16,z-19.96,5.14,4.06,rock);
      post(px,3.29,z-19.96,1.81,4.7,green);
      buildings.push({region:1,x:px,y:.94,z:z-19.96,r:1.81,h:4.7});
      post(px,.89,z-19.96,5.17,.62,green);
      obstacles.push({x:px,z:z-19.96,r:4.83});
      for(let j=0;j<7;j++){
        const a=tau*j/7;
        const dx=px+Math.sin(a)*3.41,dz=z-19.96+Math.cos(a)*3.41;
        post(dx,3.61,dz,.252,5.25,plaster);
        post(dx,1.53,dz,.383,.63,gold);
        lamp(dx,5.98,dz,mint,.32);
        block(gold,dx,5.58,dz,.61,.19,.61,a);
        block(ink,dx,5.35,dz,.52,.33,.52,a);
        if(!eco)for(const d of sides){
          block(gold,dx+d*Math.cos(a)*.58,5.57,dz-d*Math.sin(a)*.58,.125,1.59,.122,a,0,-d*.89);
        }
      }
      post(px,6.52,z-19.96,4.97,.49,gold);
      for(let j=0;j<3;j++){
        const w=5.19-j*1.42,h=7.49+1.18*j;
        add('cone',j%2?jade:green,px,h,z-19.96,w,2.34,w);
        post(px,h-1.08,z-19.96,w,.18,brass);
        const point=a=>[px+w*Math.sin(a),h-1.16,z-19.96+w*Math.cos(a)];
        for(let l=0;l<7;l++){
          const a=tau*l/7;
          beam(point(a),[px,h+1.23,z-19.96],.089,brass);
          beam(point(a),point(a+tau/7),.136,green);
          if(!j){
            const [u,v,b]=point(a);
            post(u,v-.37,b,.056,.97,gold);
            lamp(u,v-.97,b,cream,.19);
          }
        }
      }
      lamp(px,11.02,z-19.96,mint,.76);
      for(let j=0;j<7;j++){
        const zz=z-11+j*3.7,xx=x-s*(21+2.58*Math.sin(j));
        if(s<0&&zz>z-6)continue;
        if(s>0&&(j===1||j===2))continue;
        const h=2+7*Math.pow(Math.sin(j*1.58+.39),2);
        add('stone',rock,xx,-2.14,zz,3.11,h+2.11,4.08);
        add('stone',moss,xx,h-1.26,zz,3.21,1.5,4.08);
        for(let k=0;k<3;k++){
          add('cone',k%2?moss:green,xx,h+1.78*k,zz,2.56-.55*k,3.77-.17*k,2.56-.55*k,0,0,0,false,true);
        }
        lamp(xx,h+5.23,zz,mint,.27);
      }
      span([x+s*3.95,7.13,z],[x+s*6,10.31,z-rearOffset],11,1.68,mint,green);
      span([x+s*6,10.31,z-rearOffset],[px,9.15,z-19.96],6,1.33,mint,green);
    }
    // A natural spring above the west wall feeds a pair of pools. Keep
    // all rocks behind the outskirts of the circular promenade.
    const spring=x-20.4,bank=z-5.8;
    for(let i=0;i<8;i++){
      const dz=(i-3.5)*1.43,px=spring-3.85+.22*Math.sin(i*2);
      const h=8.46+1.22*Math.sin(i*.49)+.71*Math.cos(i*1.97);
      add('stone',i%2?stone:rock,px,1.28,bank+dz,3.89,h,2.19,i*.07);
      add('stone',moss,px,h+.31,bank+dz,3.49,1.48,2.24,i*.07);
      for(let j=0;j<3;j++){
        add('cone',j%2?moss:green,px-.39,h+1.67+j*1.22,bank+dz,1.52-.31*j,3,1.44-.31*j,0,0,0,false,true);
      }
    }
    for(const [x0,y0,r] of [[spring-2.85,7.53,4.18],[spring+.08,3.78,3.04],[spring+1.48,.63,2.22]]){
      post(x0,y0-4,bank,r,7.83,rock);
      post(x0,y0-.21,bank,r*.95,.49,moss);
      post(x0,y0+.11,bank,r*.91,.22,jade);
    }
    for(const s of sides){
      for(let j=0;j<7;j++){
        const px=spring+1.61-j*.36,h=.54+j*1.17,z0=bank+s*(2.43+.4*Math.sin(j));
        add('stone',stone,px,h-1.42,z0,1.38,1.85,1.52,j*.38);
        add('stone',j%2?jade:moss,px,h-.11,z0,1.55,.73,1.36,j*.38);
        for(let l=0;l<3;l++){
          add('shard',l%2?leaf:green,px+.32,h+.54,z0+.34*l,.192,.98,.46,.54*l,0,l*.29-.64,false,true);
        }
        if(j%3===0)lamp(px+1.24,h+.45,z0,mint,.24);
      }
    }
    span([spring-.88,9.71,bank-3.6],[spring-.88,9.71,bank+3.6],9,1.41,mint,green);
    post(x,-.97,centre,6.2,5.2,rock);
    post(x,1.64,centre,6.32,.56,moss);
    add('bough',oak,x,7.93,centre,1.91,13.68,1.96);
    for(let j=0;j<11;j++){
      const a=j*2.4,dx=5.64*Math.sin(a),dz=4.47*Math.cos(a),h=10.72+.65*j;
      const base=6+.5*j,r=.976-j*.034;
      add('bough',oak,x+dx*.5,(base+h)*.5,centre+dz*.5,r,Math.hypot(dx,h-base,dz)+.5,r,
        Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),h-base));
      if(!eco){
        add('bough',oak,x+dx*.241,3.54,centre+dz*.241,.739,4.77,.758,Math.atan2(dx,dz),-.563);
        add('bough',oak,x+dx*.68,h-1.42,centre+dz*.68,.428,3.55,.411,a+.685,.836);
      }
      add('stone',[jade,moss,green][j%3],x+dx,h,centre+dz,5.7,2.46,4.94,a,0,0,false,true);
      add('stone',leaf,x+dx,h+1.45,centre+dz,4.28,1.74,4.15,a,0,0,false,true);
      block(green,x+dx,h-2.67,centre+dz+2,.093,5,.095);
      lamp(x+dx,h-5.14,centre+dz+2,mint,.42);
    }
    for(const s of sides){
      for(let j=0;j<16;j++){
        const a=j*.48,h=3.12+j*.258;
        const dx=x+s*3.95+.94*Math.sin(a);
        add('shard',j%2?jade:moss,dx,h,z+.94*Math.cos(a),.32,.56,.47,a,.86,.27,false,true);
      }
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3,px=x+s*3.95+1.01*Math.sin(a),pz=z+Math.cos(a);
        add('shard',j%2?green:jade,px,6.89,pz,.52,1.68,.56,a,.46);
        lamp(px,8.4,pz,mint);
      }
      for(let j=0;j<4;j++){
        const a=j*.29;
        add('shard',j%2?moss:jade,x+s*4.44*Math.cos(a),4.77+4.34*Math.sin(a),z+.41,
          .62,1.42,.36,0,0,s*(a-.6),false,true);
      }
    }
    sign(x,8.89,z,8.21,islands[1].title,mint);
    span([x-3.85,8.29,z+.82],[x+3.85,8.29,z+.82],9,1.23,mint,green);
    lamp(x,9.99,z,mint,.53);
  }

  function citadel({x,z}){
    const keep=(px,pz,h,r)=>{
      post(px,h*.5-1.6,pz,r,h+3.2,blue);
      buildings.push({region:2,x:px,y:-3.2,z:pz,r,h:h+3.2});
      for(const y of [.42,h*.46,h-.34,h+.21]){
        post(px,y,pz,r*1.094,.3,stone);
        post(px,y+.22,pz,r*1.106,.094,gold);
      }
      for(let j=0;j<10;j++){
        const a=tau*j/10;
        const xx=px+.905*r*Math.sin(a),zz=pz+.905*r*Math.cos(a);
        block(stone,xx,h+.81,zz,r*.49,1.04,r*.34,a);
        block(j%3?pearl:cream,xx,h*.72,zz,.28,h*.28,.23,a,0,0,true);
        if(!eco){
          block(gold,xx,h*.72,zz,.64,.19,.31,a);
          block(stone,xx,h*.57,zz,.86,.27,.68,a);
          if(px<x+26){
            const u=xx+.1*Math.sin(a),v=zz+.1*Math.cos(a);
            block(gold,u,h*.89,v,.407,.407,.13,a,0,.785);
            block(purple,u,h*.88,v,.25,.25,.167,a,0,.785);
          }
        }
      }
      add('cone',purple,px,h+r,pz,r*.93,r*2.7,r*.93);
      post(px,h+r*1.1,pz,r*.56,.19,gold);
      lamp(px,h+r*2.42,pz,pearl,.4);
      obstacles.push({x:px,z:pz,r:r*1.27});
    };
    for(const s of sides){
      keep(x+s*9.51,z-19.82,10.43,3.75);
      keep(x+s*16.19,z-12.47,7.44,2.77);
      // The western approach is the ferry channel, including the rescue net.
      if(s>0)keep(x+s*22.83,z+10.53,7.91,2.66);
      for(let j=0;j<5;j++){
        const px=x+s*(1.15+j*2.2),h=7.6+Math.sin(j*.83);
        block(blue,px,h*.5-.91,z-20,2.28,h+2.6,2.25);
        block(stone,px,h+.31,z-20,2.29,.49,2.58);
        block(gold,px,h+.58,z-20,2.34,.097,2.62);
        block(violet,px,h*.6,z-18.82,1.26,h*.71,.17);
        buildings.push({region:2,x:px,y:.14,z:z-18.85,w:2.24,h:h-.17,angle:0});
        for(const d of sides)block(brass,px+d*.663,h*.6,z-18.79,.084,h*.72,.14);
        block(ink,px,h*.66,z-18.72,1.06,1.06,.17,0,0,.785);
        for(let l=0;l<3;l++)block(gold,px,h*(.36+l*.078),z-18.705,.83-l*.17,.123,.144);
        block(cream,px,h*.66,z-18.68,.73,.73,.18,0,0,.785,true);
      }
      span([x+s*3.95,7.26,z],[x+s*6,10.58,z-rearOffset],8,1.89,pearl,blue);
      // The walls of the city grow from the sides of detached flying crags.
      for(let i=0;i<5;i++){
        const dx=x+s*(16+7.13*i),dz=z-26-10*Math.sin(i*1.32),h=13+6*Math.cos(i*1.63);
        add('cone',rock,dx,h,dz,4.7,12.38,4.71,0,Math.PI);
        post(dx,h+6.18,dz,4.73,.62,purple);
        post(dx,h+5.73,dz,4.67,.17,violet,true);
        for(let k=-1;k<=1;k++){
          const height=1.01+(2.2-Math.abs(k))*(3.52+1.1*Math.sin(i*2.94+k+s));
          block(blue,dx+k*2.12,h+6.28+.5*height,dz,2.04,height,3.07);
          block(pearl,dx+k*2.12,h+5.68+height,dz,2.12,.13,3.18,0,0,0,true);
          add('cone',purple,dx+k*2.12,h+8.78+height,dz,1.71,5.12,2.11);
        }
      }
      for(let j=0;j<5;j++){
        const px=x+s*(3.46+.47*j);
        add('shard',j%2?purple:blue,px,6.91+j*.422,z, .57,1.77,.564,0,0,-s*.46);
        lamp(px+s*.623,8.48+j*.422,z,pearl,.19);
      }
      for(const y of [1.32,3.54,4.34]){
        block(purple,x+s*3.95,y,z,1.58,.47,1.58);
        block(brass,x+s*3.95,y+.18,z,1.61,.11,1.61);
      }
      for(let i=0;i<4;i++){
        const px=x+s*(3.83+.69*i),h=5.38-i*.63;
        block(purple,px,h,z,.56,1.73,.43,0,0,-s*.33);
        for(const d of sides){
          block(pearl,px,h,z+d*.24,.094,1.5,.045,0,0,-s*.33,true);
          block(gold,px+d*s*.256,h+d*.731,z,.596,.116,.48,0,0,-s*.33);
        }
      }
    }
    // The sea tower rests on an outcrop. The lower inhabited shelf faces
    // the promenade, with a second lane of towers overlooking the bay.
    for(let i=0;i<16;i++){
      const a=i/16*tau;
      const px=x+23.32+Math.cos(a)*4.41,pz=z+10.53+Math.sin(a)*5.82;
      const h=1.47+.73*Math.sin(5.1*i);
      add('stone',i%2?stone:rock,px,-1.38,pz,2.72,2.37+h,2.13,a);
      add('stone',i%2?violet:purple,px,h+.48,pz,2.22,.84,1.78,a);
      if(i%2===0)lamp(px,h+1.61,pz,pearl,.211);
    }
    for(let j=0;j<3;j++){
      const px=x+31.7+j*3.93,pz=z+12+j*4.06;
      keep(px,pz,[8.22,15.46,10.96][j],2.42);
      block(blue,px-2.44,1.28,pz-2.28,1.11,7.91,7.23,.78);
      block(gold,px-2.44,5.24,pz-2.28,1.42,.27,7.38,.78);
      for(let k=0;k<4;k++){
        block(blue,px-k,5.63,pz-k,1.21,.68,.77,.78);
      }
    }
    span([x+22.83,12.41,z+10.53],[x+31.7,10.61,z+12],8,1.56,pearl,purple);
    keep(x,z-24,16.3,4.18);
    sign(x,8.89,z,8.48,islands[2].title,pearl);
    add('shard',pearl,x,10.93,z,.56,1.51,.56,0,0,0,true);
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI;
      add('shard',i%2?gold:violet,x+3.67*Math.cos(a),4.97+3.15*Math.sin(a),z+.53,.23,.49,.21,0,0,a);
    }
  }

  port();
  garden(islands[1]);
  citadel(islands[2]);
}

// Small white birds alternate between flapping and gliding. One pair of
// triangles per wing curves in the wind in a single instanced pass.
export function gulls(scene,time,eco){
  const count=eco?13:27;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    0,0,-.39, .55,.18,.04, 0,0,.26, 0,0,-.39, -.55,.18,.04, 0,0,.26,
    0,0,.26, .55,.18,.04, 1.17,.23,.39, 0,0,.26, -.55,.18,.04, -1.17,.23,.39
  ],3));
  const white=new T.MeshBasicMaterial({color:ivory,side:T.DoubleSide});
  white.onBeforeCompile=shader=>{
    shader.uniforms.flight=time;
    shader.vertexShader='uniform float flight;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float seed=instanceMatrix[3].x;
      float flap=smoothstep(.15,.55,sin(flight*.75+seed));
      transformed.y+=abs(position.x)*sin(6.*flight+seed)*flap*.35;
    `);
  };
  const flock=new T.InstancedMesh(geometry,white,count),o=new T.Object3D();
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flock.frustumCulled=false;
  scene.add(flock);
  return t=>{
    for(let i=0;i<count;i++){
      const q=t*.16+(i%3)*tau/3+.047*i, radius=24+3.85*Math.sin(i*5.73);
      o.position.set(Math.sin(q)*radius,11.74+1.4*Math.cos(i*2.3+t*.31),-14+Math.cos(q)*radius);
      o.scale.setScalar(.41+.23*Math.abs(Math.sin(i)));
      o.rotation.set(0,q-Math.PI/2,.27*Math.sin(i+t*.42),'YXZ');
      o.updateMatrix();
      flock.setMatrixAt(i,o.matrix);
    }
    flock.instanceMatrix.needsUpdate=true;
  };
}

// Both ledges share one water material and one geometry. The taper near
// each lip gives way to white streaks as the sheet accelerates into a pool.
export function cascade(scene,time){
  const {x,z}=islands[1],origin=x-20.4,bank=z-5.8;
  const vertices=[],uv=[],indices=[];
  for(const [lip,top,reach,drop,w] of [[.19,7.77,2.14,3.83,1.27],[2.12,4.03,1.11,3.21,1.09]]){
    const base=vertices.length/3,rows=12;
    for(let i=0;i<=rows;i++){
      const t=i/rows;
      for(const s of [-1,1]){
        vertices.push(origin+lip+reach*(2*t-t*t),top-drop*t*t,bank+s*w*(.83+t*.18));
        uv.push((s+1)*.5,t);
      }
      const a=base+2*i;
      if(i<rows)indices.push(a,a+2,a+1,a+1,a+2,a+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const fall=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{time},side:T.DoubleSide,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float time;
      void main(){
        float u=v.x+.009*sin(time*4.+v.y*17.);
        float foam=.3*sin(203.*u)+.46*sin(47.*u+v.y*2.);
        float stripe=sin(21.*v.y-13.*time+4.*foam+sin(u*19.));
        float w=smoothstep(.35,1.24,foam+.61*stripe)+smoothstep(.77,1.,v.y+.043*foam);
        gl_FragColor=vec4(mix(vec3(.02,.51,.51),vec3(.69,1.,.98),min(1.,w)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }));
  fall.name='Les sources du jardin';
  scene.add(fall);
}
