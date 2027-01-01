import { beam } from './StarCityPromenades.js';

const sides=[-1,1],ink=0x172b43,steel=0x364c65,brass=0x8c999e,sand=0xc4c6be;
const wood=0x693936,red=0xac2633,peach=0xf09f64,ivory=0xffe6bc;
const slate=0x204255,jade=0x24a49b,mint=0x8fffea,teal=0x175c65;
const gold=0xffc767,glass=0x254967;

// All structures use the same static instance batches as the walkable plaza.
// Shops face the platform across a narrow quay. The space in the middle of
// the station stays open onto the water and the view of the opposite shore.
export function stationQuays({add,label,x,d,eco,champion}){
  const garden=d.index===2,out=garden?1:-1;
  const accent=garden?mint:gold,trim=garden?teal:wood;
  const box=(...args)=>add('box',...args);
  function quay(cx,cz,w,depth){
    box(cx,-.34,cz,w,.58,depth,garden?steel:wood);
    box(cx,-.087,cz,w+.08,.19,depth+.07,garden?0x78969b:0x986551);
    const n=Math.ceil(w/4.7);
    for(const s of sides){
      const zz=cz+s*(depth*.5-.27);
      for(let j=0;j<=n;j++){
        const px=cx+(w-.69)*(j/n-.5);
        box(px,-1.03,zz,.42,2.1,.42,ink);
        if(!eco)box(px,-.49,zz,.49,.21,.53,brass);
      }
    }
  }

  function fence(x0,z0,x1,z1){
    const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/2.65);
    const a=Math.atan2(x0-x1,z0-z1);
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    box(cx,.08,cz,.31,.27,len,ink,a);
    box(cx,.52,cz,.061,.071,len,brass,a);
    box(cx,.91,cz,.13,.115,len,trim,a);
    box(cx,.978,cz,.087,.03,len,accent,a,true);
    for(let i=0;i<=n;i++){
      const u=i/n,px=x0+(x1-x0)*u,pz=z0+(z1-z0)*u;
      box(px,.39,pz,.197,1.31,.197,steel);
      box(px,1.04,pz,.26,.092,.26,brass);
      if(!eco&&i&&i%3===0)box(px,1.18,pz,.164,.19,.164,accent,0,true);
    }
  }

  function planter(px,h,z,w,n){
    box(px,h,z,w,.44,.73,trim);
    box(px,h+.19,z,w+.14,.12,.87,sand);
    for(let j=0;j<n;j++){
      const dx=px+w*((j+.5)/n-.5),r=w/n*.66;
      add('rock',dx,h+.33,z,r,.31+.094*(j%3),.45,[0x1d7d67,0x459469,0x69af7c][j%3],j);
      if(!eco)for(const s of sides)add('rock',dx+s*.138,h+.59,z+.14,.124,.129,.114,
        [0xe27b89,0xecc173,0xe2a9cd][j%3],j);
    }
  }
  function board(px,y,z,w,title){
    box(px,y,z,w,.94,.18,ink);
    for(const s of sides)box(px,y+s*.444,z,w+.22,.094,.24,brass);
    label(px,y,z+.101,w-.15,.83,title,accent);
  }
  function storefront(px,z,side,outer){
    const frame=garden?slate:wood;
    const wall=garden?(outer?0x73999c:0xb6b9b1):outer?0xe1b393:0xb25747;
    const hue=garden?(outer?0x307e74:jade):outer?0x326b88:red;
    const floors=outer&&side===out?3:outer||side<0?2:1;
    const width=outer?7.1:6.62,h=4.76+floors*2.35;
    box(px,h*.5,z-2.86,width,h,5.72,wall);
    box(px,h-.241,z+.031,width+.22,.41,.327,sand);
    box(px,h-.469,z+.15,width+.17,.061,.17,ink);
    for(const s of sides){
      const dx=px+s*(width*.5-.17);
      box(dx,h*.5,z+.05,.31,h,.29,frame);
      box(dx,2.04,z+1.23,.19,4.14,.18,trim);
      box(dx,.36,z+1.23,.34,.7,.33,brass);
      beam(add,[dx,3.21,z+1.23],[dx,4.17,z],.17,frame);
      box(dx,2.74,z+1.42,.122,.39,.122,ivory,0,true);
      if(!eco)for(let k=0;k<6;k++){
        box(dx-s*.1,.442+k*.289,z+.234,.44,.038,.13,garden?slate:wood);
      }
      // Side elevations stay visible from the bridge and rail approaches.
      for(let j=0;j<(eco?1:3);j++){
        const bx=px+s*(width*.5+.047),zz=z-1.11-j*1.78;
        const lit=j===1;
        for(let k=0;k<(eco?1:floors);k++){
          const y=h-1.44-2.35*k;
          box(bx,y,zz,.14,1.74,1.16,frame);
          box(bx+.09*s,y,zz,.09,1.58,.88,lit?ivory:glass,0,lit);
        }
      }
      box(px+s*(width*.5+.069),2.82,z-2.85,.18,.16,5.51,trim);
    }
    if(outer)for(const y of [4.23,7.36])box(px+side*3.188,y,z+.806,.086,.102,1.427,ink);
    for(let j=0;j<floors;j++){
      const y=5.56+j*2.35;
      box(px,y-1.07,z+.13,width+.16,.17,.42,frame);
      for(let k=-1;k<=1;k++){
        const xx=px+1.84*k;
        const lit=(k+j+side+(outer?1:0))%3!==0;
        box(xx,y,z+.08,1.49,1.86,.24,frame);
        box(xx,y,z+.219,1.23,1.61,.098,lit?(garden?0xbdedda:0xffc97d):glass,0,lit);
        box(xx,y,z+.277,.072,1.66,.08,frame);
        if(!eco){
          box(xx,y+.37,z+.29,1.26,.066,.085,frame);
          box(xx,y-.818,z+.28,1.64,.089,.42,sand);
        }
      }
      if(garden)planter(px,y-.83,z+.52,5.74,eco?4:8);
      else{
        box(px,y-.88,z+.53,width,.14,1.14,wood);
        box(px,y-.23,z+1.04,width,.074,.082,brass);
        for(let i=-3;i<=3;i++)box(px+i*.987,y-.54,z+1.04,.082,.64,.084,trim);
      }
    }
    if(garden){
      // A glazed penthouse with copper roof ribs above the hanging planters.
      box(px,h,z-2.68,width+.55,.27,6.99,trim);
      for(const s of sides){
        box(px+s*1.68,h+.83,z-2.68,6.75,.16,3.71,0x63acaf,Math.PI/2,false,s*.41);
        for(const depth of [0,-2.87,-5.86])
          box(px+s*1.68,h+.83,z+depth,.19,.23,3.86,brass,Math.PI/2,false,s*.41);
        box(px+s*1.97,h+.53,z+.17,2.38,.114,.11,mint,0,true);
      }
      box(px,h+1.62,z-2.68,.22,.21,6.94,brass);
    }else{
      // Stepped ridge, terracotta eaves and a little chimney.
      for(const s of sides){
        box(px,h+.74,z-2.91+s*1.62,width+.66,.28,3.62,hue,0,false,s*.37);
        box(px,h+.24,z-2.91+s*3.22,width+.79,.22,.26,brass);
      }
      box(px,h+1.45,z-2.91,width+.82,.27,.25,trim);
      box(px+side*2.39,h+1.47,z-4.1,.79,2.28,.69,wood);
      box(px+side*2.39,h+2.55,z-4.1,.95,.19,.84,ink);
    }
    // A recessed door, counter and individual panes underneath each canopy.
    box(px,1.55,z+.081,width-.73,3.06,.14,ink);
    for(let j=-2;j<=2;j++){
      const xx=px+1.087*j,door=j===side;
      box(xx,door?1.57:1.75,z+.19,.95,door?2.54:1.76,.115,
        door?glass:garden?0x8ecabc:peach,0,!door);
      box(xx,2.13,z+.28,1.07,.116,.093,trim);
      if(door)box(xx+.32,.94,z+.31,.062,.61,.112,brass);
    }
    const counter=px-side*1.11;
    box(counter,.423,z+.51,3.39,.86,.75,trim);
    box(counter,.886,z+.51,3.57,.14,.95,sand);
    if(garden)planter(counter,1.17,z+.52,2.76,4);
    else for(let j=-2;j<=2;j++){
      const xx=counter+.58*j;
      box(xx,1.13,z+.52,.49,.34+.06*(j%2),.53,j%2?hue:brass);
      box(xx,1.22,z+.82,.34,.084,.044,ivory);
    }
    for(let j=-4;j<=4;j++){
      const awning=outer||j%2?hue:garden?0xd4e5cf:ivory;
      box(px+.724*j,3.31,z+.66,.726,.098,1.92,awning,0,false,.31);
      box(px+.724*j,2.89,z+1.53,.717,.31,.052,awning);
    }
    box(px,2.826,z+1.557,6.51,.037,.023,ivory);
    box(px,2.973,z+.99,5.38,.038,.101,0xffdb96,0,true);
    const names=garden?['HERBORISTERIE','ROTONDE','FLEURISTE','SALON DE THÉ']:
      ['CAPITAINERIE','GUICHET','CAFÉ DES QUAIS','MARCHÉ'];
    board(px,4.12,z+.34,5.05,names[(side>0?2:0)+(outer?0:1)]);
  }
  function waterfront(){
    // The customs shed and garden pavilion back onto the rail terminus.
    // The stair-stepped quay curves toward the outside of the bay.
    const px=x+out*24.25,z=-22.4;
    quay(px,-26.44,10.94,10.27);
    box(px,.21,z-3.39,8.94,.39,6.81,trim);
    for(const s of sides){
      for(const depth of [0,-5.64]){
        const u=px+s*3.79,v=z+depth;
        box(u,2.38,v,.31,4.76,.31,trim);
        box(u,.48,v,.49,.79,.49,brass);
        beam(add,[u,2.86,v],[u-s*1.62,4.33,v],.204,trim);
      }
      box(px,4.7,z-2.81+3.06*s,8.64,.27,.39,brass);
      box(px,5.53,z-2.81+1.79*s,9.21,.26,4.18,trim,0,false,s*.41);
      box(px,4.86,z-2.81+3.54*s,9.44,.083,.32,accent,0,true);
    }
    box(px,6.46,z-2.81,9.56,.27,.35,brass);
    if(garden){
      for(let j=-2;j<=2;j++){
        const u=px+1.36*j;
        box(u,1.35,z-3.21,1.13,1.81,1.32,teal);
        for(let k=0;k<4;k++){
          add('rock',u+.17*Math.sin(k*1.5),2.32+.41*k,z-3.21,.84-.091*k,.57,.67,
            [0x206e57,0x37886d,0x65ac75,0xf6b8bf][k],j*.57);
        }
        add('rock',u,4.14,z,.27,.51,.31,mint,0,true);
      }
      planter(px,.63,z+.21,6.74,10);
    }else{
      box(px,2.48,z-5.67,7.88,4.68,.46,steel);
      for(let j=-2;j<=2;j++){
        const u=px+1.32*j;
        box(u,3.54,z-5.33,1.09,1.11,.26,ivory,0,true);
        for(let k=0;k<2+(j%2);k++){
          const v=z-.11-k*.21,y=1.05+1.32*k;
          box(u,y,v,1.28,1.26,1.31,(j+k)%2?0xa35b43:0x9f7753);
          if(!eco)beam(add,[u-.53,y-.53,v+.69],[u+.53,y+.53,v+.69],.094,brass);
        }
      }
    }
    for(let i=0;i<5;i++){
      const u=x+out*(20.45+i*6.28),v=-35.01-1.1*(i%3);
      const h=4.4+1.26*((i+2)%4);
      box(u,-.76,v,6.69,1.67,12,steel);
      box(u,h*.5,v,5.98,h,7.66,i%2?steel:trim);
      box(u,h,v,6.34,.32,8.13,brass);
      for(const q of sides){
        box(u+q*1.58,h+.81,v,8.14,.28,3.69,i%2?trim:ink,Math.PI/2,false,q*.46);
        box(u+q*1.61,h-1.67,v+3.86,2.31,1.61,.14,i%3?glass:accent,0,i%3===0);
      }
      box(u,h+1.71,v,.23,.27,8.67,trim);
      if(!eco&&i%2===0)box(u,h+1.76,v-2,.17,6.43,.17,steel);
    }
  }
  function innerShore(){
    // This edge is seen in profile while crossing the suspension bridge.
    // Keep an open channel below the projecting monorail.
    if(garden){
      for(const side of sides){
        const z=side<0?-5.91:19.61;
        // A narrower planting strip continues along the new promenade
        // towards the clock. The trees stay on the east side of its rail.
        const u=x-(side<0?23.35:21.52),half=side<0?3.18:1.35;
        const length=side<0?22.31:9.66;
        box(u,-.127,z,2*half,.315,length,teal);
        box(u-half,-.21,z,.21,.56,length,brass);
        for(let j=0;j<7;j++){
          const zz=z+length*(j-3)/7;
          const xx=u-half+1.55+.59*Math.sin(j*1.312);
          const radius=side<0?1.34:1.073;
          add('rock',xx,.19,zz,radius,.73,side<0?1.04:.866,j%2?0x356f56:0x358169,j);
          if(j%2===0){
            box(xx,.92,zz,.143,1.82,.14,steel);
            add('rock',xx,1.89,zz,.29,.45,.29,accent,0,true);
            box(xx,2.29,zz,.46,.115,.43,brass);
          }
          box(u-half-.03,-.74,zz,.37,1.59,.37,teal);
        }
      }
    }else{
      const u=x+18.19;
      box(u,-.49,-5.24,.62,.56,25.14,ink);
      box(u,-.25,-5.24,.64,.19,25.14,brass);
      for(const z of [-15.6,-11.8,-7.8,-3.9,3.9,7.33]){
        box(u,-.76,z,.81,1.54,.87,wood);
        for(const y of [.15,.34])box(u,y,z,.61,.082,.64,brass);
      }
      // Mooring bollards and hawsers under the lanterns leave the
      // walk up to the champion's lookout clear, even from the far side.
      for(const start of [-15.61,-11.79,-7.83,3.96]){
        const end=start+(start>0?3.31:3.88),middle=.5*(start+end);
        beam(add,[u,1.37,start],[u,.89,middle],.085,sand);
        beam(add,[u,.89,middle],[u,1.37,end],.085,sand);
      }
    }
  }
  waterfront();
  innerShore();
  quay(x,-20.71,38.18,5.68);
  for(const s of sides){
    // Leave the central axis open. The two ticket gates sit behind the
    // platform's existing columns, outside the playable footprint.
    const gate=x+s*1.48;
    box(gate,.51,-18.95,.49,1.1,1.55,steel);
    box(gate,1.06,-18.95,.52,.11,1.59,brass);
    box(gate,1.25,-18.59,.38,.31,.48,ink,0,false,.21);
    box(gate,1.36,-18.44,.27,.09,.26,accent,0,true,.21);
    box(gate-s*.47,.65,-18.86,.65,.063,.071,brass);
    box(x+s*2.41,1.84,-20.37,.35,4.08,.38,trim);
    box(x+s*2.41,2.15,-20.14,.19,2.47,.112,accent,0,true);
    fence(x+s*2.74,-17.98,x+s*17.98,-17.98);
    const row=x+s*11.74;
    quay(row,-25.94,17.22,7.19);
    storefront(x+s*7.37,-22.94,s,false);
    storefront(x+s*16.91,-23.48,s,true);
    const locker=x+s*12.01;
    box(locker,1.04,-22.334,1.257,2.104,.901,s===out?0x126baa:0xb01e2d);
    box(locker,2.131,-22.347,1.34,.073,1.084,ivory);
    for(const dir of sides)box(locker+dir*.507,.086,-22.417,.157,.171,.77,steel);
    for(const y of [.72,3.54])box(x+s*2.83,y,-18.265,1.089,.094,.171,steel);
    if(!garden)planter(x+s*6.82,.33,-18.67,6.83,6);
    for(let i=0;i<5;i++){
      const px=x+s*(4.08+i*3.42);
      box(px,.014,-20.41,3.22,.029,1.14,garden?0x879895:0x955445);
      if(i%2===0)box(px,.041,-20.18,.81,.029,.083,accent,0,true);
    }
  }
  box(x,3.98,-20.38,5.34,.32,1.31,ink);
  box(x,3.78,-20.38,4.49,.117,.92,accent,0,true);
  fence(x-2.85,-23.33,x+2.85,-23.33);
  // A low railing on the reverse side of the stands and a matching one
  // along the water. Keep the two separate portals to the bay unobstructed.
  const inside=x-out*17.97,outer=x+out*17.97;
  fence(outer,-17.96,outer,17.92);
  fence(inside,-17.96,inside,!garden&&champion?-3.71:7.51);
  if(!garden&&champion)fence(inside,3.71,inside,7.49);
  fence(inside,14.54,inside,17.96);
  if(!garden&&champion){
    fence(x+30.92,-6.78,x+30.92,6.78);
    for(const s of sides)fence(x+18.78,s*3.53,x+18.78,s*6.78);
  }
}
