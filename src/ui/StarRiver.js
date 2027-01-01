import * as T from 'three';
import { valleys } from '../content/StarValley.js';

const tau=2*Math.PI;
const pale=new T.Color(0xe4ffff);

// One clock controls camera, valves and spray. The accessible version
// presents the three still frames on request and never moves on its own.
export function riverFrame(time,reduced,step=0){
  const scene=reduced?step:Math.min(2,Math.floor(time/4));
  const u=reduced?.7:T.MathUtils.smoothstep(time-4*scene,0,4);
  return {scene,u,time:reduced?scene*4+2.8:time};
}
export function riverCamera({scene,u},portrait,eye,aim){
  if(scene===0){
    const a=portrait?-.106+.212*u:-.21+.34*u,r=portrait?23.2:10.45+3.09*u;
    eye.set(Math.sin(a)*r,5.86-2*u,-94+Math.cos(a)*r);
    aim.set(0,portrait?3.58:3.74,-94.5);
  }else if(scene===1){
    // Follow the leading arc at water level. This narrow flight path
    // passes between the card cases and the pier, below the viaduct.
    const z=-41.+14.29*u;
    eye.set(61.29+.17*u,4.84-1.42*u,z);
    aim.set(portrait?60.18:59.78,.98+.413*u,z+4.59);
  }else{
    const x=8.32+6.11*u;
    eye.set(x,3.8-1.6*u,portrait?5.4:10.5+1.66*u);
    aim.set(12.21,portrait?1.34:2.41,19.09);
  }
}

// Ballistic ribbons. A small vertex grid per jet is shared by the water
// sheets and the points that catch sunlight on the edges of the sheet.
const vertex=`
  uniform float seconds;
  uniform float phase;
  uniform float height;
  attribute vec3 rise;
  attribute vec3 side;
  attribute float delay;
  varying vec2 uv0;
  varying vec3 hue;
  varying float amount,seed;
  void main(){
    float u=uv.y;
    #ifdef SPRAY
      u=fract(uv.y+seconds*.74);
    #endif
    float spread=uv.x*2.-1.;
    float wave=sin(seconds*2.7+delay*13.8-6.3*u);
    vec3 p=position+rise*u;
    p.y+=height*u*(1.-u)*(1.+.035*wave);
    p+=side*spread*(1.+.162*wave+.39*u*u);
    float open=smoothstep(.03,1.,phase-delay);
    p.y-=(1.-open)*height*u*(1.-u)*.45;
    p.xz+=(1.-open)*(position.xz-p.xz)*.48;
    uv0=vec2(uv.x,u);
    amount=open;
    hue=color;
    seed=position.x*.763+position.z*1.164+delay*9.382;
    #ifdef SPRAY
      p+=vec3(cos(delay*21.2+uv.y*55.),wave,sin(delay*17.+uv.x*13.))*u*(.13+.2*u);
      amount*=.45+.45*wave;
    #endif
    // The impact quads share the jet buffers and the tap's opening
    // time. Their horizontal centre follows the tip of the water sheet.
    if(uv.x>1.5){
      p=position+rise;
      p.xz-=(1.-open)*rise.xz*.48;
      p.y+=.059;
      vec2 d=uv-vec2(3.,0.);
      #ifdef SPRAY
        float life=fract(seconds*1.73+delay+d.x*.251+d.y*.362);
        p.y+=1.36*life*(1.-life);
        p.xz+=d*(.105+.25*life);
        amount=open*(1.-life);
      #else
        p.xz+=d*.741;
      #endif
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(54./max(1.,-mv.z),1.,7.);
  }
`;
const fragment=`
  uniform float seconds;
  uniform float night;
  varying vec2 uv0;
  varying vec3 hue;
  varying float amount,seed;
  void main(){
    float u=uv0.y,t=seconds*3.1;
    float a=amount;
    vec3 c=hue;
    #ifdef SPRAY
      vec2 p=gl_PointCoord*2.-1.;
      a*=1.-smoothstep(.17,1.,dot(p,p));
      c=mix(c,vec3(1.),.86);
    #else
      if(uv0.x>1.5){
        vec2 v=uv0-vec2(3.,0.);
        float r=length(v);
        float eddy=sin(17.*v.x+2.3*t)*cos(14.*v.y-1.6*t);
        float ring=cos(32.*r-5.8*t+eddy*1.28);
        a*=.73*(1.-smoothstep(.07,.41,r+.09*eddy))+
           (.055+.48*smoothstep(.5,.99,ring))*(1.-smoothstep(.37,1.,r));
        c=mix(c,vec3(.88,1.,1.),.74-.42*r);
      }else{
        // The flow accelerates down each sheet. Blur fine strands
        // as a group when the stream is seen from a distant gallery.
        float travel=1.38*u-.38*u*u;
        float x=uv0.x+.014*sin(13.*travel-t+seed);
        float fade=1.-smoothstep(.016,.047,fwidth(uv0.x));
        float veil=2.49*travel-.47*t+.18*seed;
        float phase=2.71*sin(5.71*x+seed)+1.11*cos(43.*x+veil);
        float streak=.5+.5*fade*cos(97.*x+phase+1.23*sin(27.*travel-2.67*t+5.*x));
        float ripple=.5+.5*fade*sin(travel*41.-t*4.+phase+2.*streak);
        float tip=abs(2.*uv0.x-1.);
        c=mix(c,vec3(.85,.98,1.),.16+.31*streak+.12*ripple+.38*smoothstep(.71,1.,u));
        float shade=.061*sin(31.*x+3.1*veil+1.18*phase);
        a*=(.224+streak*.41+ripple*.18+tip*.145+shade)*(1.-smoothstep(.863,1.,tip));
      }
    #endif
    gl_FragColor=vec4(c*(1.+night*.17),a);
    #include <colorspace_fragment>
  }
`;

export function streams(scene,name,rise,eco,create){
  const root=new T.Group();
  scene.add(root);
  root.name=name;
  const n=eco?12:22;
  const p=[],v=[],s=[],rgb=[],delays=[],uv=[],faces=[],color=new T.Color();
  function jet(x,y,z,dx,dy,dz,w,theta,tint,delay,foam=false){
    const base=p.length/3;
    color.setHex(tint).lerp(pale,.083);
    function point(u,t){
      p.push(x,y,z);
      v.push(dx,dy,dz);
      s.push(w*Math.cos(theta),0,w*Math.sin(theta));
      rgb.push(color.r,color.g,color.b);
      delays.push(delay);
      uv.push(u,t);
    }
    for(let i=0;i<=n;i++)for(const d of [0,1]){
      point(d,i/n);
      const k=base+i*2;
      if(d&&i<n)faces.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    if(foam){
      const k=p.length/3;
      point(2,-1);point(4,-1);point(2,1);point(4,1);
      faces.push(k,k+1,k+2,k+1,k+3,k+2);
    }
  }
  create(jet);
  const geom=new T.BufferGeometry();
  for(const [key,data,len] of [['position',p,3],['rise',v,3],['side',s,3],['color',rgb,3],['delay',delays,1],['uv',uv,2]]){
    geom.setAttribute(key,new T.Float32BufferAttribute(data,len));
  }
  const uniforms={seconds:{value:0},night:{value:0},phase:{value:0},height:{value:rise}};
  const options={vertexShader:vertex,fragmentShader:fragment,uniforms,toneMapped:false,
    transparent:true,depthWrite:false,vertexColors:true};
  const spark=new T.Points(geom,new T.ShaderMaterial({...options,defines:{SPRAY:1},blending:T.AdditiveBlending}));
  const sheet=new T.BufferGeometry();
  for(const [key,data] of Object.entries(geom.attributes))sheet.setAttribute(key,data);
  sheet.setIndex(faces);
  const ribbon=new T.Mesh(sheet,new T.ShaderMaterial({...options,side:T.DoubleSide,forceSinglePass:true}));
  // Their shader moves the water several metres from the nozzle positions.
  spark.frustumCulled=ribbon.frustumCulled=false;
  root.add(ribbon,spark);
  return (visible,t,night,phase)=>{
    root.visible=visible&&phase>0;
    if(!root.visible)return;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
    uniforms.phase.value=phase;
  };
}

export function canalJets(visit){
  for(const x of [-54,54])for(let i=0;i<10;i++)for(const s of [-1,1]){
    visit(x+3.481*s,-40.2+i*4.43,s,i*.296);
  }
}

export function runningWater(scene,eco){
  const fall=streams(scene,'Cascades des sceaux',2.45,eco,jet=>{
    for(let i=0;i<6;i++){
      const s=i<3?-1:1;
      const x=(i-2.5)*8.64;
      jet(x,6.11,-94.84,s*.06,-7.42,.97,1.53,0,valleys[i].hue,Math.abs(i-2.5)*.49,true);
      for(const q of [-1,1])jet(x+q*1.67,6.06,-94.81,q*.25,-7.41,.844,.129,0,0x86fff9,.28*Math.abs(i-2.5),true);
    }
  });
  const canal=streams(scene,'Arcades des écluses',10.7,eco,jet=>{
    canalJets((x,z,s,delay)=>jet(x,.431,z,3.56*s,-1.701,.09,.119,Math.PI/2,0x2eccea,delay,true));
  });
  const square=streams(scene,'Fontaines du marché',13.5,eco,jet=>{
    for(let i=0;i<3;i++)for(let m=0;m<8;m++){
      const a=m*tau/8,c=Math.cos(a),q=Math.sin(a);
      jet(9.18+3.065*i+.23*c,2.77,19.09+.23*q,.87*c,-1.92,.87*q,.074,a+1.57,
        valleys[i*2+m%2].hue,.71*i);
    }
  });
  return (eye,t,night,flow,frame)=>{
    const phase=frame?frame.time:flow?12:0;
    const time=frame?phase:t;
    fall(Math.abs(eye.x)<62&&eye.z< -42,time,night,phase-.33);
    canal(Math.abs(Math.abs(eye.x)-54)<34&&eye.z<32&&eye.z> -75,time,night,phase-3.78);
    square(Math.hypot(eye.x-12,eye.z-19)<39,time,night,phase-7.75);
  };
}
