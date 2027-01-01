import * as T from 'three';
import { grain } from './StarValleyMaterial.js';
import { orchard } from './StarOrchard.js';
import { workshop,profile,stone,metal,lamp } from './StarRelief.js';

// Local X is offset from the lane connecting a field to the aqueduct.
// The Z coordinates stay in harbour space to keep the stone paths flush.
const sides=[-1,1],tau=Math.PI*2;
const brass=0xd09548,gold=0xffdb88,ivory=0xffefc6,ink=0x1e3045,slate=0x475675;
const red=0x9d3e35,brown=0x764331,moss=0x538246;
const wind=3,turf=4,rock=6,road=7,water=8,reed=9,seal=10,bark=11,bolt=12,ice=13,lichen=14,snow=15;
const sets={
  17:{soil:0x98b74f,shade:0x507941,sand:0xd9ae79,accent:0xffda73,dust:0xffe78b},
  54:{soil:0x4c8b58,shade:0x225447,sand:0xa8ae89,accent:0x96edb9,dust:0xb8ffad},
  94:{soil:0x9daec2,shade:0x515e7b,sand:0xbac7d3,accent:0xaecfff,dust:0xf5fdff}
};

function randoms(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function surface(eco,x,palette){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{time:{value:0},night:{value:0},ready:{value:0},field:{value:x},wet:{value:0},
      accent:{value:new T.Color(palette.accent).convertLinearToSRGB()}},
    vertexShader:`
    uniform float time,night,ready;
    uniform vec3 accent;
    attribute vec4 finish;
    varying vec3 viewer;
    varying vec3 pigment;
    varying vec3 local;
    varying float layer,sky;
    void main(){
      vec3 p=position;
      vec3 n=normal;
      layer=mod(finish.w,16.);
      if(finish.w>=16.){
        bool left=finish.w<32.;
        vec2 hub=left?vec2(-8.98,7.88):vec2(9.18,6.45);
        float a=time*(left?.46:.58);
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.xy=hub+spin*(p.xy-hub);
        n.xy=spin*n.xy;
      }else if(layer==3.||layer==9.){
        float wave=sin(p.x*.62+time*1.6+p.z*.51)+.39*sin(2.31*time+p.x*.72);
        float sway=layer==9.?max(0.,p.y):.062*max(0.,p.y-2.);
        p.x+=sway*wave*.24;
        p.z+=sway*wave*.09;
      }
      local=position;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      viewer=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
      vec3 eye=normalize(viewer);
      vec3 N=normalize(n);
      if(dot(N,eye)<0.) N=-N;
      float sun=max(dot(N,vec3(.48,.49,-.84)),0.);
      float rim=1.-clamp(dot(N,eye),0.,1.);
      sky=dot(reflect(-eye,N),vec3(.39,.73,.45));
      pigment=finish.rgb/255.;
      if(layer==1.||layer==2.||layer==13.){
        float highlight=pow(max(0.,1.-abs(sky-.62)),7.);
        pigment*=.58+.29*sun+.34*abs(cos(sky*7.));
        pigment+=.28*highlight+vec3(.28,.34,.51)*rim*rim;
      }else if(layer==10.){
        float beam=.976+.103*sin(time*1.742+length(p.xz));
        pigment=mix(pigment*.59,accent*beam+.122,ready);
      }else if(layer==12.){
        float spark=pow(max(0.,sin(1.43*time-p.x*.31)),4.);
        pigment*=.78+spark*.53+.21*ready;
      }else if(layer!=5.&&layer!=7.&&layer!=8.&&layer!=4.){
        pigment*=.912+.188*N.y+.338*sun;
        pigment+=vec3(.079,.063,.071)*rim*rim;
        pigment*=.69+.31*smoothstep(-1.6,1.77,p.y);
      }
      if(layer!=5.&&layer!=8.&&layer!=10.&&layer!=12.){
        pigment*=mix(vec3(1.),vec3(.479,.543,.759),night);
      }
      float dist=smoothstep(42.,122.,-mv.z);
      pigment=mix(pigment,mix(vec3(.74,.717,.79),vec3(.184,.193,.342),night),dist*.7);
    }`,
    fragmentShader:`
    uniform float time,night,field,ready;
    uniform vec3 accent;
    varying vec3 pigment;
    varying vec3 local;
    varying float layer,sky;
    ${grain}
    void main(){
      vec3 c=pigment;
      float x=local.x,y=local.y,z=local.z;
      if(layer>3.5&&layer<4.5){
        vec2 uv=vec2(x,z);
        float wave=sin(x*.65+z*.77+.83*time)+cos(x*1.79+.41*z+time);
        float clouds=grain(uv*.467),grainy=grain(uv*1.59);
        float flecks=hash(floor(uv*vec2(8.,11.)));
        float soil=clouds*.79+grainy*.21;
        c*=.621+.59*soil+.05*flecks;
        if(field>90.){
          float drift=smoothstep(.45,.72,soil+flecks*.052);
          c+=vec3(.232,.211,.176)*drift*(1.-.53*night);
          float fissure=abs(sin(x+.24*z+soil*3.81));
          c*=.654+.346*smoothstep(.01,.08,fissure+grainy*.216-.076);
        }else{
          float warmth=smoothstep(.38,.84,soil+.073*wave);
          vec3 tips=field<30.?vec3(.308,.168,-.091):vec3(.146,.239,.038);
          c+=tips*(warmth+.13*flecks)*(1.-.59*night);
          vec2 stems=uv*vec2(17.,8.);
          stems.x+=.34*sin(stems.y*.57+time)+wave*.49;
          float tipsLight=hash(floor(stems));
          c+=.079*crease(fract(stems.x)-.5,.18)*tipsLight*(1.-.56*night);
          ${eco?'':`c+=.067*grain(uv*8.+.16*wave);`}
        }
        float edge=max(abs(x)-9.8,abs(z+61.5)-11.8);
        float clearance=abs(z+60.)-3.;
        if(z< -60.||field==54.)clearance=min(clearance,abs(x)-(z< -60.?2.36:3.));
        c*=.79+.21*smoothstep(.0,.54,clearance);
        c*=1.-.34*smoothstep(-.8,3.,edge+clouds);
      }else if(layer>6.5&&layer<7.5){
        vec2 q=vec2(x,z)/vec2(1.74,1.);
        q.x+=mod(floor(q.y),2.)*.5;
        vec2 a=abs(fract(q)-.5);
        float d=min(.5-a.x,.5-a.y);
        float shade=.84+.199*hash(floor(q));
        float erosion=grain(vec2(x,z)*3.5);
        c*=shade*(.511+.493*smoothstep(.002,.026,d-.011*erosion));
        c*=.841+.207*erosion;
        c+=.115*crease(d-.031-.013*erosion,.024)+.049*pow(abs(sky),6.);
        ${eco?'':`
          vec2 stone=vec2(x,z);
          c*=.912+.173*grain(stone*15.3);
          c-=.052*crease(sin(x*1.14+z*2.15+grain(stone*1.93)*1.22),.05);
        `}
      }else if(layer>7.5&&layer<8.5){
        float v=y+time*4.23;
        float foam=grain(vec2(x*12.+sin(y*2.7)*.127,v*.72));
        float torrent=grain(vec2(x*5.81+foam*.212,v*.264));
        c*=.68+.333*torrent+.191*foam+.079*sin(3.13*v+foam*5.);
        c+=vec3(.57,.633,.719)*(pow(foam,4.)+.61*(1.-smoothstep(.42,1.55,y+foam)));
        c+=.17*pow(max(0.,sky),4.);
      }else if(layer>9.5&&layer<10.5){
        float band=sin(5.*x-4.*y+3.*z-time*2.);
        c+=.19*pow(max(0.,band),4.)*(.27+.73*ready);
      }else if(layer>10.5&&layer<11.5){
        vec2 axis=vec2((x+z*.934)*7.94,y*1.83);
        float knot=grain(axis*vec2(.55,.28));
        float crevice=grain(axis*vec2(2.84,.522)+knot*1.732);
        float slit=1.-smoothstep(.19,.288,crevice);
        c*=.613+.568*knot+.303*crevice-.248*slit;
        c=mix(c,c*vec3(.69,1.131,.68),smoothstep(.641,.753,knot)*(1.-smoothstep(.0,6.7,y)));
      }else if(layer>13.5&&layer<14.5){
        vec2 face=vec2(x+z*.731,y*1.423);
        float cracks=grain(face*1.41),moss=grain(face*4.453);
        float rocks=grain(face*.679);
        c*=.491+.283*cracks+.259*moss+.28*rocks;
        c+=vec3(.053,.102,.008)*smoothstep(.41,.69,moss)*(.97-.66*night);
        ${eco?'':'c*=.821+.261*grain(face*14.36);'}
      }else if((layer>5.5&&layer<6.5)||layer>14.5){
        // Faults split the scree. Snow gathers on the upper facets
        // and breaks up into thinner patches at the edge of the ridge.
        vec2 face=vec2(x+z*.78,y*1.25);
        float dust=grain(face*vec2(1.686,.897));
        float stratum=grain(face*vec2(.577,2.92)+dust*1.47);
        float chasm=sin(1.73*face.x-.46*y+1.11*dust+.295*stratum);
        float grate=sin(y*4.36+x*.96-z*.67+1.67*stratum);
        c*=.669+.356*dust+.254*stratum;
        c*=1.-.194*crease(chasm,.117)-.087*crease(grate,.17);
        if(layer>14.5){
          float frost=grain(face*vec2(.816,.45)+vec2(stratum,dust)*.792);
          float cap=smoothstep(.33,.64,frost+.13*dust);
          vec3 bank=mix(vec3(.82,.931,.996),vec3(.416,.485,.661),night);
          c=mix(c,bank*(.751+.294*stratum+.128*frost),cap*.821);
        }
        ${eco?'':`c*=.843+.281*grain(face*vec2(9.47,5.69));`}
      }else if(layer>12.5&&layer<13.5){
        c+=vec3(.089,.188,.31)*crease(sky-.43,.218);
        c+=vec3(.143,.136,.107)*crease(sin(9.2*x-5.3*y+z),.237);
      }else if(layer>2.5&&layer<3.5){
        float leaf=grain(vec2(1.81*x+z,y*2.7+z));
        c*=.72+.417*leaf;
        c.g+=.088*leaf;
        c.r+=.14*pow(leaf,3.);
      }else if(layer<.5){
        vec2 uv=vec2(x+z*.796,y);
        c*=.888+.177*grain(uv*2.);
        if(y>.16&&field<90.){
          vec2 block=uv*vec2(1.613,2.917);
          block.x+=.5*mod(floor(block.y),2.);
          float seam=crease(fract(block.y),.059)+crease(fract(block.x),.053);
          c*=.942+.093*hash(floor(block))-.117*seam;
        }
      }else if(layer<1.5){
        c+=vec3(.194,.126,.094)*crease(sky-.36,.102);
        ${eco?'':'c*=.962+.048*crease(sin(dot(local,vec3(79.,266.,48.))),.297);'}
      }
      // The dense cluster of trees, mills or buttresses casts a broken
      // shadow onto the turf at the foot of the north bank.
      if(y<.026&&y>=-.005&&layer<9.&&z< -64.){
        float dist=length(vec2(abs(x+1.55)-7.7,z+75.7));
        float spread=field>30.?7.8:5.48;
        float shade=smoothstep(.0,2.7,spread-dist+grain(local.xz*.78)*2.1);
        c*=1.-shade*vec3(.29,.25,.123)*(1.-night*.78);
        ${eco?'':`if(field<90.){
          float tx=x+3.46;
          vec2 offset=vec2(abs(tx)-10.8,z+74.1);
          float dapple=grain(local.xz*1.42+vec2(.065,0.)*sin(time));
          float edge=1.-smoothstep(2.2,5.7,length(offset)+dapple*2.7);
          c*=1.-edge*(1.-night)*.29*smoothstep(.15,.55,dapple);
        }`}
      }
      if(layer>6.5&&layer<7.5)c=wetStone(c,local.xz,vec2(5.906,-76.71),accent,time,night);
      else if(layer>3.5&&layer<4.5)c*=1.-wet*.148;
      gl_FragColor=vec4(c,1.);
    }`
  });
}

function approach(work,place,add,palette){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  const x=place.x;
  add('box',x,-.889,-61.5,25.2,1.746,29.2,palette.shade);
  floor.panel(0,-61.5,-.003,25.2,29.2,palette.soil,turf);
  floor.panel(0,-60,.006,25.2,6,palette.sand,road);
  floor.panel(0,-69.55,.006,4.6,13.1,palette.sand,road);
  if(x===54)floor.panel(0,-51.95,.006,6,10.1,palette.sand,road);
  // The headlands continue beneath each wheel, spillway and sheaf.
  // Their shallow tops remain outside the walkable lawn.
  for(const s of sides){
    add('box',x+s*7.962,-.842,-79.01,9.082,1.653,5.88,palette.shade);
    floor.panel(s*7.962,-79.01,-.012,9.082,5.88,palette.soil,turf);
    for(const [z,d] of [[-69.741,12.137],[-51.622,9.442]]){
      add('box',x+s*13.611,-.892,z,2.117,1.72,d,palette.shade);
      floor.panel(s*13.611,z,-.022,2.117,d,palette.soil,turf);
    }
    if(x===94&&s>0){
      floor.panel(12.12,-60,.013,.141,5.927,brass,metal);
      for(const d of sides)floor.strip(11.12,-60+d*.834,11.917,-60,.018,.137,brass);
    }
    const gap=s<0?2.36:x===54?3.06:0;
    for(const d of sides){
      const u=d*(12.6+gap)*.5,width=12.6-gap;
      floor.panel(u,-60+s*3.073,.007,width,.17,ink);
      floor.panel(u,-60+s*2.96,.012,width,.092,brass,metal);
      floor.panel(u,-60+s*2.741,.012,width,.033,ivory);
    }
    floor.panel(s*2.312,-69.55,.014,.134,13.1,brass,metal);
    if(x===54)floor.panel(s*3.022,-51.95,.014,.129,10.1,brass,metal);
    floor.strip(0,-60+s*.812,s*.812,-60,.018,.12,brass);
    floor.strip(0,-60+s*.812,-s*.812,-60,.018,.12,brass);
  }
  floor.cut(0,-60,.018,.831,.831,.018,palette.accent);
}

function medallion(work,place,palette){
  const floor=work.plane((x,z,y)=>[x,y,z]);
  const z=place.z;
  floor.ring(0,z,.023,3.911,3.911,ink,stone);
  floor.ring(0,z,.024,3.928,.115,brass,metal,.012);
  floor.ring(0,z,.027,3.771,.054,palette.accent,lamp);
  floor.ring(0,z,.032,3.201,.051,palette.accent,seal);
  floor.ring(0,z,.031,3.111,3.111,palette.shade,stone);
  floor.star(0,z,.035,2.937,.011,brass,metal);
  floor.star(0,z,.046,2.742,.028,palette.accent,seal);
  for(let i=0;i<5;i++){
    const a=tau*(i+.5)/5,dx=Math.sin(a),dz=Math.cos(a);
    floor.cut(dx*2.461,z+dz*2.461,.039,.384,.384,.027,gold,metal);
    floor.strip(dx*1.824,z+dz*1.824,dx*2.16,z+dz*2.16,.038,.057,palette.accent,seal);
    floor.strip(dx*2.751,z+dz*2.751,dx*3.031,z+dz*3.031,.038,.057,palette.accent,seal);
  }
  for(let i=0;i<20;i++){
    const a=tau*i/20,dx=Math.sin(a),dz=Math.cos(a);
    floor.cut(dx*3.464,z+dz*3.464,.038,.214,.214,.019,i%2?brass:palette.accent,i%2?metal:seal);
  }
}

// A long prism with angular bends serves as timber, roots or a lightning conductor.
function branch(w,p,q,r,end,color,material=bark,n=5){
  const direction=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize();
  const u=new T.Vector3().crossVectors(direction,Math.abs(direction.x)<.811?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).normalize();
  const v=new T.Vector3().crossVectors(direction,u);
  const point=(a,d,i)=>a.map((c,k)=>c+d*(u.getComponent(k)*Math.cos(i*tau/n)+v.getComponent(k)*Math.sin(i*tau/n)));
  for(let i=0;i<n;i++)w.face(point(p,r,i),point(p,r,i+1),point(q,end,i+1),point(q,end,i),color,material);
}

function crown(w,x,y,z,rx,ry,rz,color,material,n=7){
  const at=(i,t)=>{
    const a=(i+t*.36)*tau/n,l=t?.668:1;
    return [x+rx*l*Math.sin(a),y+ry*(t?.512:-.343)+Math.sin(a*3)*.071*ry,z+rz*l*Math.cos(a)];
  };
  for(let i=0;i<n;i++){
    const a=at(i,0),b=at(i+1,0),c=at(i,1),d=at(i+1,1);
    w.face([x,y-ry,z],a,b,null,color,material);
    w.face(a,b,d,c,color,material);
    w.face(c,d,[x+rx*.121,y+ry,z],null,color,material);
  }
}

// Angular striations, capped in grass or snow. Every end point has a
// bounded footprint, including the outline of the irregular snow line.
function crag(w,x,z,rx,rz,h,colors,seed,cap=lichen,garden=null){
  const alpine=cap===snow;
  const n=alpine?(w.eco?10:14):9;
  const edge=(i,k)=>{
    const a=tau*i/n;
    const noise=.5+.247*Math.sin(3*a+seed)+.172*Math.sin(a*5+seed*3)+.077*Math.sin(2*a-k*1.117);
    const r=[.99,.831,.649,.426][k]*(.759+.233*noise);
    const y=[-1.6,h*(.134+.221*noise),h*(.396+.259*noise),h*(.627+.197*noise)][k];
    return [x+rx*(Math.sin(a)*r+.041*k),y,z+rz*Math.cos(a)*r];
  };
  for(let i=0;i<n;i++){
    for(let k=0;k<3;k++){
      const p=edge(i,k),q=edge(i+1,k),r=edge(i+1,k+1),s=edge(i,k+1);
      const c=colors[k];
      const surface=k===2?cap:rock;
      w.face(p,q,r,null,c,surface);
      w.face(p,r,s,null,i%3===0?colors[Math.max(0,k-1)]:c,surface);
    }
    const left=edge(i,3),right=edge(i+1,3),top=[x+rx*(.139+.143*Math.cos(seed)),h,z-rz*.094];
    w.face(left,right,top,null,colors[3],cap);
    // Attach grasses to the actual facets, so they cannot float in the
    // troughs on either side of an irregular crest.
    if(garden){
      const blend=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
      const foot=blend(left,right,.43);
      for(const root of [blend(foot,top,.218),blend(foot,edge(i,2),.483)]){
        garden.border(root[0],root[1]-.057,root[2],.854,.46+Math.abs(Math.sin(i))*.257,
          i%4?4:5,0x8db23a);
      }
    }
  }
}

function gate(place,add,addLabel,work,palette){
  const n=place.x;
  for(const s of sides){
    const u=s*5.906;
    for(const d of sides){
      const x=u+d*1.954;
      add('column',n+x,1.533,-76.81,.206,4.87,.206,brown);
      add('column',n+x,3.892,-76.81,.258,.174,.258,brass);
      add('rock',n+x,4.194,-76.81,.198,.321,.198,palette.accent,0,true);
    }
    const hue=palette.accent;
    add('box',n+u,2.788,-76.708,4.153,1.712,.311,ink);
    for(const d of sides)add('box',n+u,2.788+d*.816,-76.617,4.358,.118,.417,brass);
    if(s<0||n!==54){
      addLabel?.(n+u,2.806,s>0?-77.05:-76.531,3.642,1.167,place.title.toUpperCase(),hue,s<0?0:Math.PI);
    }
    const w=work.plane((x,y,z)=>[x,y,-76.708+z*s]);
    w.ring(u,2.789,.219,.674,.086,brass,metal,.049,16);
    w.star(u,2.788,.267,.527,.145,hue,seal);
    for(const d of sides){
      w.cut(u+d*1.368,2.792,.249,.498,.631,.104,hue,seal);
      for(const y of [2.478,3.105])w.panel(u+d*1.171,y,.231,.707,.047,brass,metal);
    }
  }
}

function mill(work,x,y,z,h,eco){
  const w=work.plane(),k=h/7.88;
  const levels=[[-1.88,2.356],[.123,2.287,ink],[.361,2.34,brass,metal],[.493,2.193,ink],
    [3.048,1.988,0xffddb3],[3.094,2.103,brown],[3.288,2.113,brown],[3.412,1.974,brass,metal],
    [6.943,1.592,0xeac09b],[7.111,1.788,brown],[7.883,1.876,red],[8.014,2.164,brown],
    [8.244,2.201,brass,metal],[9.993,.464,red],[10.106,.446,brown],[10.559,0,gold,metal]];
  profile(w,levels.map(([dy,r,c,m])=>[y+dy*k,x,z,r*k,r*k,c,m]),eco?8:12);
  for(const s of sides){
    for(const j of [1,2]){
      const xx=x+s*.761*k, yy=y+(j===1?2.16:4.963)*k, zz=z+(j===1?2.083:1.885)*k;
      w.plaque(xx,yy,zz-.332,.81*k,1.304*k,.358,brown);
      w.panel(xx,yy,zz+.036,.563*k,1.079*k,gold,lamp);
      w.panel(xx,yy,zz+.04,.063*k,1.119*k,brown);
      w.panel(xx,yy,zz+.042,.63*k,.064*k,brown);
    }
    w.strip(x+s*1.546*k,y+4.661*k,x+s*1.277*k,y+6.924*k,z+1.267*k,.13*k,brown,stone);
  }
  // The sailcloth and the oak arms rotate together about the axle.
  const hub=y+h,r=3.936*k, zz=z+2.271*k, channel=x<0?16:32;
  for(let j=0;j<4;j++){
    const a=tau*(j+.5)/4,dx=Math.sin(a),dy=Math.cos(a);
    const blade=work.plane((u,v,d)=>[x+dy*u+dx*v,hub-dx*u+dy*v,zz+d]);
    blade.panel(0,r/2,0,.149*k,r,brown,channel);
    blade.panel(.499*k,r*.662,-.056,.914*k,r*.616,ivory,channel);
    blade.panel(.941*k,r*.662,-.016,.091*k,r*.697,brown,channel);
    blade.panel(.497*k,r*.891,-.031,.941*k,.293*k,red,channel);
    for(let i=0;i<5;i++)blade.panel(.498*k,r*(.364+i*.156),-.004,1.007*k,.061*k,brass,channel+metal);
  }
  w.ring(x,hub,zz+.041,.477*k,.477*k,brown,stone,.224,12);
  w.ring(x,hub,zz+.247,.341*k,.341*k,brass,metal,.145,10);
  w.star(x,hub,zz+.396,.189*k,.039,gold,lamp);
}

function meadow(work,eco,garden){
  const w=work.plane();
  mill(work,-8.98,0,-80.54,7.88,eco);
  mill(work,9.18,0,-81.83,6.45,eco);
  const greens=[0x674139,0x596237,0x6a913b,0xa7bd33];
  for(const s of sides){
    crag(w,s*9.41,-84.57,5.788,3.644,s<0?5.67:7.45,greens,s);
    crag(w,s*13.994,-71.824,1.376,4.673,2.63,greens,s*5,lichen,garden);
    crag(w,s*14.492,-51.732,1.842,4.513,2.153,greens,s*2,lichen,garden);
    crag(w,s*6.71,-44.713,6.837,2.029,2.568,greens,s*5,lichen,garden);
    // Coppiced orchard around the water's edge.
    for(const [x,z,height,r] of [[5.6,-80.889,4.36,1.63],[13.884,-67.219,3.761,1.044],
      [14.158,-53.374,4.571,1.377],[6.79,-44.311,4.118,1.703]]){
      const u=x*s;
      const knee=[u+s*.093,height*.658,z];
      branch(w,[u,-1.45,z],knee,.298,.153,brown);
      branch(w,knee,[u-s*.12,height,z],.184,.061,brown);
      for(const d of sides)branch(w,knee,[u+d*.474*r,height-.269,z+d*.49],.139,.046,brown);
      garden.crown(u,height+.02,z,r*1.051,r+.145,'lime');
    }
    for(const z of [-75.18,-70.417,-65.634,-54.343,-49.638]){
      const x=s*13.116;
      branch(w,[x,-1.53,z],[x,1.207,z],.184,.161,brown);
      for(const y of [.36,.949]){
        if(z===-65.634||z===-49.638)continue;
        branch(w,[x,y,z],[x,y,z+4.78],.075,.075,0x9b6241);
      }
    }
  }
}

// A patch of standing grain. The bend is pinned at the root and driven
// only by the scene time, so reduced motion freezes on the same frame.
function harvest(work,eco){
  const rand=randoms(13);
  for(const s of sides)for(let i=0;i<(eco?60:92);i++){
    const back=i%3===0;
    const x=(back?4.395+rand()*7.68:13.392+rand()*.992)*s;
    const z=back?-77.315-rand()*1.34:(i%2?-75.731:-56.13)+rand()*(i%2?11.676:8.978);
    const h=.392+rand()*.927;
    const w=work.plane((u,v,d)=>[x+u+.083*v,v,z+d]);
    w.strip(0,0,0,h,.0,.029,0x9a941e,reed);
    w.cut(0,h,0,.086,.316,.044,i%4?0xffce49:0xfff49e,reed);
  }
}

function forest(work,eco,place,addLabel,garden){
  const w=work.plane(),back=work.plane((x,y,z)=>[x,y,-z]);
  const gray=[0x2d4556,0x426359,0x497758,0x78a94a];
  for(const s of sides){
    crag(w,s*9.788,-84.19,6.141,4.274,s<0?10.803:12.45,gray,s*4);
    crag(w,s*14.768,-69.661,2.027,6.173,6.414,gray,s);
    crag(w,s*14.578,-51.54,1.78,4.46,4.321,gray,s*3);
    crag(w,s*8.985,-44.806,4.549,1.981,3.322,gray,s);
    // Short crumbling water channels cling to either side of the northern
    // path. The stone linings and turbine streams are separate surfaces.
    const u=s*6.253;
    w.plaque(u,2.969,-79.131,4.379,7.938,.416,slate);
    // The intake faces the aqueduct. Keep the signs visible to travellers
    // arriving from the north, above the pipes concealed by the spillway.
    back.panel(u,2.969,79.136,4.307,7.92,0x2d4d52);
    back.frame(u,2.969,79.143,4.209,7.834,.114,brass);
    back.panel(u,4.688,79.156,4.281,.174,brass,metal);
    back.panel(u,1.908,79.156,4.281,.174,brass,metal);
    for(let i=-1;i<=1;i++){
      const x=u+i*1.216;
      back.panel(x,.883,79.153,.903,1.686,ink);
      back.panel(x,.878,79.164,.591,1.584,0x4ea998,water);
      back.panel(x,.891,79.181,.119,1.582,brass,metal);
      back.cut(x,5.664,79.166,.401,.916,.191,0xb5eaa9,seal);
    }
    if(s>0)addLabel?.(place.x+u,3.301,-79.188,3.812,1.348,place.title.toUpperCase(),place.hue,Math.PI);
    else {
      back.ring(u,3.249,79.179,1.006,.113,brass,metal,.062,16);
      back.star(u,3.249,79.184,.788,.138,gold,seal);
    }
    for(let j=0;j<5;j++){
      w.plaque(u,.231+j*1.28,-78.724,4.527,1.239,.148,j%2?0x618378:0x406367);
    }
    for(const d of sides)w.plaque(u+d*1.58,3.001,-78.589,.481,7.022,.324,0x2b4d51);
    w.plaque(u,6.311,-78.793,4.637,.416,.639,brass,metal);
    w.plaque(u,6.106,-78.482,2.148,.579,.272,ink);
    for(let j=0;j<8;j++){
      const tall=6.063+(j%3)*.033;
      const at=(k,y,z)=>[u+(j+k-4)*.231,y,z];
      w.face(at(0,tall,-78.136),at(1,tall,-78.136),at(1,4.912,-77.61),at(0,4.912,-77.61),0x6bded7,water);
      w.face(at(0,4.912,-77.61),at(1,4.912,-77.61),at(1,-1.314,-77.51),at(0,-1.314,-77.51),
        j%3?0x38b8cf:0x85e2ef,water);
      if(!eco)w.strip(u+(j-3.52)*.231,5.078,u+(j-3.84)*.231,-.64,-77.454,.073,0xc0f4e3,water);
    }
    const trees=[[11.061,-81.551,10.414,1.72,3.292],[5.41,-84.074,8.231,.811,1.813],
      [14.457,-72.937,9.536,1.418,1.526],[14.194,-65.701,7.366,.747,1.321],
      [14.257,-54.184,7.849,.952,1.316],[14.161,-49.062,6.237,.778,1.425],
      [7.033,-44.011,6.817,1.381,2.038]];
    for(const [x,z,h,r,canopy] of trees){
      const u=s*x;
      const knee=[u-s*.09*r,h*.548,z];
      const levels=[[-1.58,u,z,1.011],[h*.077,u,z,.762],[h*.237,u+s*.133*r,z-.163,.617],
        [knee[1],knee[0],z,.451],[h*.684,u+s*.057*r,z+.174,.356],[h,u+.14*r,z,.071]];
      profile(w,levels.map(([y,px,pz,d])=>[y,px,pz,r*d,r*d*.867,0x664236,bark]),eco?6:8);
      for(const d of sides){
        const elbow=[u+d*canopy*.421,h*(.665-.034*d),z+d*.371];
        branch(w,knee,elbow,r*.317,r*.171,brown);
        branch(w,elbow,[u+d*canopy*.515,h*.863,z+d*.717],r*.214,r*.058,brown);
        if(!eco)branch(w,elbow,[u+d*canopy*.328,h*.831,z-d*.532],r*.147,r*.037,brown);
        garden.border(elbow[0],elbow[1]-.219,elbow[2],.823*r,.792*r,7,0x4e8d39);
      }
      garden.crown(u,h*.96,z,canopy*1.157,h*.247,'oak');
    }
    const roots=[[s*10.943,5.37,-81.41],[s*9.014,5.221,-78.783],[s*9.46,3.902,-77.5],
      [s*8.649,2.321,-76.843],[s*6.493,-1.311,-76.834]];
    for(let j=1;j<roots.length;j++){
      branch(w,roots[j-1],roots[j],.681-.093*j,.589-.093*j,brown,bark,7);
      for(let k=0;k<4;k++){
        const a=roots[j-1],b=roots[j],t=(k+.5)/4;
        const dx=.153*Math.cos(k);
        garden.border(a[0]+(b[0]-a[0])*t+dx,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+.287,
          .784,.617,7,0x549236);
      }
      if(j===2)branch(w,roots[j], [s*11.217,-1.124,-76.999],.403,.085,0x714330);
    }
  }
}

function pine(w,x,z,h){
  branch(w,[x,-1.496,z],[x,h*.761,z],.18,.096,brown);
  for(let j=0;j<3;j++){
    const y=h*(.239+j*.227);
    const r=(.192-j*.042)*h;
    profile(w,[[y,x,z,0,0],[y+.062,x,z,r,r,0x234556],
      [y+h*.175,x,z,r*.52,r*.52,0x245d65],[y+h*.388,x,z,0,0,0xdbeeff]],6);
  }
}

function mountain(work,eco,garden){
  const w=work.plane();
  const gray=[0x2e4666,0x607590,0xa3bdd4,0xe6f4ff];
  for(const s of sides){
    crag(w,s*10.039,-82.512,6.677,5.991,s<0?17.42:14.79,gray,s*2,snow);
    crag(w,s*14.792,-70.337,2.138,6.327,s<0?7.761:10.128,gray,s*3,snow);
    crag(w,s*14.774,-51.374,1.923,4.314,s<0?8.407:6.113,gray,s,snow);
    crag(w,s*6.619,-44.602,6.401,2.123,s<0?8.09:6.887,gray,s*5,snow);
    crag(w,s*4.662,-44.696,3.122,1.848,s<0?4.83:5.143,gray,s*2,snow);
    for(const [u,z,h] of [[8.718,-78.267,3.681],[12.042,-78.63,6.58],
      [14.319,-65.333,4.64],[14.21,-74.005,5.583],[13.843,-54.649,4.176],
      [14.014,-49.241,4.811],[3.13,-44.571,3.171],[10.68,-44.849,4.571]]){
      pine(w,s*u,z,h);
      for(let j=0;j<3;j++){
        const d=h*(.204-j*.043);
        garden.crown(s*u,h*(.381+.214*j),z,d,h*.148,'pine');
      }
    }
  }
  // Three alternating conductors mark the three monster types on the scan.
  const towers=[[-6.292,-79.14,10.808],[6.844,-79.41,8.926],[11.731,-77.881,7.006]];
  const ends=[];
  for(const [x,z,h] of towers){
    const rings=[[-1.449,1.045],[1.853,1.016,slate],[2.074,1.03,brass],[2.19,.932,ink],
      [h-.843,.462,0x3e6687],[h-.811,.667,brass],[h-.477,.674,ink],
      [h-.369,.652,ivory],[h-.251,.477,brass],[h,.477,ink],[h,0,slate]];
    profile(w,rings.map(([y,r,c])=>[y,x,z,r,r,c,c===brass?metal:stone]),eco?7:10);
    for(const d of sides){
      w.strip(x+d*.634,2.334,x+d*.246,h-.839,z+.721,.074,0x67dafe,lamp);
      w.cut(x+d*.543,h-.641,z+.377,.194,.218,.088,gold,lamp);
    }
    const tip=[x,h+1.249,z];
    ends.push(tip);
    const gem=[[h-.046,0],[h+.539,.531,0x428cdf],[h+1.321,.363,0x96edff],[h+1.841,0,0xfffaff]];
    profile(w,gem.map(([y,r,c])=>[y,x,z,r,r,c,ice]),6);
  }
  for(const [x,y,z] of ends){
    for(const d of sides){
      const a=[x,y+.334,z],b=[x+.676*d,y+.962,z-.07],c=[x+.172*d,y+1.043,z-.064];
      const e=[x+.747*d,y+2.465,z-.216];
      branch(w,a,b,.059,.053,0xacdcff,bolt,3);
      branch(w,b,c,.057,.046,0xb1deff,bolt,3);
      branch(w,c,e,.042,.016,0xb9edff,bolt,3);
    }
  }
}

// Smaller outcrops and spruces split up the front edge of the snow.
// They only enter the triangle range when the camera is inside a basin.
function foothills(work,eco,garden){
  const face=work.plane();
  const gray=[0x243b53,0x405e7a,0x769dbf,0xc0d5ed];
  for(const s of sides){
    crag(face,s*5.879,-81.435,2.486,4.537,s<0?7.647:8.319,gray,4.91+s,snow);
    crag(face,s*13.324,-80.157,3.163,3.27,s<0?9.419:11.916,gray,8.52-s,snow);
    if(!eco)crag(face,s*7.408,-84.627,3.281,3.341,s<0?12.14:9.33,gray,7.044+s,snow);
    for(const [x,z,h] of [[4.761,-77.76,3.685],[9.727,-77.668,5.41],[13.124,-77.328,4.153]]){
      for(let j=0;j<4;j++)garden.crown(s*x,h*(.217+.168*j),z,h*(.221-.04*j),h*.166,'pine');
      branch(face,[s*x,-.237,z],[s*x,h*.793,z],.167,.046,brown,bark,4);
    }
  }
}

// Low relief on the playable side stays below ten centimetres.
// Clusters, rather than a grid of identical plants, leave worn openings
// in the turf. The same seed gives both quality levels the same patches.
function groundCover(work,place,eco,garden){
  const forest=place.x===54,snow=place.x===94;
  const w=work.plane(),floor=work.plane((x,z,y)=>[x,y,z]);
  const shades=snow?[0x88afcb,0xe3f6ff,0xaac9e0]
    :forest?[0x326946,0x93bd4d,0x62ad6c]:[0x808a22,0xffd35e,0xadc440];
  for(const s of sides){
    const rand=randoms(2*place.x+s),fringe=randoms(621+place.x+s);
    if(!snow)for(let i=0;i<(eco?35:74);i++){
      const north=i%3!==1;
      const z=(north?-75.52:-56.13)+fringe()*(north?11.819:8.36);
      const u=s*(4.39+7.13*fringe());
      garden.border(u,.002,z,.286+fringe()*.21,.086,i%5?4:5,forest?0x76a85b:0xc2c83f);
    }
    for(let i=0;i<(snow?(eco?24:48):(eco?16:27));i++){
      const north=i%3!==1;
      const u=s*(4.39+7.13*rand()),v=(north?-75.52:-56.13)+rand()*(north?11.819:8.36);
      for(let j=0;j<3;j++){
        const x=u+rand()-.5,z=v+rand()-.5,r=.107+.178*rand();
        const h=.053+.037*rand();
        if(snow){
          const a=[x-r,0,z-r*.18],b=[x+.62*r,0,z+.87*r],c=[x+r,.012,z-r*.849],p=[x,h,z];
          w.face(a,b,p,null,shades[0]);
          w.face(b,c,p,null,shades[1]);
          w.face(c,a,p,null,shades[2]);
          continue;
        }
        for(let l=0;l<3;l++){
          const a=l*tau/3+i+j,dx=r*Math.sin(a),dz=r*Math.cos(a);
          w.face([x+dz*.23,0,z-dx*.23],[x-dz*.23,0,z+dx*.23],[x+dx,h,z+dz],null,shades[l],reed);
        }
        if((i+j)%3===0)floor.cut(x,z,.076,.191,.167,.019,forest?0xa5eed9:i%2?0xef7446:ivory,reed);
      }
    }
  }
}

function shoreline(work,place,eco,garden){
  const w=work.plane();
  for(const s of sides){
    const seed=randoms(161+s+place.x);
    if(place.x!==94){
      const wood=place.x===54;
      const random=randoms(548+s+place.x);
      for(let i=0;i<(eco?52:88);i++){
        const j=i%4;
        const x=s*(j<2?5+random()*7.32:12.841+random()*.691);
        const z=[-76.69-random()*.26,-46.145-random()*.29,-75.5+random()*10.91,-55.97+random()*8.37][j];
        const h=.375+.597*random();
        garden.border(x,.008,z,.94*h,h,wood?(i%3?7:5):(i%3?6:5),wood?0x629635:0x9d9927);
      }
    }
    for(let i=0;i<(eco?7:13);i++){
      const north=i%2===0;
      const x=s*(4.67+7.22*seed()),z=north?-77.13-seed()*.43:-46.11+seed()*.46;
      const h=.524+.782*seed(),r=.52+.523*seed();
      if(place.x===94){
        const lean=.18*s*(seed()-.5),u=h*1.38;
        profile(w,[[-.919,x,z,r*.6,r*.47],[.16,x,z,r*.641,r*.52,0x355f87],
          [u*.62,x+lean,z,r*.51,r*.42,0x7dc7ea,ice],[u,x+lean*3,z,0,0,0xd5faff,ice]],4);
      }else if(place.x===54){
        // The small ferns frame the spillways without covering the writing.
        const v=north?z+.33:z;
        for(let j=0;j<6;j++){
          const a=j*tau/6,dx=r*.616*Math.sin(a),dz=r*.616*Math.cos(a);
          const leaf=[x+dx,h*(.42+.34*seed()),v+dz];
          w.face([x,-.19,v],[x+dx*.32-dz*.284,.26,v+dz*.32+dx*.284],
            leaf,[x+dx*.3+dz*.27,.26,v+dz*.3-dx*.27],j%3===0?0x9ccc4c:moss,reed);
        }
        crown(w,x,-.217,z,r*.57,.473,r*.6,0x346d5b,rock,4);
      }else{
        crown(w,x,-.086,z,r,h*.61,r*.611,i%2?moss:0x91ac30,wind,5);
      }
    }
    if(place.x===54){
      for(const z of [-71.751,-66.15,-53.99,-49.562]){
        const x=s*13.631;
        crown(w,x,1.098,z,.583,1.012,.692,0x224e39,wind,5);
        garden.crown(x,1.326,z,1.151,1.429,'oak');
      }
      const u=s*6.253;
      for(const dx of [-1.57,1.57]){
        for(const y of [5.768,4.927,3.98])w.cut(u+dx,y,-78.173,.314,.44,.16,0x90d6b1,seal);
        for(const y of [5.356,3.552])w.panel(u+dx,y,-78.221,.426,.072,brass,metal);
      }
    }
  }
}

function motes(eco,place,palette){
  const n=eco?52:126,attr=new Float32Array(3*n),rand=randoms(place.x);
  for(let i=0;i<n;i++)attr.set([rand()*2-1,rand(),rand()*2-1],3*i);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(attr,3));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,4.2,-61.5),23);
  const mat=new T.ShaderMaterial({
    depthWrite:false,toneMapped:false,transparent:true,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},ready:{value:0},field:{value:place.x},color:{value:new T.Color(palette.dust).convertLinearToSRGB()}},
    vertexShader:`
    uniform float time,field,ready;
    varying float scale;
    void main(){
      vec3 p=position;
      float seed=p.y*113.1;
      float snow=step(90.,field);
      p.x=p.x*11.+sin(time*.61+seed)*1.31;
      p.z=p.z*12.-61.5+cos(time*.45+seed);
      p.y=mix(.16+position.y*4.+.55*sin(time*1.41+seed),fract(position.y-.146*time)*12.,snow);
      float drift=.5+.5*cos(time*1.391+seed);
      scale=(.3+.64*drift)*smoothstep(0.,.39,p.y)*(.74+.26*ready);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(72./max(.1,-mv.z),2.,12.);
    }`,
    fragmentShader:`
    uniform vec3 color;
    varying float scale;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(color,(1.-smoothstep(.2,1.,r))*scale);
    }`
  });
  const points=new T.Points(geo,mat);
  points.name='Drift · '+place.title;
  return points;
}

export function valleyEast({scene,add,addLabel,eco,places}){
  const sectors=places.map(place=>{
    const x=place.x,palette={...sets[x],accent:place.hue??sets[x].accent},work=workshop(eco);
    const group=new T.Group();
    group.position.x=x;
    group.name='Eastern field · '+place.title;
    scene.add(group);
    approach(work,place,add,palette);
    gate(place,add,addLabel,work,palette);
    const garden=orchard(scene,eco,x);
    if(x===17)meadow(work,eco,garden);
    else if(x===54)forest(work,eco,place,addLabel,garden);
    else mountain(work,eco,garden);
    const far=work.length();
    medallion(work,place,palette);
    groundCover(work,place,eco,garden);
    shoreline(work,place,eco,garden);
    if(x===17)harvest(work,eco);
    if(x===94)foothills(work,eco,garden);
    const land=new T.Mesh(work.geometry(),surface(eco,x,palette));
    land.name='Basin · '+place.title;
    const dust=motes(eco,place,palette);
    group.add(land,dust);
    return {place,group,land,far,dust,foliage:garden.finish(group,place.title)};
  });
  return (t,eye,night,passed,overlook=false,wet=0)=>{
    for(const {place,group,land,far,dust,foliage} of sectors){
      const dx=eye.x-place.x,dz=eye.z+61.5,distance=dx*dx+dz*dz;
      group.visible=distance<142*142&&!(overlook&&place.x===17);
      if(!group.visible)continue;
      foliage(t,night,distance);
      const u=land.material.uniforms;
      u.time.value=t;
      u.night.value=night;
      u.wet.value=wet;
      u.ready.value=passed.has(place.id)?1:0;
      const near=distance<43*43;
      land.geometry.setDrawRange(0,near?land.geometry.index.count:far);
      dust.visible=near;
      if(!near)continue;
      dust.material.uniforms.time.value=t;
      dust.material.uniforms.ready.value=u.ready.value;
    }
  };
}
