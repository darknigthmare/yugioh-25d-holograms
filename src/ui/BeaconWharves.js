import { islands,bridges } from '../content/BeaconStory.js';

const sides=[-1,1],tau=Math.PI*2;
const brass=0xd4923e,cream=0xffcf80,bronze=0xae683f,iron=0x21314b;
const wood=0x643a32,mint=0x89ffe6,pearl=0xffc7fa;

// Moorings form the far side of the arena in the reverse Duel shots.
// They sit below the walking deck and leave a view down the channel.
export function wharves(add,eco){
  const box=(...args)=>add('box',...args);
  const post=(x,y,z,r,h,c)=>add('pillar',c,x,y,z,r,h,r);
  const light=(x,y,z,c,r=.2)=>add('shard',c,x,y,z,r,r*1.71,r,0,0,0,true);
  function beam(a,b,w,c){
    const [x,y,z]=a,[u,v,q]=b,dx=u-x,dy=v-y,dz=q-z;
    box(c,(x+u)/2,(y+v)/2,(z+q)/2,w,Math.hypot(dx,dy,dz),w,
      Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy));
  }
  function rope(a,b,drop,c){
    const n=eco?3:6;
    let last=a;
    for(let i=1;i<=n;i++){
      const t=i/n;
      const p=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])-4*drop*t*(1-t),a[2]+t*(b[2]-a[2])];
      beam(last,p,.045,c);
      last=p;
    }
  }
  function landing(x,z,c,accent){
    box(iron,x,-1.06,z,4.7,.76,9.3);
    for(let i=0;i<14;i++)box(i%2?c:wood,x,-.61,z-4.25+.651*i,5.04,.16,.625);
    for(const s of sides){
      const u=x+s*2.18;
      box(c,u,-.88,z,.37,.31,9.8);
      for(const q of [-1,0,1]){
        const v=z+q*4.48;
        post(u,-.67,v,.218,4.28,c);
        post(u,1.42,v,.295,.13,brass);
        light(u,1.82,v,accent,.19);
        if(q<1){
          rope([u,1.25,v],[u,1.25,v+4.48],.53,bronze);
          beam([u,-1.76,v],[u,-.56,v+3.1],.17,c);
        }
      }
    }
  }
  // A pair of spars and reefed cloth at the amber quay.
  function quay({x,z}){
    for(const s of sides){
      const u=x+5.73*s,v=z+22.54;
      landing(u,v,wood,cream);
      const top=[u,6.53,v];
      post(u,2.93,v,.166,7.44,wood);
      post(u,6.47,v,.231,.22,brass);
      light(u,6.94,v,cream,.28);
      box(wood,u,5.5,v,5.94,.127,.17);
      box(brass,u,5.58,v,5.99,.062,.21);
      rope(top,[u-s*2.17,1.19,v-4.48],.46,wood);
      rope(top,[u+s*2.18,1.49,v+4.48],.26,iron);
      for(const d of sides){
        beam(top,[u+2.94*d,5.5,v],.041,iron);
        const h=d===s?2.36:1.75;
        for(let j=0;j<7;j++){
          box(j%3===0?0x97392a:0xe9c28d,u+d*(.42+.33*j),5.41-h*.5,v+.061*Math.cos(j),.328,h,.15);
        }
        box(wood,u+1.4*d,5.4-h,v,2.57,.108,.13);
        lampChain(u+2.82*d,5.48,v,cream);
      }
      for(let i=0;i<5;i++){
        const px=u+((i%3)-1)*1.12,pz=v-1.42-Math.floor(i/3)*1.19;
        box(i%2?wood:bronze,px,.09,pz,1.08,1.16,1.04);
        if(!eco)for(const d of sides)box(brass,px+.33*d,.09,pz,.074,1.21,1.071);
      }
      rope([u,6.28,v],[x+13.2*s,2.93,z+14.57],1.29,wood);
    }
  }
  function lampChain(x,y,z,c){
    box(iron,x,y-.41,z,.035,.82,.035);
    post(x,y-.88,z,.19,.12,brass);
    light(x,y-1.22,z,c,.23);
    post(x,y-1.53,z,.136,.123,brass);
  }

  // String bells along the garden nursery. The young trees grow in
  // terraced stone beds on the jetty, below the older trees of the court.
  function nursery({x,z}){
    const u=x-4.77,v=z+21.37;
    landing(u,v,0x236266,mint);
    for(const s of sides){
      const px=u+2.11*s;
      post(px,2.34,v,.151,5.98,wood);
      add('cone',0x1b615d,px,5.34,v,.82,1.14,.86);
      light(px,6.04,v,mint,.28);
      box(0x5a8171,px,.086,v-1.43,1.08,1.18,2.47);
      for(let i=0;i<3;i++){
        const py=1.38+.66*i;
        add('cone',i%2?0x80b557:0x28875d,px,py,v-1.42,1.24-.18*i,1.59,1.14-.18*i,0,0,0,false,true);
      }
    }
    box(wood,u,4.71,v,5.67,.19,.33);
    box(brass,u,4.84,v,5.76,.11,.41);
    for(let i=-2;i<=2;i++)lampChain(u+i*.74,4.72,v,i%2?mint:cream);
    rope([u,4.74,v],[x+1.21,2.68,z+18.47],1.04,wood);
    post(x+1.21,.4,z+18.47,.207,5.7,wood);
    light(x+1.21,3.54,z+18.47,mint,.24);
    for(let i=0;i<6;i++){
      const px=x+2.33+i*.52,pz=z+20.61+.82*Math.cos(i*2.31);
      add('stone',0x354c56,px,-2.16,pz,1.88,2.26+i*.17,1.83);
      add('stone',0x35714e,px,.014+i*.17,pz,1.67,.76,1.65);
      add('spray',0x74c382,px,.66+i*.17,pz,1.93,2.39,1.88,i);
    }
  }

  function citadel({x,z}){
    const u=x+4.98,v=z+21.58;
    landing(u,v,0x4e3a73,pearl);
    for(const s of sides){
      const px=u+s*1.85,h=s<0?4.8:6.52;
      post(px,h*.5-.4,v,.79,h+.79,0x334675);
      for(const t of [.27,.86,1]){
        post(px,h*t,v,.85,.23,0x543d71);
        post(px,h*t+.13,v,.87,.084,brass);
      }
      for(let i=0;i<6;i++){
        const a=tau*i/6;
        box(pearl,px+.664*Math.sin(a),h*.58,v+.664*Math.cos(a),.18,h*.31,.137,a,0,0,true);
      }
      add('cone',0x553870,px,h+.99,v,.97,2.1,.97);
      light(px,h+2.14,v,pearl,.24);
    }
    box(iron,u,3.64,v,3.76,.57,.53);
    box(brass,u,3.92,v,3.82,.137,.61);
    for(const s of sides)lampChain(u+s*.621,3.48,v,pearl);
    rope([u+1.85,6.48,v],[x+22.83,6.4,z+10.53],2.08,iron);
    const px=x-2.27;
    post(px,-.16,v,.24,4.89,iron);
    post(px,2.22,v,.32,.2,brass);
    light(px,2.86,v,cream,.29);
    rope([px,2.17,v],[u-1.85,4.61,v],1.34,iron);
  }
  quay(islands[0]);
  nursery(islands[1]);
  citadel(islands[2]);
}

// A contour of stone coping, bronze rails and etched, recessed lights.
// Skip both bridge entrances. The camera may back into a planter, so
// keep all pieces below the player's line of sight.
export function balustrade(add,eco){
  const base=[0x4b3341,0x204844,0x34304e];
  const trim=[0xbc7343,0x54a490,0x925cbe];
  for(const [index,{x,z,color}] of islands.entries()){
    for(let j=0;j<40;j++){
      const a=tau*(j+.5)/40,s=Math.sin(a),c=Math.cos(a);
      const px=x+15.78*s,pz=z+15.78*c;
      if(index===0&&pz>15&&Math.abs(px)<2.47)continue;
      if(bridges.some(b=>{
        const u=px-b.x,v=pz-b.z;
        return Math.abs(u*Math.cos(b.angle)-v*Math.sin(b.angle))<3.96&&
          Math.abs(u*Math.sin(b.angle)+v*Math.cos(b.angle))<b.length*.5;
      }))continue;
      const ledge=(t,h,r,w,height,d,col,lit=false)=>add('box',col,
        px+c*t+s*r,h,pz-s*t+c*r,w,height,d,a,0,0,lit);
      ledge(0,.134,-.43,2.441,.296,.228,base[index]);
      ledge(0,.272,-.48,2.444,.059,.21,trim[index]);
      ledge(0,.382,.415,2.51,.577,.14,base[index]);
      ledge(0,.724,.405,2.55,.11,.235,brass);
      if(!eco&&j%2){
        ledge(.01,.528,.341,1.77,.052,.082,color,true);
        ledge(.01,.133,-.552,.68,.069,.056,brass);
      }
    }
  }
}

// The launch sits at z=20.4, with its transom at z=17.83 and the aft
// deck just below y=-1.7. Keep a little room for pitch and swell.
export function passengerLanding(add,label,eco,obstacles){
  const box=(...args)=>add('box',...args);
  const post=(x,y,z,r,h,c)=>add('pillar',c,x,y,z,r,h,r);
  const pale=0xffea9e,red=0x9b3631;
  for(let i=0;i<11;i++){
    const y=-.093-i*.161,z=15.4+.203*i;
    box(i%2?wood:0x80503b,0,y,z,4.35,.184,.207);
    box(brass,0,y+.055,z+.098,4.36,.053,.029);
  }
  for(const s of sides){
    const x=2.28*s;
    obstacles.push({x,z:15.8,r:.54});
    // The stone wings meet the existing perimeter at x=±2.48.
    box(iron,s*2.35,-.21,15.79,.65,.41,1.56);
    box(brass,s*2.35,.025,15.79,.64,.077,1.56);
    box(iron,s*2.05,-1.31,16.38,.29,.69,2.84,0,.67);
    post(s*2.02,-2.14,17.29,.21,3.54,wood);
    post(s*2.02,-.37,17.29,.254,.12,brass);
    add('shard',cream,s*2.02,-.066,17.29,.162,.26,.162,0,0,0,true);
    for(const delta of [0,.38]){
      box(delta?brass:wood,s*2.02,.2-delta,16.48,.105,.112,2.28,0,.67);
    }
    post(x,1.13,15.8,.164,7.89,iron);
    post(x,.7,15.8,.281,1.47,wood);
    for(const h of [.26,1.33,4.67,5.87])post(x,h,15.8,.276,.145,brass);
    if(!eco)for(let j=0;j<4;j++)post(x,.85+.078*j,15.8,.28,.046,bronze);
    box(red,x,5.32,15.8,.62,1.29,.65);
    box(brass,x,5.36,15.8,.46,.46,.66,0,0,.785);
    box(cream,x,5.36,15.8,.27,.27,.68,0,0,.785,true);
    add('cone',iron,x,6.17,15.8,.47,.59,.47);
    add('shard',pale,x,6.55,15.8,.093,.23,.093,0,0,0,true);
    // Warm cabin lights flank the lane. Ten studs count the city's stars.
    const u=s*2.9;
    box(brass,u,5.81,15.8,1.07,.108,.13);
    box(iron,u,5.49,15.8,.063,.76,.063);
    box(cream,u,4.94,15.8,.39,.45,.37,0,0,0,true);
    for(const h of [4.67,5.19])box(iron,u,h,15.8,.48,.12,.48);
    for(let i=0;i<5;i++){
      box(pale,s*(.18+i*.373),4.81,15.517,.125,.125,.05,0,0,.785,true);
      box(brass,s*(.146+i*.292),5.665,16.047,.096,.096,.039,0,0,.785);
    }
    box(cream,1.682*s,5.157,16.046,.173,.173,.05,0,0,.785,true);
    for(const z of [14.44,14.86]){
      box(z<14.5?brass:pale,.44*s,.023,z,1.027,.023,.091,s*.49,0,0,z>14.5);
    }
  }
  box(iron,0,5.36,15.8,4.35,1.11,.36);
  box(wood,0,5.36,15.998,4.35,1.04,.087);
  for(const h of [4.81,5.91])box(brass,0,h,15.8,5.49,.098,.53);
  label(0,5.36,15.59,4.08,.93,'LA CITÉ DES DIX ÉTOILES',pale,Math.PI);
  // The return camera is closer to the arch. Keep this plaque lower and
  // narrower to fit the portrait view when facing inland from the pier.
  label(0,5.158,16.061,2.77,.564,islands[0].title.toUpperCase(),cream);
}
