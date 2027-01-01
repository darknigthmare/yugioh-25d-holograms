import { sluice } from './StarSluice.js';
import { valleys } from '../content/StarValley.js';

const sides=[-1,1], brass=0xa7784a, ink=0x20354a, mint=0x99ffed, granite=0x687685, inox=0x92a4ae;
const north=-91;
export function aqueductWalks({scene,add,addLabel,eco}){
  const box=(...args)=>add('box',...args);
  // A span has a solid plinth and dressed paving. Rail ends at each
  // junction stop short of the adjoining walkway by a full shoulder.
  function span(x1,z1,x2,z2,width,tint){
    const l=Math.hypot(x2-x1,z2-z1),cx=(x1+x2)/2,cz=(z1+z2)/2;
    const angle=Math.atan2(x2-x1,z2-z1),sin=Math.sin(angle),cos=Math.cos(angle);
    const n=Math.ceil(l/24),w=width+.45;
    box(cx,-.68,cz,w+.48,1.08,l,granite,angle);
    // Same tile surface as the quays, with a second layout for the
    // canals. Subdivide only the long spans, for frustum culling.
    for(let i=0;i<n;i++){
      const shift=((i+.5)/n-.5)*l;
      add('tile',cx+sin*shift,-.086,cz+cos*shift,w,.152,l,0xa9bbc3,angle);
    }
    for(const s of sides){
      const u=s*(width*.5+.32),x=cx+u*cos,z=cz-u*sin;
      box(x,-.192,z,.33,.329,l,ink,angle);
      box(x,-.282,z,.354,.047,l,tint,angle,true);
    }
  }
  function fence(x1,z1,x2,z2,tint){
    const l=Math.hypot(x2-x1,z2-z1),cx=(x1+x2)/2,cz=(z1+z2)/2;
    const a=Math.atan2(x2-x1,z2-z1),n=Math.ceil(l/3.347);
    for(const [w,y,h,c] of [[.334,.041,.134,ink],[.041,.403,.052,inox],[.041,.643,.052,inox],
      [.113,.939,.111,ink],[.129,.959,.029,tint],[.129,1.019,.051,inox]]){
      box(cx,y,cz,w,h,l,c,a,c===tint);
    }
    for(let i=0;i<=n;i++){
      const x=x1+i/n*(x2-x1),z=z1+i/n*(z2-z1);
      box(x,.472,z,.157,1.216,.143,ink,a);
      box(x,1.076,z,.191,.076,.188,i%3===0?tint:inox,a,i%3===0);
      if(!eco)box(x,.161,z,.229,.168,.218,inox,a);
    }
  }
  for(const s of sides){
    const x=s*54,tint=s>0?0xa9fed9:0xffc880;
    span(x,-46.92,x,3.015,6,tint);
    for(const side of sides){
      const u=x+side*3.24;
      fence(u,-46.87,u,2.88,tint);
      for(const z of [-43.87,-21.6,-7.16,-1.62]){
        const v=x+side*3.74;
        box(v,1.38,z,.61,6.53,.61,ink);
        box(v,3.93,z,.85,.39,.85,brass);
        add('column',v,4.52,z,.29,.88,.29,tint,0,true);
        add('cone',v,5.1,z,.69,.65,.69,ink);
      }
    }
    for(const z of [-2.84,-44.12]){
      box(x,5.53,z,7.88,1.32,.42,ink);
      box(x,6.22,z,8.35,.17,.57,brass);
      for(const side of sides)box(x+side*3.74,2.69,z,.368,5.21,.38,ink);
      addLabel(x,5.51,z+.22,7.04,1.1,s<0?'VALLÉE · OUEST':'VALLÉE · EST',tint);
      addLabel(x,5.51,z-.22,7.04,1.1,'CITÉ · MONORAIL',tint,Math.PI);
    }
  }
  for(const [i,place] of valleys.entries()){
    const {x,hue}=place;
    if(i){
      const l=valleys[i-1].x+12.59,r=x-12.59;
      span(l,-60,r,-60,6,hue);
      for(const s of sides)fence(l+.08,-60+s*3.26,r-.08,-60+s*3.26,hue);
    }
    span(x,-88.82,x,-76.08,4.6,hue);
    for(const s of sides)fence(x+s*2.56,-88.78,x+s*2.56,-76.08,hue);
    let next=valleys[i+1]?.x??109.4;
    if(next-x>5.99)fence(x+2.86,-88.73,next-2.86,-88.73,hue);
  }
  fence(-106.54,-88.73,-96.86,-88.73,valleys[0].hue);
  for(const s of sides)fence(s*106.8,-93.36,s*106.8,-88.74,brass);
  span(-107.1,north,107.1,north,4,mint);
  fence(-106.83,-93.28,106.83,-93.28,mint);
  for(const s of sides)box(s*104.248,2.984,-95.48,1.136,9.536,2.17,granite);
  for(const [y,h,d,c] of [[7.911,.391,2.56,granite],[8.213,.221,2.72,ink],[8.328,.066,2.74,inox],
    [8.589,.462,2.57,granite],[8.863,.099,2.729,mint],[8.962,.107,2.91,ink]]){
    box(0,y,-95.5,215.28,h,d,c,0,c===mint);
  }
  addLabel(0,8.61,-93.89,12.74,1.82,'AQUEDUC DES SIX SCEAUX',0xffe6a3);
  // Six inlets bring the water from the crown of the arcade. Keep their
  // lips above the railing and behind the first row of the falling sheets.
  for(let i=0;i<6;i++){
    const x=(i-2.5)*8.64;
    box(x,6.35,-95.17,4.36,.44,.92,ink);
    box(x,6.16,-94.79,4.62,.149,.38,brass);
    box(x,6.34,-94.68,3.98,.084,.162,valleys[i].hue,0,true);
    for(const s of sides){
      box(x+1.348*s,6.875,-95.28,.197,1.076,.248,ink);
      box(x+1.348*s,6.802,-95.134,.129,.614,.083,inox);
      box(x+2.031*s,6.191,-94.688,.206,.382,.364,inox);
    }
  }
  // Axle cradle for the valve, its journals crossing the two spillways.
  box(0,4.285,-94.169,9.362,.247,.283,ink);
  for(const s of sides){
    box(4.543*s,4.281,-94.352,.391,.538,.792,brass);
    box(4.543*s,5.291,-94.591,.168,1.872,.216,ink);
  }
  for(const s of sides){
    for(const k of [1,3,6,9,12]){
      const x=s*k*8.64;
      box(x,9.13,-95.49,2.38,.58,2.39,granite);
      box(x,9.44,-95.49,2.08,.136,2.18,brass);
      add('column',x,10.06,-95.49,.561,1.22,.561,ink);
      add('column',x,10.8,-95.49,.689,.45,.689,brass);
      add('cone',x,11.86,-95.49,1.041,2.22,1.041,ink);
      add('rock',x,12.99,-95.49,.24,.46,.24,mint,0,true);
    }
  }
  return sluice(scene,eco);
}
