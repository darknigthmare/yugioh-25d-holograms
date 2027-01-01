import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { apron,landingStops } from '../content/StarLanding.js';
import { quayScreens } from './StarQuayScreens.js';

const tau=Math.PI*2;
const steel=0x465b73,slate=0x364252,ink=0x182439,ivory=0xd7d5c9,
  ice=0x86e7fc,amber=0xffc558,rust=0xa44931,oxide=0x694943;
const sides=[-1,1];
const quay=apron.y-84;

// Cross section shared with the water shader. Its longer eastern arm
// carries the old signal station. The western spur holds the dock cranes.
export function reefRadius(a){
  return 1+.106*Math.sin(3*a+.26)+.067*Math.cos(5*a-.24)+.029*Math.sin(11*a);
}
export const reefFoam=/* glsl */`
  float islandDistance(vec2 position){
    vec2 p=vec2(51.,-258.)-position;
    // The stone shelves begin a few metres outside the high water line.
    p=(p-vec2(2.,2.))/vec2(49.,34.);
    float a=atan(p.x,p.y);
    float r=1.+.106*sin(3.*a+.26)+.067*cos(5.*a-.24)+.029*sin(11.*a);
    return 39.*(length(p)-r);
  }
`;

function coast(pool,eco){
  const {face}=pool.plane();
  const segments=eco?62:118;
  let seed=50193;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const shore=[];
  const point=(a,r,y)=>[2+49*Math.sin(a)*r,-84+y,2+34*Math.cos(a)*r];
  for(let i=0;i<segments;i++){
    const a=tau*i/segments,r=reefRadius(a);
    const cap=Math.max(0,Math.cos(a+.24));
    const rise=.76+cap*(2.08+1.23*Math.sin(5.2*a))+.81*rand();
    const hill=cap*cap*(5.6+2*Math.cos(a*13)+3*rand());
    const b=r-.068-.022*rand();
    shore.push([
      point(a,r*1.03,-4.32),point(a,r+.023*(rand()-.5),-.93),
      point(a,b+.067*rand(),.045+rand()*.5),point(a,b,rise-.31),
      point(a,b-.073,rise),point(a,b-.139,hill+rise*.79),
      point(a,.624,1.43+.75*hill),point(a,.417,.81)
    ]);
  }
  for(const [i,p] of shore.entries()){
    const q=shore[(i+1)%segments];
    const colors=[0x24384b,0x354351,0x4a535c,0x747372,0x666559,0x566149,0x636249];
    for(let k=0;k<p.length-1;k++){
      const c=colors[k]+Math.round(rand()*18)*0x010101;
      face(p[k],q[k],q[k+1],null,c);
      face(q[k+1],p[k+1],p[k],null,c-0x050404);
    }
    if(i%3===0&&Math.abs(p[0][0])>14){
      const [x,,z]=p[1],size=.82+rand()*1.84;
      profile(pool.plane(),[
        [-86.1,x*1.027,z*1.04,size,size],
        [-84.37+rand(),x*1.031,z*1.04,size*.88,size*.77,0x3e4f5c],
        [-83.81+rand(),x*1.027,z*1.05,size*.45,size*.57,0x5c6366],
        [-83.67+rand()+.54,x*1.023,z*1.05,0,0,0x99978c]
      ],eco?4:6);
    }
  }
}

function radio(pool,hardware,eco,x,z){
  const {girder,block}=hardware(pool);
  const mast=(h,dx=0,dz=0)=>[x+dx,-84+h,z+dz];
  block(x,-80.67,z,8.33,4.7,7.53,slate);
  block(x,-78.2,z,8.84,.36,7.99,steel);
  block(x,-77.2,z,6.53,1.83,6.29,0x255e74,crystal);
  block(x,-76.29,z,7.32,.42,6.79,ivory);
  for(const d of sides){
    for(let j=0;j<3;j++)block(x+3.073*(j-1),-79.43,z+d*3.791,1.45,.65,.056,ink);
    for(let j=-1;j<2;j++)block(x+3.25*d,-77.14,z+2*j,.16,1.95,.16,steel);
  }
  const corner=(h,i)=>mast(h,(1.75-(h-8)*.076)*Math.sin(i*tau/3),(1.75-(h-8)*.076)*Math.cos(i*tau/3));
  for(let i=0;i<3;i++){
    girder(corner(8,i),corner(26,i),.19,i?ivory:rust);
    for(let j=0;j<7;j++){
      const a=8+2.56*j,b=a+2.56;
      girder(corner(a,i),corner(a,i+1),.115,j%2?rust:ivory);
      girder(corner(a,i),corner(b,i+1),.1,steel);
      if(!eco)girder(corner(b,i),corner(a,i+1),.064,steel);
    }
  }
  girder(mast(25.71),mast(29.4),.15,ivory);
  block(x,-54.39,z,.47,.54,.47,0xff5240,lamp);
  for(const [y,s] of [[11.3,-1],[16.4,1]]){
    const dish=(a,r)=>mast(y+r*Math.sin(a)*.67+(r/4)**2*1.21,r*Math.cos(a),r*Math.sin(a)*.74-2.37-(r/4)**2*.67);
    const n=eco?10:21;
    for(let j=0;j<n;j++){
      const a=j*tau/n,b=(j+1)*tau/n;
      for(let k=0;k<3;k++){
        const d=1.36*k;
        pool.plane().face(dish(a,d),dish(a,d+1.36),dish(b,d+1.36),k?dish(b,d):null,j%4?ivory:0x9ca7a9,metal);
      }
      if(j%4===0)girder(dish(a,4.07),mast(y+3.42,s*.11,-5.7),.059,steel);
    }
    girder(mast(y),dish(0,0),.32,ink);
  }
}

function dockCrane(pool,hardware,eco,x,z,s){
  const {girder,block}=hardware(pool);
  const point=(a,h,b)=>[x+a*s,-84+h,z+b];
  for(const d of sides){
    for(const v of sides){
      girder(point(v*2.7,.3,d*2.9),point(v*1.53,8,d*1.99),.34,rust);
      girder(point(v*2.7,1.9,d*2.82),point(-v*1.67,7,d*2.1),.131,oxide);
    }
    girder(point(-1.3,9.3,d*1.51),point(-2.31,18.3,d*.79),.24,rust);
    girder(point(-2.31,18.3,d*.79),point(1.75,9.3,d*1.51),.21,oxide);
    girder(point(-2.31,18.3,d*.79),point(14.32,14.4,d*.82),.056,slate);
    girder(point(-2.31,18.3,d*.79),point(-6.3,11.31,d*.82),.082,slate);
    for(const i of [0,1.16])girder(point(-6,10.06+i,d*.82),point(14.32,13.3+i,d*.82),.142,rust);
    if(!eco)for(let i=0;i<13;i++){
      const a=i/13,b=(i+1)/13;
      const arm=u=>point(-6+u*20.32,10.06+u*3.24,d*.82);
      const next=arm(b);next[1]+=1.16;
      girder(arm(a),next,.087,amber);
    }
  }
  block(x,-75.9,z,5.3,.57,5.34,slate);
  block(x-s*2,-74.26,z,6.12,2.7,3.54,0xad6a3d);
  block(x+s*1.71,-74.5,z,1.53,2.33,3.42,ink);
  block(x+s*1.71,-74.16,z,1.62,1.11,3.53,0x437087,crystal);
  for(const d of sides)girder(point(13.13,13.75,d*.74),point(13.13,5.92,d*.26),.043,slate);
  block(x+s*13.13,-78.23,z,.67,.67,.86,ink);
  block(x-s*2.31,-65.57,z,.57,.53,1.78,amber,lamp);
}

function ruins(pool,hardware,eco){
  const {block,girder,face}=hardware(pool);
  // Walls broken along a diagonal. Roof panels are held by the surviving
  // columns, leaving gaps where light can pass through the old hangars.
  for(const [x,z,n,depth] of [[29,4,4,9.26],[-25,12,4,8.84],[6,22.26,3,7.67]]){
    for(let i=0;i<n;i++){
      const u=x+(i-(n-1)*.5)*4.5;
      const y=-82,h=5.7+3.3*Math.sin(i+z)**2;
      block(u,y+1,z,4.46,3.81,depth,0x625e61);
      for(const d of sides){
        const edge=z+d*depth*.46;
        block(u-2.13,y+h*.5,edge,.49,h,.52,0x98928a);
        block(u,y+3.21,edge,4.61,.39,.46,steel);
        if(i!==1){
          girder([u-2.17,y+h,edge],[u+2.12,y+h-.71,edge],.246,oxide);
          const height=i===0?h-.74:h*.75;
          face([u-2.03,y+.32,edge],[u+2.12,y+.32,edge],[u+2.12,y+height,edge],[u-2.03,y+h*.45,edge],0x7d7772);
          block(u,y+2.63,edge+d*.31,2.13,.97,.18,0x142132);
        }
        if(!eco)girder([u-2.12,y+h,edge],[u-1.89,y+h+.96,edge],.07,oxide);
      }
      if(i%2===0)girder([u-2.13,y+h,z-depth*.46],[u-2.13,y+h,z+depth*.46],.24,steel);
    }
  }
  const stack=(x,z,h)=>{
    const y=-84;
    profile(pool.plane(),[[y-3,x,z,2.41,2.41],[y+h*.69,x,z,1.86,1.86,0x696368],
      [y+h*.7,x,z,1.81,1.81,rust],[y+h*.81,x,z,1.77,1.77,ivory],
      [y+h*.92,x,z,1.68,1.68,oxide],[y+h,x,z,1.49,1.49,0x95897e],
      [y+h+.017,x,z,1.14,1.14,0x544848],[y+h-.53,x,z,1.14,1.14,ink]],
    eco?10:19);
  };
  stack(-14,21.5,17.4);stack(-9.8,23.2,15.2);
}

function promenade(pool,hardware,eco){
  const {block,girder}=hardware(pool);
  const surface=pool.plane((x,z,y)=>[x,quay+y,z]);
  const {left,right,front,back,end,low,high}=apron;
  const middle=(low+high)*.5;
  const colors=[0x4a525f,0x4f5665,0x505764,0x525962,0x515561];
  function pier(x,z,w,d){
    block(x,quay-1.18,z,w,2.19,d,0x343b44);
    const n=Math.ceil(w/2.54),m=Math.ceil(d/2.81);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const u=x-w/2+(i+.5)*w/n,v=z-d/2+(j+.5)*d/m;
      block(u,quay-.112,v,w/n-.018,.224,d/m-.018,colors[(i+2*j)%5]);
      if(!eco)for(const d of sides)surface.panel(u+d*(w/n*.5-.077),v+.38,.004,.046,.16,0x888684);
    }
  }
  pier(0,(front+back)*.5,right-left,back-front);
  for(const d of sides)pier(d*(end+right)*.5,middle,end-right,high-low);
  function rail(x,z,u,v){
    const len=Math.hypot(u-x,v-z),n=Math.ceil(len/2.8);
    const step=h=>[x,h+quay,z];
    for(let j=0;j<=n;j++){
      const a=j/n,xx=x+(u-x)*a,zz=z+(v-z)*a;
      block(xx,quay+.58,zz,.143,1.14,.143,steel);
      block(xx,quay+1.13,zz,.182,.194,.182,j%3?ivory:amber,j%3?metal:lamp);
      if(j%3===0)block(xx,quay-1.92,zz,.748,6.42,.748,0x424850);
    }
    for(const h of [.46,1.031])girder(step(h),[u,h+quay,v],.064,h===.46?oxide:ivory);
    girder(step(.137),[u,.137+quay,v],.163,slate);
  }
  for(const d of sides){
    rail(d*right,front,d*right,low);
    rail(d*right,high,d*right,back);
    rail(d*right,back,d*2.66,back);
    rail(d*right,high,d*end,high);
    rail(d*right,low,d*end,low);
    rail(d*end,low,d*end,high);
    for(const k of [-1,1]){
      const z=middle+2.28*k;
      surface.panel(d*14.09,z,.012,17.37,.078,amber,metal);
    }
    surface.panel(2.61*d,(front+back)*.5,.008,.113,17.32,0xc3ac77,metal);
    for(let i=0;i<9;i++){
      const z=front+1.48+1.49*i;
      surface.strip(0,z+.31,d*.68,z,.011,.086,i%3?0x9b865e:ice,i%3?metal:lamp);
    }
    for(let j=0;j<9;j++){
      const x=d*(3.74+2.24*j);
      surface.strip(x,middle-.57,x+d*.42,middle,.012,.079,ivory,metal);
      surface.strip(x,middle+.57,x+d*.42,middle,.012,.079,ivory,metal);
    }
    for(const z of [front+.62,low+1.42]){
      const x=d*(z===front+.62?8.21:24.11),v=(z===front+.62?front:low)-.24;
      block(x,quay-1.26,v,.85,1.04,.76,oxide);
      block(x,quay+.934,v,.48,1.85,.49,slate);
      block(x,quay+2.01,v,.43,.31,.43,amber,lamp);
    }
    // Mechanical wings framing the entrance.
    block(2.63*d,quay+2.91,back+.88,.77,5.86,1.82,steel);
    block(d*2.37,quay+2.24,back-.082,.13,4.42,.19,ice,lamp);
    block(d*3.79,quay+1.86,back+.17,1.63,3.81,.81,ink);
    for(let j=0;j<4;j++)block(d*3.86,quay+.73+j*.63,back-.251,1.45,.37,.09,slate);
    block(d*1.153,quay+2.04,back+.12,2.28,4.07,.59,0x65768d);
    block(d*1.153,quay+2.24,back-.204,1.37,1.63,.081,ink);
    for(let j=0;j<4;j++)block(d*1.153,quay+.33+j*.123,back-.21,1.73,.051,.081,oxide);
    for(let j=0;j<3;j++)block(d*(1.15+.221*(j-1)),quay+2.24,back-.26,.093,1.23,.02,ice,lamp);
    block(d*.13,quay+1.97,back-.23,.076,3.84,.07,ivory);
    block(d*end,quay+1.47,middle,.43,2.96,2.46,slate);
    block(d*(end-.239),quay+1.63,middle,.09,1.82,1.89,ink);
    block(d*(end-.299),quay+.583,middle,.054,.084,1.39,d>0?ice:amber,lamp);
    // At arm's length the recessed terminal has separate speakers,
    // an illuminated call switch and two vertical bumper rails.
    for(const s of sides){
      block(d*(end-.218),quay+1.6,middle+s*1.117,.127,2.52,.118,steel);
      block(d*(end-.296),quay+1.6,middle+s*1.112,.045,2.16,.038,d>0?ice:amber,lamp);
      for(let j=0;j<4;j++)block(d*(end-.226),quay+2.555+.066*j,middle+s*.61,.045,.026,.562,ink);
    }
    block(d*(end-.229),quay+2.692,middle,.13,.16,.28,ice,lamp);
  }
  rail(left,front,right,front);
  block(0,quay+4.99,back+.12,6.82,1.914,2.14,ink);
  block(0,quay+5.88,back+.02,7.31,.29,2.48,ivory);
  block(0,quay+4.121,back-.925,6.6,.044,.19,ice,lamp);
  for(const s of sides){
    block(2.675*s,quay+1.44,back-.316,.504,.931,.137,ink);
    block(2.675*s,quay+1.5,back-.397,.35,.584,.044,steel);
    for(const i of [1,-1])girder([2.675*s+i*.119,quay+1.471,back-.427],[2.675*s,quay+1.593,back-.427],.028,amber,lamp);
  }
  for(const {x,z} of landingStops){
    surface.ring(x,z,.017,1.09,.076,x===0?amber:ice,lamp);
    surface.ring(x,z,.016,.98,.18,0x283843,metal);
  }
}

export function oldBase(hardware,eco){
  const pool=workshop(eco);
  coast(pool,eco);
  ruins(pool,hardware,eco);
  radio(pool,hardware,eco,29,-10);
  dockCrane(pool,hardware,eco,-30,-7,-1);
  promenade(pool,hardware,eco);
  return pool.geometry();
}

// A separate frustum test keeps the close-up mesh off the skyline
// and out of the duel at the summit.
export function baseDetail(root,material,hardware,eco,exhibits){
  const target=new T.Vector3(root.position.x,4.8,root.position.z);
  let base=null;
  return eye=>{
    if(eye.distanceToSquared(target)>(eco?161:196)**2){
      if(base)base.visible=false;
      return;
    }
    if(!base){
      base=new T.Mesh(oldBase(hardware,eco),material);
      base.name='Ancienne base · quai des finales';
      root.add(base);
    }
    if(!base.children.length&&eye.distanceToSquared(target)<56**2)quayScreens(base,eco,exhibits);
    base.visible=true;
  };
}
