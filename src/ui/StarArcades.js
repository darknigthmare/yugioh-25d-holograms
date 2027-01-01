import * as T from 'three';
import { arcadeZ,onArcade } from '../content/StarWalkways.js';
import { beam } from './StarCityPromenades.js';

const sides=[-1,1],tau=Math.PI*2;
const ink=0x142238,night=0x243b59,brass=0xc08d50,ivory=0xffe6bd;
const classic=[0xffb954,0x68baff,0xd387ff],extra=[0xe7fff8,0xf6ce6b,0x62efff];
export const socketSpacing=1.32,signSpacing=4.22,courtFront=20.53;
export const courtPanel=school=>'Projection · '+school.title;

export function limitArcadeCamera(p,eye){
  if(!onArcade(p))return;
  const dx=eye.x-p.x,dz=eye.z-p.z;
  const distance=Math.hypot(dx,dz);
  if(!distance)return;
  for(let d=.12;d<distance+.12;d+=.12){
    const u=d/distance,x=Math.abs(p.x+u*dx),z=p.z+u*dz;
    const lane=Math.abs(z-arcadeZ)<2.02;
    const court=x>24.14&&x<41.86&&z>21.31&&z<39.74;
    if(lane||court||x>=50.7||x<=12.15)continue;
    const f=Math.max(0,d-.21)/distance;
    eye.x=p.x+f*dx;
    eye.z=p.z+f*dz;
    eye.y=1.6+f*(eye.y-1.6);
    return;
  }
  if(Math.abs(Math.abs(eye.x)-33)>8.78)eye.y=Math.min(4.78,eye.y);
}

// Six technique symbols projected from the floor. A single translucent mesh
// keeps the table permeable to the player and camera. There is no card face.
function projections(scene,school,colors){
  const vertices=[],rgb=[];
  function triangle(a,b,c,color,alpha){
    vertices.push(...a,...b,...c);
    const col=new T.Color(color);
    for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b,alpha);
  }
  for(const [j,color] of colors.entries()){
    const k=j+(school.id==='classic'?0:3);
    const base=school.x+(j-1)*socketSpacing,h=1.84-(j===1?0:.19),z=school.z;
    const point=(x,y,d=0)=>[base+x,h+y,z+d];
    function line(a,b,width=.038,tint=color){
      const vx=b[0]-a[0],vy=b[1]-a[1],l=Math.hypot(vx,vy);
      const dx=width*vy/(2*l),dy=-width*vx/(2*l);
      const p=point(a[0]+dx,a[1]+dy),q=point(a[0]-dx,a[1]-dy);
      const u=point(b[0]+dx,b[1]+dy),v=point(b[0]-dx,b[1]-dy);
      triangle(p,u,q,tint,.93);triangle(q,u,v,tint,.93);
    }
    function loop(x,y,r,n,turn=0,w=.03){
      const at=i=>[x+Math.sin(turn+tau*i/n)*r,y+Math.cos(turn+tau*i/n)*r];
      for(let i=0;i<n;i++)line(at(i),at(i+1),w);
    }
    // Smoked translucent backing keeps glyphs legible over the signs.
    // Front faces leave the view of the stands clear from behind.
    const left=point(-.472,-.659,-.006),right=point(.472,-.659,-.006);
    const up=point(-.472,.659,-.006),tip=point(.472,.659,-.006);
    triangle(left,right,up,ink,.47);triangle(up,right,tip,ink,.47);
    for(const s of sides){
      const p=[base-.16,.083,z+s*.038],q=[base+.16,.083,z+s*.038];
      const u=point(-.55,.78,s*.031),v=point(.55,.78,s*.031);
      triangle(p,q,u,color,.049);triangle(u,v,q,color,.049);
      const edge=[[-.42,-.69],[.35,-.69],[.49,-.55],[.49,.62],[.41,.7]];
      for(let i=1;i<edge.length;i++)line(edge[i-1].map(a=>a*s),edge[i].map(a=>a*s),.035);
      for(let i=0;i<=2;i++)line([-.25+.17*i,.566*s],[-.13+.17*i,.566*s],.021,ivory);
    }
    if(k===0){
      // Two offerings, one rising light.
      for(const s of sides){
        loop(s*.218,-.223,.116,4);
        line([s*.22,-.089],[0,.124]);
      }
      loop(0,.29,.166,4,0,.056);
    }else if(k===1){
      loop(0,0,.368,18);loop(0,0,.35,3);loop(0,0,.35,3,Math.PI);
      loop(0,0,.09,4,0,.05);
    }else if(k===2){
      for(const s of sides)loop(s*.124,0,.235,20,0,.044);
      line([0,-.17],[0,.17],.051,ivory);
    }else if(k===3){
      loop(0,0,.378,22);loop(0,0,.27,20);
      for(let i=-1;i<=1;i++)line([i*.098,-.14],[i*.098,.14],.039);
    }else if(k===4){
      for(let i=-1;i<=1;i++)loop(0,.148*i,.263,4,0,.034);
      line([-.265,0],[.265,0],.035);
    }else{
      loop(0,0,.171,6);
      for(const s of sides){
        line([.11*s,.07],[.28*s,.23]);
        line([.28*s,.23],[.28*s,.103]);
        line([.28*s,.23],[.15*s,.23]);
      }
      line([0,-.16],[0,-.39]);line([0,-.39],[-.11,-.28]);line([0,-.39],[.11,-.28]);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4));
  const mat=new T.MeshBasicMaterial({side:T.FrontSide,transparent:true,opacity:.98,depthWrite:false,
    forceSinglePass:true,toneMapped:false,vertexColors:true});
  const light=new T.Mesh(geo,mat);
  light.name=courtPanel(school);
  scene.add(light);
}

// Viewed from a ferry, the three stepped rows form a pair of solid
// abutments. Tie them together below the sightline of the central seats.
function seaWall({add,label,school,eco,trim,roof,accent,colors,rear}){
  const {x}=school,z=rear+3.56;
  const box=(...args)=>add('box',...args);
  const port=0xff6046,starboard=0x75ffd2;
  box(x,.082,z,4.27,2.77,.57,trim);
  box(x,1.437,z-.039,4.27,.152,.716,brass);
  // The three technique colours face the stands, with the same order as
  // on the training wall when the player turns back toward the court.
  box(x,.744,z-.304,3.98,.959,.128,ink);
  for(let i=-1;i<=1;i++){
    const u=x-i*1.14;
    add('rock',u,.792,z-.43,.26,.427,.106,colors[i+1],0,true);
    for(const dir of sides)box(u+dir*.419,.79,z-.389,.297,.068,.07,brass);
  }
  box(x,-.64,z+.062,17.26,.91,.67,ink);
  box(x,-.313,z+.24,17.47,.118,.41,brass);
  box(x,-.44,z+.253,17.21,.067,.41,accent,0,true);
  // The nameplate sits flush with the last row, below the view to the sea.
  box(x,.593,z+.337,7.36,1.67,.31,trim);
  box(x,.593,z+.483,7.05,1.49,.136,ink);
  label(x,.593,z+.562,6.99,1.42,school.title.toUpperCase(),accent);
  for(const s of sides){
    box(x,.593+s*.773,z+.472,7.26,.102,.205,brass);
    const bay=x+s*5.31,outer=x+s*8.46;
    box(bay,1.46,z+.047,6.46,.205,.44,trim);
    box(bay,1.57,z+.093,6.51,.086,.36,brass);
    box(bay,1.359,z+.272,6.33,.049,.045,accent,0,true);
    // The front stars hang from a rail just under the striped canopy.
    box(bay,4.92,rear+3.41,6.43,.123,.14,brass);
    box(bay,4.839,rear+3.49,6.44,.062,.077,trim);
    if(!eco)for(let i=-2;i<=2;i++)box(bay+i*.83,4.772,rear+3.37,.038,.27,.043,brass);
    // A brass rosette and three lit cabin windows on each side.
    const badge=x+s*4.09;
    add('column',badge,.607,z+.239,.708,.239,.708,brass,0,false,Math.PI/2);
    add('column',badge,.607,z+.381,.583,.139,.583,trim,0,false,Math.PI/2);
    add('star',badge,.607,z+.49,.458,.458,.45,accent,0,true);
    const mid=x+s*6.43;
    box(mid,.57,z+.153,3.54,1.46,.11,ink);
    for(let i=-1;i<=1;i++){
      const u=mid+i*1.14;
      box(u,.62,z+.237,1.025,.91,.069,i?accent:ivory,0,true);
      box(u,.7,z+.286,.087,1.19,.051,trim);
      if(!eco)box(u,.807,z+.296,1.06,.062,.059,trim);
    }
    for(const y of [.072,1.151])box(mid,y,z+.309,3.53,.129,.19,brass);
    // Piles extend below the waterline and protect the outboard corners.
    box(outer,.39,z+.281,.463,3.58,.48,ink);
    box(outer,2.19,z+.282,.531,.159,.53,brass);
    for(const y of [-.25,1.44])box(outer,y,z+.287,.48,.149,.506,roof);
    add('rock',outer,2.448,z+.283,.16,.297,.178,accent,0,true);
    // Red and green marks stand clear of the masonry and ferry routes.
    const u=x+s*12.23,v=z-.88;
    const light=s<0?port:starboard;
    add('column',u,-.949,v,.744,.472,.744,ink);
    add('column',u,-.653,v,.73,.147,.73,light);
    add('cone',u,-.189,v,.632,.893,.632,roof);
    add('column',u,.304,v,.091,1.278,.091,brass);
    box(u,.981,v,.396,.527,.397,light,0,true);
    if(s<0)box(u,1.348,v,.558,.21,.558,ink);
    else add('cone',u,1.39,v,.374,.329,.374,ink);
  }
}

export function trainingCourt({scene,add,label,school,eco,stream}){
  const {x,z}=school,s=Math.sign(x),west=x<0;
  const colors=west?classic:extra;
  const trim=west?0x783c39:0x17515c,roof=west?0xb24b3b:0x168484;
  const floor=west?0x66505b:0x345975,accent=west?0xffc97a:0x7affed;
  const box=(...args)=>add('box',...args);
  const post=(u,v,r,h,c)=>add('column',u,h*.5-.34,v,r,h+.68,r,c);
  const plaque=(u,y,v,w,h,text,tint,a=0)=>{
    box(u,y,v,w+.23,h+.18,.29,ink,a);
    for(const side of sides)box(u,y+side*(h*.5+.054),v,w+.41,.095,.34,brass,a);
    label(u+.159*Math.sin(a),y,v+.159*Math.cos(a),w,h,text.toUpperCase(),tint,a);
  };

  function gallery(a,b){
    const w=b-a,u=s*(a+b)/2;
    box(u,-.53,arcadeZ,w,.91,4.95,ink);
    box(u,-.91,arcadeZ,w,.65,4.48,trim);
    for(let i=0;i<7;i++){
      const dx=s*(a+(i+.5)*w/7);
      add('tile',dx,-.051,arcadeZ,w/7-.009,.094,4.58,i%2?floor:night);
      if(i%2!==0)for(const d of sides)
        box(dx,.012,arcadeZ+d*.233,.51,.02,.061,accent,-d*s*.49,true);
    }
    for(const q of sides){
      const v=arcadeZ+q*2.39;
      box(u,.112,v,w,.31,.25,trim);
      box(u,.58,v,w,.083,.086,brass);
      box(u,1.04,v,w,.15,.23,ink);
      box(u,1.124,v,w,.047,.14,accent,0,true);
      box(u,.012,v-q*.77,w,.026,.1,brass);
      box(u,.026,v-q*.87,w,.02,.039,accent,0,true);
      // The arcades are high and open-sided so both bridge views survive.
      box(u,5.83,v,w,.39,.33,trim);
      box(u,6.11,v,w,.139,.47,brass);
      box(u,6.74,arcadeZ+q*1.41,w,.23,3.18,roof,0,false,q*.46);
      for(let i=0;i<5;i++){
        const dx=s*(a+.59+(w-1.18)*i/4);
        box(dx,6.84,arcadeZ+q*1.41,.156,.238,3.24,brass,0,false,q*.46);
        if(i%2){
          box(dx,5.29,v,.1,1.11,.079,brass);
          add('rock',dx,4.75,v,.224,.36,.226,accent,0,true);
          box(dx,.58,v,.18,1.16,.19,trim);
          continue;
        }
        post(dx,v,.228,5.93,ink);
        for(const y of [.34,1.07,5.47])add('column',dx,y,v,.28,.181,.28,brass);
        box(dx,3.18,v-q*.213,.08,3.77,.035,accent,0,true);
        const nearSchool=i===(a<24?4:0);
        if(!nearSchool)beam(add,[dx,5.13,v],[dx,6.31,arcadeZ+q*.96],.161,trim);
        if(q<0){
          box(dx,6.09,arcadeZ,.24,.21,4.81,trim);
          box(dx,5.95,arcadeZ,.16,.069,2.77,accent,0,true);
        }
      }
    }
    box(u,7.53,arcadeZ,w,.26,.23,brass);
  }

  gallery(13.7,23.8);
  gallery(42.2,50);
  // The school is open across its full 17.4 by 18.1 metre movement area.
  box(x,-.75,30.55,18.42,1.33,19.28,trim);
  box(x,-.29,30.55,18.43,.46,19.28,ink);
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const main=i===0||j===0||j===-1;
    add('tile',x+2.01*i,-.064,30.55+2.09*j,1.994,.119,2.071,
      main?floor:(i+j)%2===0?0x3f5069:0x38485e);
  }
  for(const q of sides){
    const v=arcadeZ+q*1.62;
    for(const dir of sides){
      box(x+dir*6.43,.009,v,5.54,.014,.11,brass);
      box(x+dir*6.43,.012,v-q*.099,5.54,.016,.045,accent,0,true);
    }
    const u=x+q*9.14;
    for(const [from,to] of [[20.78,arcadeZ-2.37],[arcadeZ+2.37,40.31]]){
      const dz=(from+to)/2,len=to-from;
      box(u,.32,dz,.37,.79,len,trim);
      box(u,.71,dz,.45,.12,len,brass);
      box(u,1.03,dz,.171,.098,len,accent,0,true);
      for(let i=0;i<=3;i++)box(u,.54,from+len*i/3,.27,1.21,.26,ink);
      const h=from<arcadeZ?7.88:7.08;
      for(const end of [from,to]){
        post(u,end,.322,h,ink);
        for(const y of [.39,1.37,h-.18])add('coin',u,y,end,.374,.207,.374,brass);
        add('cone',u,h+.49,end,.55,1.19,.55,roof,Math.PI*.25);
        add('rock',u,h+1.23,end,.193,.44,.199,accent,0,true);
      }
      if(!eco)for(let k=-1;k<=1;k++){
        const px=u+q*.586,pz=dz+len*.23*k;
        box(px,.29,pz,.97,.86,1.44,ink);
        add('rock',px,.91,pz,.65,.59,.78,k?0x3e8271:0x7daf73,k);
        for(const j of sides)add('rock',px,1.33,pz+.31*j,.22,.21,.23,west?0xff9865:0xb8c9fc,j);
      }
    }
    const dir=q===s?'OBSERVATOIRE':'CLUB';
    const target=q===s&&west?'CADRAN':dir;
    plaque(u,5.63,arcadeZ,4.54,.89,target,accent,-q*Math.PI/2);
    label(u+q*.161,5.63,arcadeZ,4.58,.89,school.title.toUpperCase(),accent,q*Math.PI/2);
    for(const sign of sides)box(x+q*5.56,.024,arcadeZ+sign*.17,.46,.017,.068,accent,-sign*q*.54,true);
  }

  // Three technique bays, with different backs on the land and water sides.
  const title=school.title.toUpperCase(),skills=school.skills.split(' · ');
  const front=courtFront,rear=40.39;
  box(x,2.52,front,18.42,5.82,.64,trim);
  box(x,5.52,front,18.74,.44,.89,ink);
  for(const height of [.33,3.98,5.74]){
    box(x,height,front,18.76,.17,.97,brass);
    box(x,height+.107,front+.483,18.6,.083,.061,accent,0,true);
  }
  for(const dir of sides){
    const u=x+dir*6.86;
    box(u,7.37,front,3.87,3.92,.74,ink);
    box(u,9.37,front,4.21,.273,.86,brass);
    box(u,9.55,front,4.34,.138,.96,roof);
    for(let i=-1;i<=1;i++){
      box(u+i*1.04,7.74,front, .72,2.38,.83,trim);
      box(u+i*1.04,7.74,front, .29,2.03,1.016,accent,0,true);
    }
    for(const side of sides){
      const px=u+side*1.74;
      post(px,front,.27,9.27,brass);
      add('cone',px,10.38,front,.82,1.79,.82,roof,Math.PI*.25);
      add('rock',px,11.31,front,.153,.36,.15,accent,0,true);
    }
    if(west){
      for(let j=0;j<7;j++){
        const a=j*Math.PI/14,b=(j+1)*Math.PI/14;
        const arch=t=>[x+dir*4.87*Math.cos(t),7.51+4.41*Math.sin(t),front];
        beam(add,arch(a),arch(b),.47,brass);
        const [u,h]=arch(a);
        add('rock',u,h,front+.29,.133,.213,.147,accent,0,true);
      }
      for(let j=0;j<3;j++){
        const u=x+dir*(3.52+j*.58),h=1.44-j*.38;
        box(u,7.61+h*.5,front,.46,h,.44,trim);
        box(u,7.61+h,front,.51,.17,.51,brass);
      }
    }else{
      for(let j=0;j<4;j++){
        const u=x+dir*(2.43+j*.72),h=2.14+j*.52;
        add('rock',u,8.52,front,.41,h,.37,j%2?roof:trim);
        add('rock',u,8.52+h*.93,front,.149,.369,.136,accent,0,true);
      }
      beam(add,[x+dir*3.86,8.84,front],[x,12.12,front],.19,brass);
      beam(add,[x+dir*3.96,8.61,front],[x,11.93,front],.071,accent,true);
    }
    // Opposite the school, covered seating and lamps frame the sea.
    const bx=x+dir*5.31;
    for(let j=0;j<3;j++){
      const v=rear+.93+j*1.04,y=.41+j*.55;
      box(bx,y*.5-.62,v,6.42,y+1.24,1.073,night);
      box(bx,y-.11,v-.5,6.33,.16,.099,brass);
      for(let i=-3;i<=3;i++){
        const hue=(i+j)%3===0?ivory:roof;
        box(bx+i*.817,y+.075,v,.746,.164,.63,hue);
        if(!eco)box(bx+i*.817,y+.397,v+.27,.71,.64,.12,hue,0,false,.135);
      }
    }
    for(const side of sides){
      const u=bx+side*3.22;
      post(u,rear+3.46,.214,5.27,ink);
      beam(add,[u,2.98,rear+3.46],[u,5.88,rear+.39],.16,brass);
    }
    for(let j=-4;j<=4;j++){
      box(bx+j*.773,5.53,rear+1.92,.786,.18,4.03,j%2?roof:ivory,0,false,.25);
    }
    box(bx,6.12,rear+.01,6.91,.24,.31,trim);
    box(bx,5.95,rear-.07,6.87,.089,.256,accent,0,true);
    for(let i=-2;i<=2;i++)add('star',bx+i*.83,4.5,rear+3.37,.25,.25,.26,accent,Math.PI,true);
  }
  for(const dir of sides){
    const a=dir>0?0:Math.PI;
    plaque(x,6.93,front+dir*.52,9.91,1.35,title,accent,a);
    add('star',x,9.54,front+dir*.67,1.16,1.16,.52,accent,a,true);
    add('star',x,9.54,front+dir*.76,.87,.87,.46,trim,a);
    add('star',x,9.54,front+dir*.84,.51,.51,.39,ivory,a,true);
    for(const q of sides){
      const u=x+q*7.52;
      box(u,2.83,front+dir*.36,1.89,4.44,.113,ink);
      for(let j=0;j<3;j++){
        const h=1.48+1.14*j;
        add('star',u,h,front+dir*.49,.427,.427,.34,colors[j],a,true);
      }
    }
  }
  for(let i=-1;i<=1;i++){
    const u=x+i*signSpacing,color=colors[i+1];
    box(u,2.04,front,3.99,3.84,.93,ink);
    box(u,2.21,front+.49,3.59,2.97,.071,night);
    for(const q of sides){
      box(u+1.97*q,2.27,front,.15,4.07,1.16,brass);
      box(u+1.68*q,2.18,front+.578,.066,2.62,.057,color,0,true);
    }
    plaque(u,4.71,front+.38,3.79,.87,skills[i+1],color);
    plaque(u,3.53,front-.54,3.79,1.02,skills[i+1],color,Math.PI);
    for(let k=-2;k<=2;k++)box(u+.58*k,1.71,front-.487,.34,1.28-.184*Math.abs(k),.073,color,0,true);
    const n=west?6:8;
    for(let j=0;j<n;j++){
      const a=j*tau/n;
      const point=b=>[u+1.01*Math.sin(b),2.29+.963*Math.cos(b),front+.61];
      beam(add,point(a),point(a+tau/n),.045,color,true);
      add('rock',...point(a),.111,.117,.113,color,0,true);
    }
    add('star',u,2.19,front+.701,.573,.573,.47,color,0,true);
  }
  box(x,.34,rear,18.39,.89,.354,ink);
  box(x,.81,rear,18.43,.166,.389,brass);
  for(const q of sides){
    post(x+q*1.42,rear,.163,4.83,trim);
    add('rock',x+q*1.42,5.18,rear,.23,.49,.23,accent,0,true);
  }
  plaque(x,3.61,rear,3.29,.89,'DUEL',accent,Math.PI);
  label(x,3.61,rear+.159,3.29,.89,'DUEL',accent);
  seaWall({add,label,school,eco,trim,roof,accent,colors,rear});
  // A low illuminated playing surface, with two opposing rows of five slots.
  for(const [w,h,y,c,lit] of [[5.43,3.4,.011,brass,false],[5.29,3.27,.028,accent,true],[5.18,3.15,.048,ink,false]]){
    box(x,y,z,w,.021,h,c,0,lit);
  }
  for(const side of sides){
    for(let i=-2;i<=2;i++){
      const u=x+i*.81,v=z+side*.824;
      box(u,.064,v,.666,.017,.951,side>0?accent:brass,0,side>0);
      box(u,.077,v,.587,.018,.879,night);
    }
    for(let j=0;j<9;j++)box(x+side*2.31,.074,z+(j-4)*.26,.21,.019,.124,j%2?accent:brass,0,true);
  }
  for(let i=-1;i<=1;i++){
    const u=x+i*socketSpacing;
    add('coin',u,.074,z,.32,.034,.32,colors[i+1],0,true);
    add('coin',u,.091,z,.26,.025,.26,night);
  }
  if(stream)return stream.area(scene,'ecole-'+school.id,root=>projections(root,school,colors),
    {center:[x,1.44,z],radius:3.27,range:eco?53:83});
  projections(scene,school,colors);
}
