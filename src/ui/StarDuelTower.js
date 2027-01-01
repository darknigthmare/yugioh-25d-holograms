import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { onExhibitClose } from './CampaignResources.js';
import { cityLetters } from './StarMedia.js';
import { liftHeight } from '../content/StarAscent.js';
import { baseDetail } from './StarBreakwater.js';

const {smoothstep}=T.MathUtils;
const tau=Math.PI*2;
const steel=0x5a6c88,ink=0x0b1c34,light=0xe6e1d7,bronze=0xca9749,amber=0xffd26e,red=0xc52c36,sky=0x76ecff;
const sides=[-1,1];
export const towerBase=Object.freeze({x:51,z:-258,height:84});
const level=towerBase.height;

const octants=[0,1,2,3].map(i=>tau*(i+.5)/4);
const radial=(a,u,y,r)=>[Math.cos(a)*u+Math.sin(a)*r,y,Math.cos(a)*r-Math.sin(a)*u];
function hardware(pool){
  const w=pool.plane();
  function block(x,y,z,width,height,depth,color,finish=metal,angle=0){
    function p(i,j,k){
      const [u,h,v]=radial(angle,i*width*.5,y+j*height*.5,k*depth*.5);
      return [u+x,h,v+z];
    }
    for(const s of sides){
      w.face(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),color,finish);
      w.face(p(s,-1,-1),p(s,-1,1),p(s,1,1),p(s,1,-1),color,finish);
      w.face(p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1),color,finish);
    }
  }
  function girder(a,b,r,color,finish=metal){
    const start=new T.Vector3().fromArray(a);
    const dir=new T.Vector3().fromArray(b).sub(start).normalize();
    const u=new T.Vector3(0,Math.abs(dir.y)>.97?0:1,Math.abs(dir.y)>.97?1:0).cross(dir).normalize();
    const v=new T.Vector3().crossVectors(u,dir);
    const pt=(o,j)=>o.map((m,k)=>m+r*(u.getComponent(k)*Math.cos(j*tau/4)+v.getComponent(k)*Math.sin(j*tau/4)));
    for(let i=0;i<4;i++)w.face(pt(a,i),pt(a,i+1),pt(b,i+1),pt(b,i),color,finish);
  }
  return {block,girder,...w};
}

function islet(pool,eco){
  const {block,girder,face}=hardware(pool);
  let seed=3849;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  // The concrete core remains visible from the city across the water.
  // Keep the new passenger apron free of loose rock.
  for(let i=0;i<47;i++){
    const a=tau*i/47,r=20+rand()*1.7;
    const x=r*Math.sin(a),z=r*Math.cos(a)*1.12,h=1+3.45*rand();
    const size=.96+rand()*2.38;
    if(z< -13&&Math.abs(x)<27.7)continue;
    profile(pool.plane(),[
      [-85.98,x,z,size,size],
      [-84.37+h*.52,x,z,size,size*.84,0x353c4e],
      [-84+h*.87,x-.45,z+.3,size*.73,size*.82,i%2?0x626979:0x565665],
      [-84+h,x-.31,z+.4,0,0,i%3?0x777777:0x876b5c]
    ],eco?4:6);
  }
  for(const s of sides){
    for(let j=0;j<7;j++){
      const end=13.12-j*4.1,z=end+3.82,x=13.73*s;
      if(j===0||j===6||j===1&&s===1)continue;
      block(x,-80.96,z,5.92,1.88,4.07,0x565b60);
      block(x,-79.95,z,6.11,.22,4.04,0x8d8983);
      if(j===3)continue;
      const h=1.5+4*rand();
      for(const q of sides){
        block(x+q*2.7,-79.88+h/2,z+1.79,.4,h,.49,0x888382);
        if(!eco)for(let k=0;k<2;k++)girder([x+q*2.69+k*.2,-80+h,z+1.87],[x+q*2.77+k*.23,-79+h+rand(),z+1.88],.055,0x49332b);
      }
      face([x-2.85,-79.84,z-1.42],[x+2.85,-79.84,z-1.42],[x+2.85,-79.92+h*.81,z-1.42],[x-2.85,-79.94+h,z-1.42],0x8f8a78);
      if(!eco)block(x,-79.85+h,z+1.81,5.85,.34,.57,0x777069);
    }
  }
}

function ribs(pool,eco){
  const {girder,face}=hardware(pool);
  for(let j=0;j<8;j++){
    const a=tau*j/8,p=(x,y,r)=>radial(a,x,y,r);
    for(const s of sides){
      const layers=[[-76,1.7,9.81],[-67,1.19,7.37],[-20,1.18,7.09],[-13,1.56,8.22],[-7,1.94,12.44],[-4.3,1.06,14.31]];
      for(let i=1;i<layers.length;i++){
        const [y,u,r]=layers[i-1],[h,v,d]=layers[i];
        const from=(x,z)=>p(s*u*x,y,r+z),to=(x,z)=>p(s*v*x,h,d+z);
        face(from(.15,.16),from(.58,.13),to(.58,.13),to(.15,.16),light,metal);
        face(from(.58,.13),from(1,-.28),to(1,-.28),to(.58,.13),steel,metal);
        face(from(1,-.28),from(1,-1.23),to(1,-1.23),to(1,-.28),ink,metal);
        face(from(0,.09),from(.155,.09),to(.155,.09),to(0,.09),j%2?sky:amber,lamp);
      }
      if(!(j%2))continue;
      const d=s*1.95;
      girder(p(d,-78.16,14.61),p(d,.53,14.61),.18,light);
      girder(p(d+.13*s,-78.16,14.61),p(d+.13*s,.51,14.61),.09,amber,lamp);
      for(let i=0;i<6;i++){
        const y=-68+9.76*i;
        girder(p(d,y,5.93),p(d,y,14.62),.24,steel);
        if(!eco)girder(p(d,y-3.98,5.88),p(d,y,14.52),.13,steel);
      }
    }
    if(j%2)continue;
    for(let i=0;i<7;i++){
      const y=-67+i*7.14;
      for(const s of sides){
        const d=1.99*s;
        girder(p(.99*s,y,6.94),p(d,y+6.78,5.79),.131,light);
        if(!eco)girder(p(.99*s,y+6.78,6.94),p(d,y,5.79),.131,steel);
      }
    }
  }
}

function passengerLift(eco){
  const pool=workshop(eco),{block}=hardware(pool);
  block(0,-.55,0,4.14,.58,4.69,ink);
  block(0,-.19,0,4.59,.23,5.16,light);
  block(0,-.035,0,4.49,.066,5.09,steel);
  const floor=pool.plane((x,z,y)=>[x,y,z]);
  floor.ring(0,0,.001,1.44,.087,amber,lamp);
  floor.ring(0,0,.004,1.26,.026,light,metal);
  floor.ring(0,0,.011,1.67,.019,ink,metal);
  floor.cut(0,0,.012,.91,1.36,.018,ink,metal);
  floor.cut(0,0,.014,.88,1.34,.009,bronze,metal);
  block(0,.21,2.38,4.55,.47,.16,light);
  block(0,.49,2.38,4.55,.083,.21,red,lamp);
  for(const s of sides){
    block(s*2.08,.61,0,.12,1.26,4.88,0x10437a,crystal);
    block(s*2.08,1.28,0,.18,.079,4.9,sky,lamp);
    // The inward lip meets the inclined bridge at the final stop.
    block(s*1.829,.21,-2.38,.68,.47,.16,light);
    block(s*1.829,.49,-2.38,.7,.083,.21,red,lamp);
    for(let i=0;i<5;i++){
      floor.panel(s*1.83,-1.7+.85*i,.006,.094,.61,i===4?amber:sky,lamp);
      if(!eco)floor.panel(s*1.66,-1.7+.85*i,.005,.29,.71,ink,metal);
    }
    if(!eco)for(let j=-1;j<=1;j++){
      block(s*2.08,.66,j*2.24,.24,1.32,.2,ink);
      block(s*2.2,.88,j*2.24,.055,.34,.129,amber,lamp);
    }
  }
  return pool.geometry();
}
function shaft(eco){
  const pool=workshop(eco),w=pool.plane();
  islet(pool,eco);
  ribs(pool,eco);
  profile(w,[
    [-86,0,0,21,24],[-83,0,0,20,23,0x444950],[-81,0,0,18,20,0x65626a],
    [-80.9,0,0,13,13,0xaba8a6],[-80.5,0,0,12.7,12.7,0x343448],
    [-78,0,0,10,10,0x627287],[-76.8,0,0,10,10,ink],[-76.5,0,0,10,10,sky,lamp],
    [-75.6,0,0,9.52,9.52,steel,metal],[-73.3,0,0,8.44,8.44,light,metal],
    [-71,0,0,7.36,7.36,0x405174,metal],[-67,0,0,6.21,6.21,steel,metal],
    [-18,0,0,5.86,5.86,0x23475c,crystal],[-15,0,0,7.11,7.11,0x356394,metal],
    [-12,0,0,7.8,7.8,ink],[-11.3,0,0,7.86,7.86,bronze,metal],
    [-11.1,0,0,7.93,7.93,amber,lamp],[-10,0,0,9.3,9.3,steel],
    [-7,0,0,11.8,11.8,0x1c3455,crystal],[-6.3,0,0,12.1,12.1,0x81b3c9,metal],
    [-5.7,0,0,12.1,12.1,ink,metal],[-5.48,0,0,12.17,12.17,sky,lamp],
    [-4,0,0,14.12,14.12,light,metal],[-3.4,0,0,14.1,14.1,ink,metal],
    [-2.7,0,0,14.37,14.37,red,metal],[-.96,0,0,14.38,14.38,0x1e4c80,crystal],
    [-.76,0,0,14.51,14.51,amber,lamp],[-.38,0,0,14.48,14.48,light,metal],
    [-.16,0,0,14.12,14.12,0x485572,metal],[-.15,0,0,0,0,0x364459,metal]
  ],eco?32:64);
  return pool.geometry();
}

function summit(eco){
  const pool=workshop(eco),{block,face,girder}=hardware(pool);
  const floor=pool.plane((x,z,y)=>[x,y,z]);
  const top=(a,r,y)=>radial(a,0,y,r);
  const n=eco?48:96;
  floor.ring(0,0,-.078,14.01,14.01,0x40516a,metal,0,n);
  floor.ring(0,0,-.048,13.87,.63,0x0b2545,metal,0,n);
  floor.ring(0,0,-.013,13.54,.094,sky,lamp,0,n);
  floor.ring(0,0,-.052,13.22,5,0x687a95,metal,0,n);
  for(let i=0;i<32;i++){
    const a=i*tau/32,b=(i+1)*tau/32;
    if(i%8===3||i%8===4)continue;
    const edge=(r,y)=>top(a,r,y);
    girder(edge(13.71,.003),edge(13.71,1.22),.084,steel);
    girder(edge(13.71,1.22),top(b,13.71,1.22),.072,light);
    if(!eco)girder(edge(13.71,.64),top(b,13.71,.64),.034,sky,lamp);
    face(edge(13.85,0),top(b,13.85,0),top(b,13.85,.29),edge(13.85,.29),ink,metal);
    if(!eco)floor.strip(...[edge(13.3,-.034),edge(10.49,-.034)].flatMap(([x,,z])=>[x,z]),-.038,.044,ink,metal);
  }
  for(const a of octants){
    const bridge=(x,r,h=0)=>radial(a,x,h-.019-.19*smoothstep(r,13.43,14.95),r);
    // Four landings taper towards the elevator guides. Keep the centre
    // clear through the balustrades, outer floor rim and corner columns.
    for(const s of sides){
      const start=top(a+s*tau/32,13.71,.003);
      girder(start,top(a+s*tau/32,13.71,1.22),.084,steel);
      for(const h of [.59,1.18]){
        girder(top(a+s*tau/32,13.71,h),bridge(s*1.73,14.81,h),.059,h<1?sky:light,h<1?lamp:metal);
      }
      girder(bridge(s*1.73,14.81),bridge(s*1.73,14.81,1.21),.09,bronze);
      girder(bridge(s*1.42,13.55,-.12),bridge(s*1.42,14.84,-.12),.153,ink);
      girder(bridge(s*1.32,13.55,.023),bridge(s*1.32,14.84,.023),.036,amber,lamp);
      const z=13.22;
      face(bridge(0,z),bridge(s*2.83,z),bridge(s*1.68,14.9),bridge(0,14.9),steel,metal);
      face(bridge(s*2.83,z),bridge(s*2.83,z,-.36),bridge(s*1.68,14.9,-.36),bridge(s*1.68,14.9),ink,metal);
      if(!eco)for(let k=0;k<4;k++){
        const r=13.63+.32*k;
        girder(bridge(s*.85,r,.039),bridge(s*.06,r-.27,.039),.024,light,metal);
      }
    }
  }
  floor.panel(0,0,0,14.11,22.64,ink,metal);
  floor.panel(0,0,.005,13.86,22.36,0x22516b,metal);
  floor.frame(0,0,.009,13.63,22.12,.071,bronze,metal);
  floor.frame(0,0,.011,13.43,21.92,.024,light,lamp);
  for(const s of sides){
    const hue=s<0?0xff6547:0x50cfff;
    const dye=s<0?0x6b273a:0x224d77;
    floor.panel(.0,s*5.34,.011,10.48,10.44,s<0?0x342333:0x132d4c,metal);
    floor.panel(.0,s*4.29,.013,10.11,4.91,dye,metal);
    floor.panel(.0,s*9.62,.016,9.52,.038,hue,lamp);
    for(let i=-2;i<=2;i++){
      for(let j=0;j<2;j++){
        const x=i*1.94,z=s*(3.13+j*2.35);
        floor.panel(x,z,.017,1.62,2.104,ink,metal);
        floor.frame(x,z,.019,1.59,2.08,.042,light,metal);
        floor.frame(x,z,.021,1.417,1.936,.018,hue,lamp);
        if(!eco)floor.cut(x,z,.023,.47,.603,.004,dye,metal);
      }
    }
    for(const dir of sides){
      floor.ring(dir*5.86,s*7.27,.018,.55,.09,hue,lamp);
      floor.strip(dir*5.86,s*6.89,dir*5.86,s*.06,.018,.19,hue,lamp);
      floor.frame(dir*5.863,s*8.83,.023,1.042,1.39,.033,amber,lamp);
      for(let j=0;j<4;j++)floor.strip(5.43*dir,s*(.63+j*.44),dir*6.25,s*(1.18+j*.44),.023,.168,light,metal);
    }
    for(const x of [-1.4,1.4]){
      floor.frame(x,s*.89,.027,1.28,1.47,.041,sky,lamp);
    }
    // A fluted open gallery stands on each side. Its two broken arcs
    // leave the view down the long axis open to the sunset and the bay.
    for(let j=0;j<7;j++){
      const a=s*(Math.PI/2+(j-3)*.199);
      const b=s*(Math.PI/2+(j-2)*.199),height=6.74-.146*(j-3)**2;
      const foot=top(a,11.86,0);
      profile(pool.plane(),[[0,.96],[.44,.96],[.62,.68],[.82,.64],[1,.54],[height-.6,.431],
        [height-.45,.619],[height-.21,.64],[height,.82]].map(([y,r],i)=>[y,foot[0],foot[2],r,r,
        [2,6].includes(i)?bronze:i===3?ink:0xe6d6c3,metal]),eco?8:16);
      if(!eco)for(let k=0;k<8;k++){
        const d=radial(k*tau/8,0,0,.506);
        const point=(y,q)=>[foot[0]+q*d[0],y,foot[2]+q*d[2]];
        girder(point(1.05,1),point(height-.66,.791),.046,light);
      }
      if(j===6)continue;
      const end=6.74-.146*(j-2)**2;
      for(const [h,r,color,kind] of [[.28,.476,light,metal],[.96,.68,0x644d43,metal],[1.365,.708,bronze,metal],[1.87,.135,amber,lamp]]){
        girder(top(a,11.86,height+h),top(b,11.86,end+h),r,color,kind);
      }
    }
    for(const j of [-2,0,2]){
      const x=s*8.74,z=j*2.38;
      block(x,.36,z,1.37,.74,3.63,ink);
      block(x,.8,z,1.36,.19,3.57,bronze);
      block(x,.99,z,1.23,.13,3.55,sky,lamp);
    }
    block(s*1.62,1.21,-12.52,.13,2.3,.24,bronze);
    block(s*4.97,1.67,-12.61,.12,3.48,.24,sky,lamp);
    block(s*5,3.76,-12.61,.16,.52,.33,amber,lamp);
  }
  block(0,2.967,-12.61,9.37,3.61,.492,ink);
  block(0,4.813,-12.61,9.52,.09,.55,light);
  block(0,1.124,-12.61,9.52,.09,.55,sky,lamp);
  for(const [r,w,c,k] of [[1.21,.34,ink,metal],[1.19,.04,amber,lamp],[.88,.028,bronze,metal],[.81,.81,ink,metal],[.58,.089,sky,lamp]]){
    floor.ring(0,0,.032+(1.21-r)*.005,r,w,c,k);
  }
  floor.cut(0,0,.046,.576,.8,.013,amber,lamp);
  return pool.geometry();
}

function tournamentPanel(root,eco,exhibits){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return;
  canvas.width=eco?640:1280;
  canvas.height=canvas.width*.375;
  const g=canvas.width/1280;
  ctx.scale(g,g);
  const texture=new T.CanvasTexture(canvas),logo=new Image();
  texture.name='Tableau des finales';
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  const sign=new T.Mesh(new T.PlaneGeometry(9.25,3.46875),
    new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  sign.position.set(0,2.967,-12.358);
  root.add(sign);
  const outer=sign.clone();
  outer.rotation.y=Math.PI;
  outer.position.z=-12.862;
  root.add(outer);
  let live=true;
  onExhibitClose(texture,()=>{live=false;});
  function paint(jp=false){
    ctx.fillStyle='#06132b';
    ctx.fillRect(0,0,1280,480);
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const stripe=ctx.createLinearGradient(0,0,1280,0);
    stripe.addColorStop(0,'#1ca0cb');stripe.addColorStop(.4,'#102e65');stripe.addColorStop(.58,'#571535');stripe.addColorStop(1,'#e92846');
    ctx.fillStyle=stripe;
    ctx.fillRect(0,0,1280,360);
    for(const s of sides){
      ctx.save();
      ctx.translate(640,180);
      ctx.scale(s,1);
      ctx.transform(1,0,-.42,1,0,0);
      for(let j=0;j<4;j++){
        ctx.fillStyle=j?'#e1efff':'#ffce83';
        ctx.fillRect(350+j*20,-180,j?5:13,360);
      }
      ctx.restore();
    }
    ctx.font='700 111px CityJP,sans-serif';
    ctx.fillStyle='#f9ffff';
    ctx.fillText(jp?'決闘':'01',147,170,235);
    ctx.fillText(jp?'大会':'02',1133,170,235);
    if(logo.naturalWidth)ctx.drawImage(logo,282,58,716,245);
    else ctx.fillText('DUEL',640,176);
    ctx.fillStyle='#ffd28c';
    ctx.font='800 61px Inter,sans-serif';
    ctx.fillText('T O U R    D E   D U E L     /     F I N A L E S',640,421,1195);
    texture.needsUpdate=true;
  }
  logo.src='/sealed/marque-fr.webp';
  paint();
  exhibits.push(Promise.all([cityLetters(),logo.decode().catch(()=>{})]).then(([jp])=>{if(live)paint(jp);}));
}

export function liftY(t,index=0){
  return -71+70.8*smoothstep(t,.84+.24*index,6.51-.16*index);
}
export function duelTower(scene,eco,reduced,exhibits){
  const root=new T.Group();
  scene.add(root);
  root.name='Île de la tour';
  root.position.set(towerBase.x,level,towerBase.z);
  root.rotation.y=Math.PI;
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{night:{value:0},sun:{value:new T.Vector3(0,1,0)},clock:{value:0}},
    vertexShader:`
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 local,n,world;
      void main(){
        pigment=vec4(finish.rgb/255.,finish.a);
        local=position;
        mat4 pose=modelMatrix;
        #ifdef USE_INSTANCING
          pose=pose*instanceMatrix;
        #endif
        n=mat3(pose)*normal;
        world=(pose*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float night,clock;
      uniform vec3 sun;
      varying vec4 pigment;
      varying vec3 local,n,world;
      void main(){
        vec3 view=normalize(cameraPosition-world);
        vec3 N=normalize(n+vec3(.000001));
        N=faceforward(N,-view,N);
        float diffuse=max(0.,dot(N,sun)),hemi=.5+.5*N.y;
        float spec=pow(max(0.,dot(N,normalize(sun+view))),34.);
        float rim=pow(1.-clamp(dot(N,view),0.,1.),3.);
        vec3 metal=mix(vec3(.99,.97,1.),vec3(.32,.43,.63),night);
        vec3 shaded=pigment.rgb*metal*(.38+.48*hemi+.47*diffuse);
        if(world.y<10.&&local.y< -62.){
          // Fade fine scoring as it nears the pixel sampling frequency.
          float phase=84.*world.y+2.*sin(world.x*3.1+world.z*1.94);
          float seam=.5+.5*cos(phase)*(1.-smoothstep(.72,3.14,fwidth(phase)));
          float mark=.5+.5*cos(1.47*world.z+.7*sin(world.x*.95-world.y));
          float dry=smoothstep(-1.07,1.51,world.y+mark*.6);
          vec2 uv=world.xz+world.y*vec2(.57,.84);
          float speck=fract(52.982*fract(dot(floor(uv*36.),vec2(.06711056,.00583715))));
          float grain=mix(speck,.5,smoothstep(.31,1.0,length(fwidth(uv))*36.));
          shaded*=mix(vec3(.39,.55,.72),vec3(.937,.97,1.),dry);
          shaded*=.84+.085*seam+.065*mark+.12*grain;
          shaded+=vec3(.071,.058,.046)*dry*diffuse;
          float pavement=1.-smoothstep(.0,.047,abs(world.y-3.26));
          float stain=smoothstep(.15,.83,mark)*.5+.5*seam;
          shaded+=vec3(.06,.069,.083)*pavement*(.62+stain);
          vec2 gate=world.xz-vec2(51.,-244.59);
          shaded+=vec3(.081,.281,.47)*exp(-.1*dot(gate,gate))*pavement*(night+.27);
        }
        if(pigment.a>.5){
          shaded+=vec3(.82,.92,1.)*(.46*spec+.24*rim);
        }
        if(pigment.a>1.5&&pigment.a<2.5){
          vec3 ref=reflect(-view,N);
          float lines=sin(local.y*9.+.5*sin(local.z)*.46);
          vec3 window=mix(vec3(.025,.135,.226),vec3(.63,.91,.98),.47+.41*ref.y);
          shaded+=window*(.68+.17*lines)*metal;
        }
        if(pigment.a>4.5){
          float flow=.78+.22*smoothstep(-.4,.8,sin(.93*local.y-4.*clock+.53*local.x));
          shaded=pigment.rgb*(1.+.33*night)*flow;
        }
        float mist=1.-exp(-.000029*dot(cameraPosition-world,cameraPosition-world));
        gl_FragColor=vec4(mix(shaded,mix(vec3(.65,.78,.92),vec3(.19,.21,.38),night),mist),1.);
      }`
  });
  const main=new T.Mesh(shaft(eco),material);
  const base=baseDetail(root,material,hardware,eco,exhibits);
  main.name='Tour de Duel';
  root.add(main);
  const lifts=new T.InstancedMesh(passengerLift(eco),material,4);
  lifts.name='Quatre nacelles';
  lifts.boundingSphere=new T.Sphere(new T.Vector3(0,-35,0),45);
  lifts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(lifts);
  let approach=null,roof,raceState;
  const matrix=new T.Matrix4(),p=new T.Vector3();
  const here=(out,x,y,z)=>out.set(root.position.x-x,root.position.y+y,root.position.z-z);
  function arrival(u,camera,eye,aim,hero,t){
    const mobile=camera.aspect<.87;
    approach=reduced?7.4:u;
    const a=octants[0],y=liftY(approach);
    const at=(out,x,h,r)=>here(out,...radial(a,x,y+h,r));
    hero.root.visible=true;
    at(hero.root.position,0,.068,17.42);
    hero.root.rotation.y=a+Math.PI-.19;
    hero.update(t);
    hero.duelPose(1,{lp:8000,draw:Math.sin(Math.PI*smoothstep(u,3.8,4.87))});
    if(u<2.23){
      const progress=smoothstep(u,0,2.38);
      const phi=.21+progress*.37,r=mobile?104:115;
      here(eye,r*Math.sin(phi),-62+28*progress,r*Math.cos(phi));
      here(aim,0,-45+7*progress,0);
    }else if(u<5.24){
      const progress=smoothstep(u,2.23,5.24);
      at(eye,1.98-3.77*progress,1.63+.42*progress,21.08-.6*progress);
      at(aim,0,mobile?.99:1.26,17.42);
    }else{
      const progress=smoothstep(u,5.24,7.36);
      at(eye,-8.32+8.23*progress,5.18+4.23*progress,28.27-3.1*progress);
      at(aim,0,1.08-y*progress,15.92-14.9*progress);
    }
  }
  function race(focus,camera,eye,aim,hero,people,t,elapsed=0){
    const {seats}=focus.match;
    const u=reduced?1:smoothstep(elapsed,.13,1.53);
    const high=seat=>{
      const height=liftHeight(seat);
      return focus.from?T.MathUtils.lerp(focus.from[seat.seat],height,u):height;
    };
    raceState=seats.map(high);
    for(const seat of seats){
      const actor=seat.host<0?hero:people[seat.host].actor;
      const a=octants[seat.seat];
      actor.root.visible=true;
      here(actor.root.position,...radial(a,0,raceState[seat.seat]+.068,17.42));
      actor.root.rotation.y=a+Math.PI-.24;
      actor.update(t+seat.seat*.183);
      actor.duelPose(1,{lp:seat.lp,occupied:seat.card?[2]:[],active:seat.card?2:-1});
    }
    const seat=seats[focus.observer],a=octants[seat.seat];
    const y=raceState[seat.seat];
    const mobile=camera.aspect<.87;
    const zoom=mobile?22.29:21.54;
    const turn=reduced?.42:.39+.19*Math.sin(t*.51);
    here(eye,...radial(a,turn+.32,y+1.93,zoom));
    here(aim,...radial(a,mobile?0:1.04,y+(mobile?.54:1.06),17.42));
  }
  function draw(t,night,sun,camera){
    material.uniforms.night.value=night;
    material.uniforms.sun.value.copy(sun);
    material.uniforms.clock.value=t;
    base(camera);
    const near=camera.distanceToSquared(root.position)<132**2;
    if(near&&!roof){
      roof=new T.Group();
      roof.name='Tour de Duel · arène';
      root.add(roof);
      roof.add(new T.Mesh(summit(eco),material));
      tournamentPanel(roof,eco,exhibits);
    }
    if(roof)roof.visible=near;
    const time=raceState||approach!==null?-1:7.4;
    if(time<0||lifts.userData.time!==time){
      octants.forEach((angle,i)=>{
        const height=raceState?raceState[i]:liftY(approach??time,i);
        p.fromArray(radial(angle,0,height,17.42));
        lifts.setMatrixAt(i,matrix.makeRotationY(angle).setPosition(p));
      });
      lifts.instanceMatrix.needsUpdate=true;
      lifts.userData.time=time;
    }
    approach=raceState=null;
  }
  return {root,draw,arrival,lifts,race};
}
