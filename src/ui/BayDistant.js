import * as T from 'three';
import { bayHarbour } from './BayHarbour.js';
import { islands,bridges,radius } from '../content/BeaconStory.js';

const sides=[-1,1],tau=2*Math.PI;
const brass=0xe6a558,stone=0xafafa9,navy=0x203657,slate=0x384d69,pearl=0xffefb7;
const plain=0,lit=1,lantern=2,train=3;
const shop=5,tiles=6,stonework=7,belfry=8,canvas=9,oak=10,reef=11,leaves=12;
const amberLight=3.02;

// One indexed shell per shore, with detail faces at the end of the same
// index buffer. There are no independent objects to animate or sort.
function shell(archipelago){
  const positions=[],tint=[],index=[],details=[],landing=[],lamps=[],uv=[];
  const levels=[index,details,landing];
  let target=index;
  function face(color,kind,...points){
    const i=positions.length/3;
    for(const p of points){
      positions.push(...p);
      tint.push(color>>16,(color>>8)&255,color&255,kind);
    }
    if(archipelago){
      uv.push(0,0,255,0,points.length===3?128:255,255);
      if(points.length===4)uv.push(0,255);
    }
    target.push(i,i+1,i+2);
    if(points.length===4)target.push(i,i+2,i+3);
  }
  function box(x,y,z,w,h,d,c,kind=plain,angle=0){
    const co=Math.cos(angle),si=Math.sin(angle);
    const at=(u,v,t)=>[x+(co*u*w+si*t*d)*.5,y+v*.5*h,z+(co*t*d-si*u*w)*.5];
    for(const s of sides)face(c,kind,at(s,-1,-1),at(s,1,-1),at(s,1,1),at(s,-1,1));
    face(c,kind,at(-1,-1,-1),at(1,-1,-1),at(1,1,-1),at(-1,1,-1));
    face(c,kind,at(-1,1,-1),at(1,1,-1),at(1,1,1),at(-1,1,1));
  }
  function tower(x,y,z,r,h,R,c,n=6,kind=plain){
    const point=(i,r,v)=>[x+Math.sin(i*tau/n)*r,y+v,z+Math.cos(i*tau/n)*r];
    for(let i=0;i<n;i++){
      // The entire shipping channel is in front of this shore. Cull only
      // upright back walls, keeping the pitched roofs visible from above.
      if(archipelago&&R>=r*.75&&R<=r*1.25&&Math.cos((i+.5)*tau/n)>.68)continue;
      const a=point(i,r,0),b=point(i+1,r,0);
      if(R===0)face(c,kind,a,b,[x,y+h,z]);
      else face(c,kind,a,b,point(i+1,R,h),point(i,R,h));
    }
  }
  function arc(x,y,z,r,width,c,count=10){
    const at=(i,q,d=0)=>[x+q*Math.cos(i*Math.PI/count),y+q*Math.sin(i*Math.PI/count),z+d];
    for(let i=0;i<count;i++){
      face(c,plain,at(i,r),at(i,r+width),at(i+1,r+width),at(i+1,r));
      face(navy,plain,at(i,r+width),at(i+1,r+width),
        at(i+1,r+width,1),at(i,r+width,1));
    }
  }
  function flame(x,y,z,r,color,star=false){
    if(star){
      const edge=i=>{
        const a=i*Math.PI/5,l=i%2?r*.438:r;
        return [x+l*Math.sin(a),y+l*Math.cos(a),z];
      };
      for(let i=0;i<10;i++)face(color,lantern,[x,y,z-.3],edge(i),edge(i+1));
    }else{
      tower(x,y-r*1.35,z,.04,r*1.35,r,color,6,lantern);
      tower(x,y,z,r,r*1.35,0,color,6,lantern);
    }
    lamps.push({x,y,z,r,color});
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('tint',new T.Uint8BufferAttribute(tint,4));
    g.setIndex(index.concat(details,landing));
    g.computeVertexNormals();
    if(archipelago){
      g.setAttribute('uv',new T.Uint8BufferAttribute(uv,2,true));
      const packed=Int8Array.from(g.attributes.normal.array,n=>Math.round(n*127));
      g.setAttribute('normal',new T.Int8BufferAttribute(packed,3,true));
    }
    return {g,count:index.length,middle:index.length+details.length,lamps};
  }
  return {box,tower,arc,flame,face,geometry,detail(level){target=levels[level];}};
}

function archipelago(model,eco){
  const {box,tower,arc,flame,face,detail}=model;
  const roofs=[0xbd4633,0x197c71,0x66529f];
  for(const bridge of bridges){
    const {x,z,angle,length}=bridge;
    box(-x,.07,-z,4.4,1.08,length-24,slate,plain,angle);
    box(-x,.79,-z,4.72,.35,length-24,brass,lit,angle);
  }
  // Facing south from the city reverses both axes of the local island map.
  for(const [i,p] of islands.entries()){
    const x=-p.x,z=-p.z,c=p.color,roof=roofs[i];
    tower(x,-3,z,radius+2,3,radius,slate,12,stonework);
    tower(x,0,z,radius,.68,radius,i?stone:0xc38a61,12,stonework);
    tower(x,.68,z,radius,.07,0,slate,12);
    for(const s of sides){
      const u=x+3.95*s;
      tower(u,.6,z,1.21,4.71,.98,stone,6,stonework);
      tower(u,5.31,z,1.21,.96,1.09,pearl,6,lit);
      tower(u,6.27,z,1.52,2.77,0,roof,6,tiles);
      if(i===2){
        tower(x+s*9.51,-2,z+19.82,3.8,13.43,3.64,slate,8,belfry);
        tower(x+s*9.51,11.43,z+19.82,4.08,8.1,0,roof,8,tiles);
        if(!eco){
          detail(1);
          tower(x+s*9.51,10.46,z+19.82,4.08,.67,4.08,brass);
          detail(0);
        }
      }
    }
    arc(x,4.7,z-.5,3.5,.87,stone,8);
    // Keep the low light visible below the passenger arch from both the
    // bow lookout and the chase camera.
    flame(x,i?5.83:amberLight,z-.93,i?1.29:.83,c);
    // Bell enclosures and the round lantern gallery above each dial.
    box(x,8.92,z,7.77,.91,1.58,navy);
    tower(x,9.37,z,1.81,1.1,1.22,roof);
    tower(x,10.47,z,1.29,1.04,1.29,c,6,lit);
    tower(x,11.51,z,1.53,1.93,0,roof,6,tiles);
    if(i===0){
      // Clock, cranes and red shingled market across the passenger steps.
      for(const s of sides){
        // Keep the flagstones clear below the brass arch at the landing.
        box(2.28*s,2.52,-15.8,.52,6.41,.63,navy);
        tower(2.28*s,5.73,-15.8,.88,1.31,0,roof,6,tiles);
      }
      box(0,5.36,-15.8,5.11,.85,.67,navy);
      amberMarket(model,eco);
    }else if(i===1){
      // The tree is behind the two tiers of jade roofs.
      const centre=z+24.8;
      tower(x,-2,centre,8,4,7,slate,8);
      tower(x,1,centre,2.3,15,1.42,0x684d49);
      for(let j=0;j<7;j++){
        const a=j*2.4,u=x+5.64*Math.sin(a),v=centre+4.47*Math.cos(a);
        tower(u,10.72+1.13*j,v,5.37,3.33,1.52,j%2?0x7baa77:roof,5,leaves);
      }
      for(const s of sides){
        const u=x+8.74*s,v=z+19.96;
        tower(u,-2,v,4.78,9,2.27,0x356469,6,belfry);
        for(let j=0;j<3;j++)tower(u,6+j*2,v,5-j*.9,2.38,.6,roof,6,tiles);
      }
    }else{
      tower(x,-2,z+24,4.54,19.1,4.24,stone,8,belfry);
      tower(x,17.1,z+24,4.6,9,0,roof,8,tiles);
      box(x,22.26,z+23,.68,11,.66,brass);
      face(c,lit,[x,27.5,z+23],[x,25.5,z+23],[x-4.37,26.36,z+23]);
      tower(x,16.18,z+24,4.61,.69,4.67,brass,8);
    }
    if(eco&&i)continue;
    detail(1);
    for(const s of sides){
      if(i===0){
        // Vary the amber crowns on the water's edge, away from the lamps.
        // Distant leaf clusters share one plane, close ones have volume.
        const n=eco?1:3;
        if(eco)detail(2);
        for(let j=0;j<n;j++){
          const a=.748+j*.39,xx=14.2*s*Math.sin(a),vv=-14.2*Math.cos(a);
          if(!eco)tower(xx,-1.47,vv,3.03,2.48,1.7,j%2?stone:slate,5,reef);
          face(0x643a32,oak,[xx-.34,.54,vv],[xx+.34,.54,vv],[xx+.21,3.1,vv],[xx-.21,3.1,vv]);
          const y=2.33+.31*j+.18*s;
          if(eco){
            // Low seven-point canopy readable from the bow in portrait.
            const edge=[[-2,.04],[-.82,-.67],[1.38,-.54],[2,.45],[1,1.24],[-.24,2.17],[-1.43,1.72]];
            for(let k=0;k<edge.length;k++){
              const at=([u,h])=>[xx+u,y+h,vv];
              face(k<3?0xb63b25:0xe98730,leaves,at(edge[k]),at(edge[(k+1)%edge.length]),[xx,y+.53,vv-1]);
            }
          }else for(let k=-1;k<=1;k++){
            const p=xx+k*1.04,q=vv+.71*k*s,r=k?1.09:1.55;
            const shade=k<0?0xad3f24:k?0xe16e2d:0xf79a39;
            const base=y-.84-.43*k*s;
            tower(p,base,q,.4,.87,r,shade,5,leaves);
            tower(p,base+.87,q,r,k?1.23:1.88,.32,shade,5,leaves);
          }
        }
        if(eco)continue;
      }
      const u=x+s*6,v=z+15.98;
      tower(u,-2,v,1.31,10+i,1.14,stone);
      tower(u,8+i,v,1.38,1.06,1.37,c,6,lit);
      tower(u,9.06+i,v,1.51,3.41,0,roof);
      // Rock, foliage and capstones silhouette the foot of the arch.
      if(i)for(let j=0;j<3;j++){
        const a=.74+j*.42,xx=x+14.2*s*Math.sin(a),vv=z-14.2*Math.cos(a);
        tower(xx,-1.47,vv,3.03,2.48,1.7,j%2?stone:slate,5);
        tower(xx,.83,vv,.39,1.55,.29,0x70412a,4);
        const h=2.31+j*.29,r=2.29+j*.13;
        const leaf=i===1?0x477f64:0x754676;
        tower(xx,1.51,vv,.4,h*.58,r,leaf,5,leaves);
        tower(xx,1.51+h*.58,vv,r,h*.63,0,leaf,5,leaves);
      }
      for(let j=0;j<4;j++){
        const a=.52+j*.31,px=x+Math.sin(a)*s*14,pz=z-14*Math.cos(a);
        tower(px,.53,pz,.97,1.8,.82,slate,4);
        tower(px,2.33,pz,.82,.59,0,pearl,4,lit);
      }
    }
    if(!eco)arc(x,4.7,z-.57,3.42,.24,brass,10);
    detail(0);
  }
  detail(2);
  amberLanding(model,eco);
  detail(0);
}

// The terraced market follows the heights, stock colours and striped
// canvas of the working port on the playable side (BeaconIsles).
function amberMarket({face,box,detail},eco){
  const wood=0x713b33,paint=[0xd25534,0x9f3434,0x297382];
  for(const s of sides){
    const u=s*19.7;
    box(u,-.91,0,8.52,3.04,17.4,slate,stonework);
    for(let i=0;i<3;i++){
      const x=u+s*(i%2)*.82,z=3.48*i-5.81,h=4.4+i*1.3;
      const roof=paint[i],accent=i===2?0xa9d2c3:0xf2bd84;
      face(accent,shop,[x-2.14,.55,z-1.64],[x+2.14,.55,z-1.64],[x+2.14,h,z-1.64],[x-2.14,h,z-1.64]);
      for(const d of sides){
        const px=x+d*2.14;
        face(accent,shop,[px,.55,z-1.64],[px,.55,z+1.64],[px,h,z+1.64],[px,h,z-1.64]);
        face(wood,oak,[px,h,z-1.65],[px,h,z+1.65],[px,h+1.43,z]);
        const end=z+d*2;
        face(roof,tiles,[x-2.57,h-.1,end],[x+2.57,h-.1,end],[x+2.57,h+1.48,z],[x-2.57,h+1.48,z]);
      }
      if(i)detail(1);
      const v=z-1.68;
      face(roof,canvas,[x-2.09,1.79,v-1.39],[x+2.09,1.79,v-1.39],[x+2.09,2.38,v],[x-2.09,2.38,v]);
      if(!eco){
        detail(1);
        const m=x-s*2.16;
        face(roof,canvas,[m-s*1.49,1.83,z-1.58],[m-s*1.49,1.83,z+1.58],[m,2.38,z+1.58],[m,2.38,z-1.58]);
        box(x,h+1.47,z,5.25,.134,.18,brass);
        if(!i)for(const d of sides)box(x+d*2.14,2.44,v,.26,3.8,.26,wood);
      }
      detail(0);
    }
    // Hoists are seen side-on from the channel. The bracing and hanging
    // loads can be single faces without adding more geometry on the far LOD.
    const c=u+3*s;
    box(c,5.44,5.7,.74,12,.76,navy);
    const bar=(a,b,h,k)=>face(k,plain,[a[0],a[1]-h,5.2],[b[0],b[1]-h,5.2],[b[0],b[1]+h,5.2],[a[0],a[1]+h,5.2]);
    bar([c+s*2.9,8],[c-s*6.28,10],.29,wood);
    bar([c,4],[c-s*2.73,9.3],.29,brass);
    bar([c,11.44],[c-s*6.28,10],.074,navy);
    bar([c,11.44],[c+s*2.9,8],.074,navy);
    detail(1);
    const hook=c-s*5.59;
    face(navy,plain,[hook-.074,9.84,5.2],[hook+.074,9.84,5.2],[hook+.074,5.73,5.2],[hook-.074,5.73,5.2]);
    box(hook,5.31,5.7,1.71,1.22,1.37,wood,oak);
    box(u,.63,-8.73,8.7,.16,.31,brass);
    detail(0);
  }
}

// Replicate the brass landing at the playable amber quay. Match the
// silhouette from the city dock, then add trim in the outer channel.
function amberLanding({face,box,tower,detail},eco){
  const wood=0x8c4c30,red=0xb83229;
  const panel=(x,y,z,w,h,c,k=plain)=>face(c,k,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],
    [x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
  const diamond=(x,y,z,r,c,k=lit)=>face(c,k,[x-r,y,z],[x,y-r,z],[x+r,y,z],[x,y+r,z]);
  const line=([x,y,z],[u,v,w],h,c)=>face(c,plain,[x,y-h,z],[x,y+h,z],[u,v+h,w],[u,v-h,w]);
  if(!eco)detail(1);
  box(0,.27,-15.08,4.35,.76,1.66,navy);
  for(let i=0;i<9;i++){
    const y=.53-.183*i,z=-16.04-.232*i;
    panel(0,y,z-.12,4.36,.213,i%2?wood:0x57352b);
    face(wood,plain,[-2.18,y+.106,z-.12],[2.18,y+.106,z-.12],[2.18,y+.106,z+.12],[-2.18,y+.106,z+.12]);
    panel(0,y+.069,z-.122,4.36,.065,brass);
  }
  for(const y of [4.9,5.83])box(0,y,-15.8,5.32,.11,.73,brass);
  for(const s of sides){
    const x=2.28*s;
    face(wood,plain,[x,-1.34,-15.99],[x,-1.34,-18.04],[x,-.85,-18.04],[x,.63,-15.99]);
    // Twin bronze posts, pendant lamps and the ten lights of the city.
    if(!eco)detail(1);
    box(x,5.36,-15.8,.72,1.16,.83,red);
    diamond(x,5.36,-16.23,.31,brass);
    diamond(x,5.36,-16.24,.17,pearl,lantern);
    detail(2);
    box(x,1.06,-15.8,.64,1.31,.69,wood);
    for(const y of [.53,1.58,4.69,5.97])box(x,y,-15.8,.78,.13,.86,brass);
    for(let i=0;i<5;i++)diamond(s*(.19+i*.356),5.36,-16.151,.118,pearl,lantern);
    line([x,5.8,-15.8],[s*3.23,5.8,-15.8],.062,brass);
    box(2.98*s,5.39,-15.8,.076,.81,.11,navy);
    box(2.98*s,4.93,-15.8,.41,.49,.33,pearl,lantern);
    box(2.06*s,-.49,-18.04,.46,1.9,.45,wood);
    box(2.06*s,.43,-18.04,.56,.14,.53,brass);
    tower(2.06*s,.5,-18.04,.229,.58,0,pearl,5,lantern);
    line([s*2.08,.44,-18.04],[s*2.24,1.86,-15.74],.086,brass);

    // Two connected facets per rock. The top plane slopes into a dark
    // wet edge that intersects the wave surface instead of floating above.
    const rock=(x,z,r,i)=>{
      const y=.17+.36*Math.sin(2.61*i+s),c=[0x354858,0x4d565f,0x655957][i%3];
      const a=[x-r,y-.34,z],b=[x+.45*r,y-.5,z-.43],d=[x+r,y-.26,z+.2];
      face(c,reef,[x-1.28*r,-1.99,z-.45],[x+.89*r,-1.99,z-.97],b,a);
      face(c,reef,a,b,d,[x-.26*r,y+.27,z+.96]);
      if(!eco)face(navy,reef,[x+.89*r,-1.99,z-.97],[x+1.41*r,-1.99,z],d,b);
    };
    // Mooring piles, rope rail and landing lights.
    for(let j=0;j<5;j++){
      const u=s*(4.17+j*1.82),z=-18.3+Math.sin(j*.224)*4.1;
      if(!eco)detail(1);
      box(u,.41,z,.43,4.31,.42,wood);
      box(u,2.52,z,.61,.22,.59,brass);
      tower(u,2.63,z,.27,.68,0,pearl,5,lantern);
      if(j<4)line([u,1.42,z],[u+s*1.82,1.42,-18.3+Math.sin((j+1)*.224)*4.1],.11,wood);
      detail(2);
      if(eco){
        rock(u-.75*s,z+.27,1.38,j);
        continue;
      }
      box(u-.62*s,-.54,z+1.86,1.82,1.91,2.17,slate);
      box(u-.62*s,.44,z+1.86,1.83,.24,2.23,brass);
      rock(u-.75*s,z-.23,1.38,j);
      rock(u,z-.91,.78,j+1);
    }
    const px=s*3.95;
    for(const [h,r,c] of [[.88,1.53,navy],[1.21,1.43,brass],[4.83,1.19,brass],[6.26,1.61,brass]]){
      tower(px,h,0,r,.32,r,c);
    }
    panel(px,3.15,-1.25,1.11,2.68,red);
    diamond(px,3.33,-1.27,.55,brass);
    diamond(px,3.33,-1.28,.23,pearl);
    for(const d of sides)box(px+d*.59,5.76,-1,.11,1.17,.23,navy);
    const u=s*19.7;
    for(let i=0;i<5;i++){
      const dx=u+(i-2)*1.87;
      rock(dx,-9.34+.42*Math.cos(i),1.5,i+1);
      if(!eco)rock(dx+1.13,-9.36-.74*Math.sin(i),1.17,i);
    }
    if(eco)continue;
    for(const [y,r] of [[6.92,1.36],[7.49,1.01]]){
      tower(px,y,0,r,1.43,0,red);
      tower(px,y,0,r,.127,r,brass);
    }
    // Timber fenders in front of the granite wall.
    for(let j=-2;j<=2;j++){
      const x=u+j*1.87;
      box(x,.05,-8.82,.29,2.57,.48,wood);
      box(x,1.33,-8.82,.4,.19,.52,brass);
    }
    // Festoons between the two cranes and the clock.
    const at=i=>[s*(3+i*1.76),8.74+.13*i-2.41*Math.sin(i*Math.PI/10),4];
    for(let j=0;j<10;j++){
      line(at(j),at(j+1),.061,navy);
      const [x,y,z]=at(j);
      diamond(x,y-.22,z,.23,pearl,lantern);
    }
  }
  if(!eco)detail(1);
  for(let j=0;j<24;j++){
    const at=(i,r)=>[Math.cos(tau*i/24)*r,amberLight+Math.sin(tau*i/24)*r,-1.18];
    face(brass,lit,at(j,1.23),at(j,1.34),at(j+1,1.34),at(j+1,1.23));
  }
}

function metropolis(model,eco){
  const {box,tower,arc,flame,face,detail}=model;
  const cobalt=0x30749d,ice=0x7dfcfa;
  // Distant housing is stepped down toward the arena's gold dome.
  box(0,-1.47,3,54,2.94,15,navy);
  box(0,.15,-4.73,54,.36,.33,brass);
  for(const s of sides)for(let i=0;i<7;i++){
    const x=s*(7.16+i*3.19),z=5.1+Math.sin(i*1.82)*2.8;
    const h=3.4+.68*i+2.6*Math.sin(i*3.7+.23*s)**2;
    box(x,h*.5,z,3.4,h,4.21,i%2?slate:navy);
    if(i%2)box(x,h+.62,z,2.16,1.25,2.18,cobalt);
    if(i%3===0)box(x,h+1.73,z,.26,3.47,.26,stone);
    if(!eco){
      detail(1);
      for(let j=0;j<4;j++){
        const pane=(i+j)%3;
        const u=x+(pane===2?.57:pane===1?-.57:0),v=h-1-j*1.26;
        box(u,v,z-2.153,pane?1.39:2.41,.33,.2,pane?ice:pearl,lit);
      }
      detail(0);
    }
  }
  tower(0,0,2,7.36,5.46,6.94,navy,14);
  tower(0,5.46,2,7.16,.63,7.16,brass,14,lit);
  for(let j=0;j<4;j++){
    const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
    tower(0,6.09+4.41*Math.sin(a),2,6.86*Math.cos(a),
      4.41*(Math.sin(b)-Math.sin(a)),j===3?0:6.86*Math.cos(b),j===3?brass:cobalt,16);
  }
  for(const s of sides){
    const x=s*5.96;
    box(x,3.28,-2.36,1.47,6.56,1.46,slate);
    tower(x,6.56,-2.36,1.19,2.21,0,brass);
    box(x,4.41,-3.18,.41,4.31,.16,ice,lit);
    for(let i=0;i<3;i++){
      const u=s*(3.28+1.73*i),z=2-Math.sqrt(7.43**2-u*u);
      box(u,2.66,z,.61,5.36,.71,brass);
      box(u-.41*s,2.47,z-.31,.26,3.42,.34,ice,lit);
    }
    for(const a of [.39,.87,1.33]){
      const rib=(j,w)=>{
        const b=j*Math.PI/8,r=6.98*Math.cos(b);
        return [s*r*Math.sin(a)+w,6.14+4.49*Math.sin(b),2-r*Math.cos(a)];
      };
      for(let i=0;i<4;i++)face(brass,lit,rib(i,-.079),rib(i,.079),rib(i+1,.079),rib(i+1,-.079));
    }
  }
  arc(0,4.92,-5.17,2.14,.36,brass);
  flame(0,5.4,-5.28,1.31,pearl,true);
  flame(0,10.91,2,.56,brass);
  // One continuous viaduct with a shuttle. Its lit windows share the
  // same per-vertex offset, so the train stays in the opaque batch.
  box(0,1.78,-8.4,53,.54,1.13,navy);
  box(0,1.99,-9.03,53,.17,.08,ice,lit);
  for(let i=-4;i<=4;i++)box(i*5.61,-.3,-8.4,.51,3.82,.74,slate);
  for(let j=-1;j<2;j++){
    box(2.77*j,2.62,-8.4,2.66,1.12,.88,stone,train);
    box(2.77*j,2.67,-8.89,2.31,.51,.08,ice,train+1);
  }
  // The ten cells of the arena crown and the station outside it.
  // Leave their lights neutral: no tournament state on this shore.
  detail(1);
  for(const s of sides){
    for(let i=0;i<5;i++){
      const x=s*(2.87+i*.48),h=7.95-i*.34;
      box(x,(h+5.33)/2,-4.88,.46,h-5.33,.39,navy);
      box(x,h,-4.88,.48,.12,.43,brass);
      face(pearl,lit,[x-.16,h-.37,-5.11],[x,h-.15,-5.11],[x+.16,h-.37,-5.11],[x,h-.59,-5.11]);
    }
    const x=s*12.01;
    box(x,.66,-8.2,.89,4.27,1.1,slate);
    box(x,3.8,-8.13,5.97,.35,1.88,navy);
    box(x,3.8,-9.11,6.12,.18,.15,brass,lit);
    if(eco)continue;
    for(const d of sides){
      box(x+2.6*d,2.49,-7.59,.23,2.88,.18,stone);
      box(x+2.6*d,2.49,-7.71,.09,2.88,.12,ice,lit);
    }
    for(let j=0;j<5;j++){
      const u=s*(1.17+j*1.76);
      box(u,1.32,-5.6,.38,3.72,.38,slate);
      box(u,3.1,-5.6,.55,.31,.52,brass);
    }
  }
  if(!eco)for(let j=-1;j<2;j++){
    box(2.77*j,3.13,-8.4,2.34,.16,.94,cobalt,train);
    for(const d of [-1,0,1])box(2.77*j+d*.54,2.67,-8.96,.087,.57,.11,navy,train);
  }
}

// A single strip of UVs per face suffices for the harbour. The island
// relief, lit panes and tiles fade before their spacing goes subpixel.
const shoreFragment=`
  uniform float night,mist;
  varying vec3 color;
  varying vec3 surface;
  varying vec2 heightDetail;

  // Cut blocks are staggered, with a pale salt mark above the waterline.
  float blocks(vec2 v){
    v.x+=.5*mod(floor(v.y),2.);
    vec2 joint=fract(v);
    return .81+.22*fract(dot(floor(v),vec2(.555,.343)))
        -.22*float(joint.x<.067||joint.y<.103)+.11*step(.77,joint.y);
  }
  void main(){
    vec3 rgb=color;
    float kind=floor(surface.z+.5),detail=heightDetail.y,y=heightDetail.x;
    vec2 uv=surface.xy;
    float x=uv.x,h=uv.y;
    vec3 wood=vec3(.39,.187,.134)*(1.-.44*night);
    vec3 gold=vec3(.927,.646,.277)*(1.-.23*night);
    vec3 glass=vec3(1.,.823,.478)+night*vec3(.11,.044,.09);
    if(kind==5.){ // Timber walls and shutters on a two-bay shop.
      float bay=abs(fract(x*2.)-.5)*2.;
      vec3 wall=rgb*(.95+.063*step(.2,fract(h*15.)));
      float beam=min(x,1.-x);
      if(beam<.054||abs(h-.437)<.036||h>.921||h<.06)wall=wood;
      if(abs(x-.5)<.189&&h<.422)wall=wood*(.71+.28*step(.15,fract(x*17.)));
      if(abs(h-.682)<.191&&bay<.683){
        wall=wood;
        if(bay<.551&&abs(h-.682)<.151){
          wall=glass*(.83+.24*fract(h*3.));
          if(bay<.065||abs(h-.706)<.015)wall=wood;
        }
        if(abs(h-.494)<.022)wall=gold;
      }
      wall*=1.-.36*smoothstep(.78,.97,h);
      wall+=night*vec3(.29,.103,.015)*max(0.,1.-abs(h-.59)*3.-bay*.36);
      rgb=mix(rgb,wall,(1.-mist)*(.6+.4*detail));
    }else if(kind==6.){ // Clay tiles, shadow beneath the ridge capping.
      float row=fract(h*8.);
      float column=fract(x*11.+.5*mod(floor(h*8.),2.));
      rgb*=1.+detail*(.27*row-.175*step(.81,row)-.16*step(.86,column));
      if(h<.071||h>.9)rgb=mix(rgb,gold,.74*(1.-mist));
    }else if(kind==7.||kind==8.){
      rgb*=mix(1.,blocks(vec2(x*4.2,y*2.39)),detail);
      if(kind==8.){
        float u=abs(x-.5);
        if(h>.81||abs(h-.347)<.012)rgb*=.59;
        if(h>.91&&h<.961||abs(h-.574)<.02)rgb=mix(rgb,gold,.74*(1.-mist));
        if(u<.23&&h>.614&&h<.796-.79*u*u){
          vec3 pane=u>.169||h<.636||h>.776-.79*u*u?wood:glass;
          rgb=mix(rgb,pane,.83*(1.-mist));
        }
      }
    }else if(kind==9.){
      if(mod(floor(x*7.),2.)>.5)rgb=mix(rgb,vec3(.949,.829,.613)*(1.-.28*night),1.-mist);
      rgb*=.86+.39*h-.29*step(h,.16);
    }else if(kind==10.){
      rgb*=1.+detail*(.085-.24*step(.76,fract(x*8.)));
    }else if(kind==11.){
      rgb*=.73+.47*h;
    }else if(kind==12.){
      vec2 tuft=floor(uv*vec2(8.,6.));
      float scatter=fract(dot(tuft,vec2(.739,.372)));
      rgb*=.79+.31*h+.24*detail*(scatter-.5);
    }
    if(kind!=2.&&y<.51){
      float tide=y+.943+.052*sin(uv.x*21.);
      rgb*=.57+.43*smoothstep(.0,1.35,tide);
      rgb+=vec3(.034,.083,.086)*max(0.,1.-abs(tide-.13)*5.)*detail;
    }
    gl_FragColor=vec4(rgb,1.);
  }
`;

function material(uniforms,island){
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,toneMapped:false,
    defines:island?{}:{ARCHIPELAGO:1},
    vertexShader:`
      attribute vec4 tint;
      uniform float t,night,mist;
      varying vec3 color;
      #ifdef ARCHIPELAGO
        varying vec3 surface;
        varying vec2 heightDetail;
      #endif
      void main(){
        float kind=tint.w;
        vec3 p=position;
        if(kind==3.||kind==4.)p.x+=21.*sin(t*.19);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        #ifdef ARCHIPELAGO
          surface=vec3(uv,kind);
          heightDetail=vec2(p.y,1.-smoothstep(52.,124.,abs(gl_Position.w)));
        #endif
        vec3 base=tint.rgb/255.;
        float side=.6+.35*abs(dot(normal,vec3(.69,.61,.39)));
        color=base*side*mix(vec3(1.,.945,.84),vec3(.49,.53,.798),night);
        if(kind==1.||kind==4.)color=base*(.76+.31*night);
        vec3 air=mix(vec3(.612,.677,.758),vec3(.125,.156,.312),night);
        air+=vec3(.146,.004,-.027)*(1.-abs(night*2.-1.));
        color=mix(color,air,mist+.12*(1.-smoothstep(-2.,3.,p.y)));
        if(kind==2.)color=base+vec3(.095);
      }`,
    fragmentShader:island?'varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}':shoreFragment
  });
}

function glints(lamps,uniforms){
  const pos=[],uv=[],shade=[],index=[];
  for(const {x,y,z,r,color} of lamps){
    const i=pos.length/3;
    for(const a of sides)for(const b of sides){
      pos.push(x,y,z-1.11*r);
      uv.push(a,b);
      shade.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255,r*5.86);
    }
    index.push(i,i+1,i+2,i+1,i+2,i+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('shade',new T.Float32BufferAttribute(shade,4));
  geo.setIndex(index);
  const glow=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    toneMapped:false,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      attribute vec4 shade;
      varying vec2 coord;
      varying vec4 light;
      uniform float t,night,mist;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=uv*shade.w*vec2(1.,.73);
        gl_Position=projectionMatrix*p;
        coord=uv;
        float pulse=.5+.5*cos(t*1.83+position.x*.23);
        light=vec4(shade.xyz,(.31+.38*night+.14*pulse)*(1.-mist*.77));
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying vec4 light;
      void main(){
        vec2 u=abs(coord);
        float falloff=max(0.,1.-length(u));
        float glare=exp(-19.*u.x)+exp(-47.*u.y);
        gl_FragColor=vec4(light.rgb,light.w*(.82+glare)*falloff*falloff);
      }`
  });
  const mesh=new T.Mesh(geo,glow);
  mesh.name='Feux du large';
  return mesh;
}

export function bayDistant(scene,{island,eco,reduced}){
  const origin=new T.Vector3(island?0:-55,island?-1.38:-.2,island?72:215);
  const scale=island?.83:.9;
  const frustum=new T.Frustum(),vp=new T.Matrix4();
  const bounds=island?new T.Box3(new T.Vector3(-24,-4,64),new T.Vector3(24,11,83)):
    new T.Box3(new T.Vector3(-98,-3,197),new T.Vector3(-12,25,277));
  const uniforms={t:{value:0},night:{value:0},mist:{value:0}};
  let group,mesh,lights,count,middle,quays;
  function build(){
    const model=shell(!island);
    if(island)metropolis(model,eco);
    else archipelago(model,eco);
    const built=model.geometry();
    middle=built.middle;
    count=built.count;
    group=new T.Group();
    group.position.copy(origin);
    group.scale.setScalar(scale);
    group.name=island?'Cité au large':'Archipel au large';
    mesh=new T.Mesh(built.g,material(uniforms,island));
    mesh.name='Silhouettes du détroit';
    mesh.renderOrder=72;
    group.add(mesh);
    lights=glints(built.lamps,uniforms);
    group.add(lights);
    scene.add(group);
  }
  function draw(camera,t,night,active,rain=false){
    const eye=camera.position;
    if(group)group.visible=false;
    quays?.hide();
    if(!active||eye.z<(island?-52:13)||eye.z>bounds.min.z)return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    drawShore(eye,t,night,rain);
    if(!island&&eye.z>=55.25){
      quays??=bayHarbour(scene,eco);
      quays.draw(eye,frustum,night,rain);
    }
  }
  function drawShore(eye,t,night,rain){
    const distance=eye.distanceTo(origin);
    if(distance>(island?126:217))return;
    if(!island&&eye.z<108){
      // Reject sightlines completely behind the solid seawall.
      const k=(108-eye.z)/(origin.z-eye.z);
      const x=eye.x+(origin.x-eye.x)*k;
      if(x+42*k< -91||x-42*k> -25)return;
    }
    if(!frustum.intersectsBox(bounds))return;
    if(!group)build();
    const far=distance>(island?84:186);
    group.visible=true;
    lights.visible=!far;
    mesh.geometry.setDrawRange(0,far?count:distance>113?middle:mesh.geometry.index.count);
    uniforms.t.value=reduced?0:t;
    uniforms.night.value=night;
    const fade=T.MathUtils.smoothstep(distance,island?35:115,island?122:217);
    const haze=island?.145:.043+.102*T.MathUtils.smoothstep(distance,33,123);
    uniforms.mist.value=haze+.415*fade+(rain?.25:0);
  }
  function dispose(){
    quays?.dispose();
    quays=null;
    if(!group)return;
    group.removeFromParent();
    for(const o of group.children){o.geometry.dispose();o.material.dispose();}
    group=mesh=lights=null;
  }
  return {draw,dispose};
}
