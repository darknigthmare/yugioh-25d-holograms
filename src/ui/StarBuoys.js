import * as T from 'three';
import { beacons } from '../content/StarSea.js';
import { trackExhibit } from './CampaignTable.js';

const {smoothstep}=T.MathUtils;
const level=-1.24,mid=4.44,cardWidth=3.08,cardHeight=cardWidth*391/268;

// One atlas dedicated to navigation. Use the already decoded Valley
// exhibits whenever present. No request or allocation on the city walk.
function prints(scene,eco,exhibits){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return {};
  const w=eco?134:268,h=eco?196:391,cell=w+8,stride=Math.ceil(h+w*.25+10);
  canvas.width=cell*3;
  canvas.height=Math.ceil(stride*2);
  const texture=new T.CanvasTexture(canvas),pending=new Set();
  texture.name='Sea · field scans';
  texture.colorSpace=T.SRGBColorSpace;
  ctx.fillStyle='white';ctx.textBaseline='middle';ctx.textAlign='center';
  for(const {field,index} of beacons){
    const x=(index%3)*cell+4,y=Math.floor(index/3)*stride+4;
    ctx.font='bold '+Math.floor(.194*w)+'px sans-serif';
    ctx.fillText(field.title.toUpperCase(),x+w*.5,y+h+4+.129*w,w-4);
    const paint=image=>{
      ctx.drawImage(image,x,y,w,h);
      texture.needsUpdate=true;
    };
    const source=scene.getObjectByName(field.title+' · Terrain')?.children[0]?.material?.map?.image;
    if(source?.naturalWidth){paint(source);continue;}
    if(!field.src||!globalThis.Image)continue;
    const image=new Image();
    pending.add(image);
    image.onload=()=>{if(pending.delete(image))paint(image);};
    image.onerror=()=>pending.delete(image);
    trackExhibit(exhibits,image);
    image.src=field.src;
  }
  return {
    texture,
    layout:new T.Vector4(cell,stride,w,h),
    size:new T.Vector2(canvas.width,canvas.height),
    dispose(){
      for(const image of pending)image.onload=image.onerror=null;
      pending.clear();
      texture.dispose();
      canvas.width=canvas.height=1;
    }
  };
}

// A waterline compass, two open bands, four lanterns and a light sheet.
// Coordinates stay in metres. Only the light sheet grows at long range.
function geometry(eco){
  const points=[],indices=[],planes=[];
  function quad(a,b,c,d,kind){
    const start=points.length/3;
    for(const v of [a,b,c,d]){points.push(...v);planes.push(kind);}
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  const r=4.72;
  quad([-r,0,r],[r,0,r],[-r,0,-r],[r,0,-r],0);
  const n=eco?16:28;
  for(let i=0;i<n;i++){
    const at=(k,r,y)=>[Math.sin(k*2*Math.PI/n)*r,y,Math.cos(k*2*Math.PI/n)*r];
    for(const [kind,r,h,t] of [[1,2.52,.083,.392],[2,1.98,.401,.565]]){
      quad(at(i,r,h),at(i+1,r,h),at(i,r,t),at(i+1,r,t),kind);
    }
  }
  for(const x of [-2.84,2.84])for(const z of [-1.22,1.22]){
    quad([x-.685,.05,z],[x+.685,.05,z],[x-.685,1.94,z],[x+.685,1.94,z],3);
  }
  quad([-3.5,0,0],[3.5,0,0],[-3.5,9.24,0],[3.5,9.24,0],4);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('surface',new T.Float32BufferAttribute(planes,1));
  g.setAttribute('signalData',new T.InstancedBufferAttribute(new Float32Array(beacons.length*4),4).setUsage(T.DynamicDrawUsage));
  g.setAttribute('light',new T.InstancedBufferAttribute(new Float32Array(beacons.length*4),4).setUsage(T.DynamicDrawUsage));
  g.setIndex(indices);
  return g;
}

const vertexShader=/* glsl */`
  attribute vec4 signalData,light;
  attribute float surface;
  varying vec4 mark,hue,local;
  uniform float t;
  void main(){
    vec3 v=position;
    mark=signalData;
    hue=light;
    float phase=t*.94+signalData.x;
    local=vec4(position,surface);
    if(surface>3.5){
      v*=light.w;
      v.y+=.099*sin(phase)*min(1.,position.y);
    }else if(surface>0.){
      v.y+=.071*sin(phase+v.x*.61);
    }else v.y=.086;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);
  }`;

const fragmentShader=/* glsl */`
  varying vec4 mark,hue,local;
  uniform float t,night;
  uniform sampler2D atlas;
  uniform vec4 layoutPx;
  uniform vec2 sizePx;
  const vec3 gold=vec3(1.,.616,.146);
  const vec3 ink=vec3(.006,.026,.057);
  const vec3 brass=vec3(.64,.328,.085);
  const vec3 mint=vec3(.315,1.,.724);

  float edge(float x,float w){
    float aa=max(.005,.62*fwidth(x));
    return 1.-smoothstep(w-aa,w+aa,abs(x));
  }
  float glow(float d,float w){return 1./(1.+d*d/(w*w));}
  float bevel(vec2 p,vec2 size,float cut){
    vec2 q=abs(p)-size;
    return max(max(q.x,q.y),.7071*(q.x+q.y+cut));
  }
  float stroke(vec2 p,vec2 a,vec2 b,float w){
    vec2 dir=b-a;
    vec2 v=p-a-dir*clamp(dot(p-a,dir)/dot(dir,dir),0.,1.);
    return edge(length(v),w);
  }
  // Two gently sweeping arcs, eight cardinal marks and an outward pulse.
  vec4 compass(vec2 p,float time,vec3 tint){
    float r=length(p);
    if(r>4.65)discard;
    float a=atan(p.y,p.x);
    float tick=step(.24,cos(40.*a+time*.87));
    float scale=edge(r-3.18,.067)*tick+edge(r-3.38,.026);
    float dial=edge(r-2.78,.047)*step(-.4,sin(3.*a-.68*time));
    dial+=edge(r-1.716,.072)*step(-.46,cos(4.*a+time));
    float ray=abs(sin(4.*a));
    float compass=edge((r-3.61)+.72*ray,.053)*smoothstep(3.21,3.35,r);
    float wave=fract(time*.41);
    float ping=glow(r-2.43-2.12*wave,.075)*(1.-wave);
    float lamp=glow(r-1.17,.23)+.38*glow(r-2.69,.195)+ping*(.64+mark.y);
    float lit=scale+dial+compass;
    float opacity=clamp(.19+lit+lamp,.0,1.)*(1.-smoothstep(3.18,4.65,r));
    return vec4(tint*(dial+.53*scale+lamp)+gold*(compass+.58*scale),opacity);
  }

  vec4 band(vec3 p,float surface,float time,vec3 tint){
    float y=(p.y-(surface<1.5?.083:.401))/(surface<1.5?.309:.164);
    float a=atan(p.z,p.x);
    float edgeLight=step(.76,abs(2.*y-1.));
    float lamps=step(.27,cos(a*20.+time))*step(.5,surface)*edge(y-.49,.16);
    float shine=.31+.23*cos(a*7.+.1*time)+.39*glow(a-1.29,.53);
    vec3 metal=mix(ink,brass*shine,edgeLight);
    return vec4(metal+tint*(lamps+.16*edgeLight),.93);
  }

  vec4 lantern(vec3 v,vec3 tint,float time){
    vec2 p=vec2(abs(v.x)-2.84,v.y-1.123);
    float d=length(p);
    float lamp=glow(d,.166)*(.88+.12*sin(time*2.7+v.z));
    float shaft=edge(p.x,.079)*step(p.y,-.097);
    float cage=edge(abs(p.x)+abs(p.y)*.65-.271,.032);
    vec3 col=brass*(shaft+cage)+tint*lamp*(1.67+night);
    return vec4(col,clamp(shaft+cage+lamp,.0,1.));
  }

  vec4 projection(vec2 p,float time,vec3 tint){
    vec2 q=p-vec2(0.,${mid});
    vec2 a=abs(q);
    vec2 halfCard=vec2(${cardWidth*.5},${cardHeight*.5});
    // Interpolation can put a constant varying just below a whole row.
    float index=floor(mark.x+.5);
    vec2 cell=vec2(mod(index,3.),floor(index/3.))*layoutPx.xy+4.;
    vec2 extent=layoutPx.zw;
    if(q.y< -2.459){
      float y=p.y*.507;
      float shell=a.x-(.55+.87*y);
      float streak=.5+.5*cos(p.x*54./(.55+y)+sin(time));
      float ripple=glow(y-fract(time*.47),.023);
      float glowBand=.27*glow(shell,.112)+.34*glow(shell+.285,.036);
      float veil=(.17+.28*pow(streak,6.)+.27*ripple)*(1.-smoothstep(-.26,.08,shell));
      return vec4(tint,glowBand+veil);
    }
    if(q.y<2.511){
      float dist=bevel(q,halfCard+vec2(.165),.132);
      if(mark.y>.5&&a.x>1.91&&a.y<.85){
        // The current waypoint remains distinct from other nearby signals
        // even at night and when two have a similar field colour.
        float target=a.x-2.125-.124*cos(2.4*time)-.75*a.y;
        float taper=1.-smoothstep(.48,.62,a.y);
        float chevrons=edge(target,.079)+.72*edge(target-.374,.056);
        float bloom=glow(target,.195);
        return vec4(gold*(chevrons+.49*bloom),taper*min(1.,chevrons+.59*bloom));
      }
      if(dist>.712)discard;
      vec2 uv=clamp(.5+.5*vec2(q.x,-q.y)/halfCard,0.,1.);
      vec2 texel=cell+.5+uv*(extent-1.);
      vec4 scan=texture2D(atlas,vec2(texel.x/sizePx.x,1.-texel.y/sizePx.y));
      float face=1.-smoothstep(.0,.024,max(a.x-halfCard.x,a.y-halfCard.y));
      float sweep=glow(q.y+2.55-5.17*fract(time*.173),.11);
      float rail=edge(dist,.032)+edge(dist+.113,.016);
      float shoulder=edge(dist-.168,.031)*step(1.47,a.y);
      float bolt=edge(dist+.062,.036)*step(3.59,a.x+a.y);
      float sheen=glow(dist,.136)*(.49+.33*mark.y);
      vec3 color=mix(ink,scan.rgb+tint*(.02+.18*sweep),face*scan.a);
      color+=tint*(rail+sheen)+gold*(shoulder+bolt);
      float blend=1.-smoothstep(.01,.37,dist);
      return vec4(color,clamp(blend*.914+shoulder+sheen,.0,1.));
    }

    vec2 signAt=q-vec2(0.,3.026);
    float boundary=bevel(signAt,vec2(2.396,.494),.342);
    if(boundary<.13){
      vec2 uv=clamp(.5+vec2(signAt.x,-signAt.y)/vec2(4.09,.886),0.,1.);
      vec2 texel=cell+vec2(0.,extent.y+4.)+uv*vec2(extent.x,extent.x*.25);
      float lettering=texture2D(atlas,vec2(texel.x/sizePx.x,1.-texel.y/sizePx.y)).a;
      vec3 col=ink+vec3(1.,.96,.81)*lettering+mix(tint,gold,mark.z)*edge(boundary,.044);
      return vec4(col,.98*(1.-smoothstep(.014,.13,boundary)));
    }
    vec2 top=signAt-vec2(0.,1.005);
    float r=length(top);
    float flare=glow(r,.191)+glow(top.y,.022)*glow(top.x,1.35);
    float crescent=edge(r-.397,.041);
    float gem=edge(abs(top.x)+abs(top.y)*.79,.188);
    float check=max(stroke(top,vec2(-.221,.01),vec2(-.056,-.136),.065),
      stroke(top,vec2(-.056,-.136),vec2(.201,.16),.065));
    float core=mix(gem,check,mark.z);
    float aura=flare*(1.-mark.z*.82)*(1.+mark.y*.43);
    return vec4(tint*(crescent+aura)+mix(gold,mint,mark.z)*core,clamp(core+crescent+aura+.43*glow(r,.34),0.,1.));
  }
  void main(){
    float time=t+mark.x*.683;
    vec3 tint=mix(hue.rgb,mint,.61*mark.z);
    tint=mix(tint,gold,.17*mark.y);
    vec4 c;
    if(local.w<.5)c=compass(local.xz,time,tint);
    else if(local.w<2.5)c=band(local.xyz,local.w,time,tint);
    else if(local.w<3.5)c=lantern(local.xyz,tint,time);
    else c=projection(local.xy,time,tint);
    c.rgb*=vec3(1.,1.-.078*sin(night*3.14159),1.-.164*sin(night*3.14159))*(1.06-.18*night);
    c.a*=mark.w;
    gl_FragColor=c;
    #include <colorspace_fragment>
  }`;

function create(scene,eco,exhibits){
  const atlas=prints(scene,eco,exhibits);
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,transparent:true,depthWrite:false,toneMapped:false,
    side:T.DoubleSide,forceSinglePass:true,
    uniforms:{atlas:{value:atlas.texture},layoutPx:{value:atlas.layout},sizePx:{value:atlas.size},t:{value:0},night:{value:0}}
  });
  material.map=atlas.texture;
  const mesh=new T.InstancedMesh(geometry(eco),material,beacons.length);
  mesh.name='Field beacons';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  scene.add(mesh);
  return {mesh,dispose(){
    mesh.removeFromParent();
    mesh.geometry.dispose();mesh.dispose();
    material.dispose();
    atlas.dispose?.();
  }};
}

export function starBuoys(scene,eco,reduced,exhibits){
  const vp=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere();
  const slots=beacons.map(()=>({})),colors=beacons.map(v=>new T.Color(v.hue));
  let batch,count=0;
  function draw(camera,time,night,sea,state){
    count=0;
    if(batch)batch.mesh.visible=false;
    if(!sea)return;
    const {pose,destination}=sea;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const t=reduced?0:time,eye=camera.position;
    const px=pose.x-eye.x,pz=pose.z-eye.z,span=px*px+pz*pz;
    for(const v of beacons){
      const x=eye.x-v.x,z=eye.z-v.z;
      const d=Math.hypot(x,z);
      const target=destination===v;
      const far=target?280:eco?122:176;
      if(d<3.64||d>far)continue;
      // Lower the projected sign as the bow camera passes underneath.
      // The physical diameter of the ring stays fixed at the waterline.
      const scale=sea.deck&&d<16?Math.min(1,.246+d*.047):1+.57*smoothstep(d,38,124);
      sphere.center.set(v.x,level+4.41*scale,v.z);
      sphere.radius=6.49*scale;
      if(!frustum.intersectsSphere(sphere))continue;
      let alpha=smoothstep(d,3.64,8.118)*(1-smoothstep(d,far-31,far));
      if(!sea.deck&&span>.01){
        const along=-(x*px+z*pz)/span;
        const across=Math.abs(x*pz-z*px)/Math.sqrt(span);
        if(along>0&&along<1.08)alpha*=Math.max(smoothstep(across,1.14,4.28),smoothstep(along,.82,1.08));
      }
      if(alpha<.025)continue;
      const slot=slots[count];
      slot.point=v;slot.dx=x/d;slot.dz=z/d;
      slot.scale=scale;slot.alpha=alpha;slot.range=d;
      slot.target=target;
      slot.height=level+mid*scale+.099*Math.sin(t*.94+v.index);
      let i=count++;
      while(i>0&&slots[i-1].range<d){slots[i]=slots[i-1];i--;}
      slots[i]=slot;
    }
    if(!count)return;
    if(!batch)batch=create(scene,eco,exhibits);
    const {mesh}=batch,{light,signalData}=mesh.geometry.attributes;
    for(let i=0;i<count;i++){
      const {point:v,dx,dz,scale,alpha,target}=slots[i];
      vp.set(dz,0,dx,v.x, 0,1,0,level, -dx,0,dz,v.z, 0,0,0,1);
      mesh.setMatrixAt(i,vp);
      signalData.setXYZW(i,v.index,+target,state.sounding?.includes(v.id)?1:0,alpha);
      const c=colors[v.index];
      light.setXYZW(i,c.r,c.g,c.b,scale);
    }
    mesh.count=count;
    mesh.visible=true;
    mesh.material.uniforms.t.value=t;
    mesh.material.uniforms.night.value=night;
    mesh.instanceMatrix.needsUpdate=signalData.needsUpdate=light.needsUpdate=true;
  }
  function pick(ray){
    for(let i=count-1;i>=0;i--){
      const {point:v,dx,dz,height,scale,alpha,target}=slots[i];
      if(alpha<.17)continue;
      const {direction,origin}=ray;
      const dot=dx*direction.x+dz*direction.z;
      if(dot>=-1e-6)continue;
      const d=(dx*(v.x-origin.x)+dz*(v.z-origin.z))/dot;
      if(d<0)continue;
      const y=(origin.y+d*direction.y-height)/scale;
      const u=Math.abs((origin.x+d*direction.x-v.x)*dz-(origin.z+d*direction.z-v.z)*dx)/scale;
      if(target&&Math.abs(y)<.62&&u<3.12)return v;
      if(y> -2.49&&y<4.64&&u<(y<2.49?1.95:2.41))return v;
      const k=(level+.19-origin.y)/direction.y;
      if(k>0&&Math.hypot(origin.x+direction.x*k-v.x,origin.z+direction.z*k-v.z)<3.64)return v;
    }
    return null;
  }
  return {draw,pick,dispose(){batch?.dispose();batch=null;count=0;}};
}
