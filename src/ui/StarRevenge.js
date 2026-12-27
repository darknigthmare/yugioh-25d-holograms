import * as T from 'three';
import { streetSegment } from '../content/StarWalkways.js';

const {smoothstep}=T.MathUtils;
const base=.118,centre=2.619,cap=1.286,half=1.034;

// Only the sign is new. Every projection samples the public Deck
// painting already decoded by StarBillboards, in its original orientation.
function caption(){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return null;
  canvas.width=512;
  canvas.height=96;
  ctx.fillStyle=ctx.strokeStyle='white';
  ctx.lineWidth=11;
  ctx.beginPath();
  ctx.arc(53,48,31,.589*Math.PI,Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(61,44);
  ctx.lineTo(107,44);
  ctx.lineTo(84,74);
  ctx.fill();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='bold 66px sans-serif';
  ctx.fillText('REVANCHE',309,50,381);
  const texture=new T.CanvasTexture(canvas);
  texture.name='Rematch lettering';
  return texture;
}

// Each instance combines a horizontal emitter with an upright light sheet.
// Both surfaces stay in a single transparent draw, sorted far to near.
function display(atlas,capacity){
  const geometry=new T.BufferGeometry();
  const positions=[];
  for(const z of [1.617,-1.617])for(const x of [-1.617,1.617])positions.push(x,0,z);
  for(const y of [0,4.264])for(const x of [-1.483,1.483])positions.push(x,y,0);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex([0,1,2,2,1,3,4,5,6,6,5,7]);
  const poses=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3);
  poses.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('cardData',poses);
  const lettering=caption();
  const material=new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas},caption:{value:lettering},time:{value:0},night:{value:0}},
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec3 cardData;
      varying vec3 data;
      varying vec3 local;
      void main(){
        data=cardData;
        local=vec3(position.x,position.z==0.?position.y:position.z,abs(position.z));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas,caption;
      uniform float time,night;
      varying vec3 local,data;
      const vec3 ice=vec3(.216,.954,1.);
      const vec3 gold=vec3(1.,.638,.154);
      const vec3 ink=vec3(.003,.018,.058);

      float edge(float x,float w){
        float aa=max(.002,.56*fwidth(x));
        return 1.-smoothstep(w-aa,w+aa,abs(x));
      }
      float flare(float d,float w){return 1./(1.+d*d/(w*w));}
      float bevel(vec2 p,vec2 size,float cut){
        vec2 q=abs(p)-size;
        return max(max(q.x,q.y),.7071*(q.x+q.y+cut));
      }

      vec4 dial(vec2 p,float t){
        float r=length(p);
        if(r>1.564)discard;
        float a=atan(p.y,p.x);
        float chimes=step(.51,cos(32.*a+t));
        float marks=edge(r-1.294,.047)*chimes+edge(r-1.434,.015);
        float rim=edge(r-1.116,.018)+edge(r-.652,.024);
        float spin=step(-.19,sin(3.*a-.89*t));
        rim+=edge(r-.988,.051)*spin;
        float beam=flare(r-.621,.107)+.62*flare(r,.27);
        float light=beam+rim+.51*marks;
        return vec4(ice*light+gold*marks,clamp(.17+light+marks,0.,.95)*(1.-smoothstep(1.46,1.564,r)));
      }

      vec4 screen(vec2 p,float t,float index){
        float y=p.y;
        vec2 q=vec2(p.x,y-data.z);
        vec2 ab=abs(q);
        if(q.y< -1.133){
          float s=clamp(y/(data.z-1.133),0.,1.);
          float cone=.341+.598*s;
          float d=ab.x-cone;
          float ray=flare(d,.026)+.61*flare(d+.104,.023);
          float strands=pow(.5+.5*cos(p.x*45./cone+sin(t*.72)),7.);
          float spark=edge(y-1.39*fract(.47*t),.021);
          float curtain=(.14+.15*strands+.19*spark)*(1.-smoothstep(-.086,.034,d));
          float v=(curtain+.58*ray)*(.41+.59*abs(2.*s-1.));
          return vec4(ice,v);
        }

        // Chamfered metal, animated scanner, legible art in the centre.
        float frame=bevel(q,vec2(1.021),.165);
        if(q.y<1.064){
          if(frame>.106)discard;
          vec2 offset=vec2(mod(index,4.),floor(index/4.));
          vec2 uv=vec2(.5)+vec2(1.,-1.)*clamp(q*.53,-.485,.485);
          uv=(uv+offset)/vec2(4.,3.);
          vec4 art=texture2D(atlas,vec2(uv.x,1.-uv.y));
          float scan=flare(q.y-2.37*fract(.182*t)+1.16,.093);
          float stripe=.05*(1.-smoothstep(.007,.03,fwidth(y)))*sin(182.*y);
          vec3 image=art.rgb*(1.03+stripe)+ice*(.021+.147*scan);
          float cut=1.-smoothstep(-.125,-.09,frame);
          float corner=step(1.365,ab.x+ab.y);
          float stroke=edge(frame,.022)+edge(frame+.077,.009);
          vec3 color=mix(ink,image,cut*art.a)+mix(ice,gold,corner)*stroke+.19*ice*flare(frame,.066);
          return vec4(color,(.876+.09*stroke)*(1.-smoothstep(.003,.106,frame)));
        }

        // The glyph and title are legible from either side of the dais.
        vec2 signAt=q-vec2(0.,${cap});
        float border=bevel(signAt,vec2(1.224,.221),.136);
        if(border>.074)discard;
        vec2 label=signAt/vec2(2.121,.394)+.5;
        float text=texture2D(caption,clamp(label,.0,1.)).a;
        float stroke=edge(border,.016);
        vec3 color=ink+gold*stroke+mix(gold,vec3(1.,.91,.658),step(.223,label.x))*text;
        return vec4(color,.964*(1.-smoothstep(.009,.074,border)));
      }
      void main(){
        float t=time+data.x*3.97;
        vec4 c=local.z>0.?dial(local.xy,t):screen(local.xy,t,floor(data.x+.5));
        c.rgb*=1.08-.18*night;
        c.a*=data.y;
        gl_FragColor=c;
        #include <colorspace_fragment>
      }`
  });
  // Both maps participate in the shared context-loss and disposal pass.
  material.map=atlas;
  material.alphaMap=lettering;
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name='Rematch projections';
  // Spectators are a transparent batch with depth writes. Draw them
  // first so a person behind a hologram can't pop in front of its face.
  mesh.renderOrder=2;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.count=0;
  return mesh;
}

export function revenge(scene,eco,reduced){
  const atlas=scene.getObjectByName('Tournament Deck exhibits')?.material.map;
  const capacity=12,far=eco?23:31;
  const slots=Array.from({length:capacity},()=>({}));
  const sphere=new T.Sphere(new T.Vector3(),2.49);
  const view=new T.Frustum(),matrix=new T.Matrix4();
  let mesh,count=0;
  function draw(guests,camera,t,night=0,p){
    count=0;
    if(mesh)mesh.visible=false;
    if(!atlas||!guests?.length)return;
    const eye=camera.position;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const clock=reduced?0:t;
    const px=p?p.x-eye.x:0,pz=p?p.z-eye.z:0;
    const span=px*px+pz*pz;
    let used=0;
    for(const {venue:v} of guests){
      if(!v||!Number.isInteger(v.index)||v.index<0||v.index>=capacity||used&(1<<v.index))continue;
      used|=1<<v.index;
      const x=eye.x-v.x,z=eye.z-v.z;
      const range=x*x+z*z;
      if(range<3.12**2||range>far*far)continue;
      sphere.center.set(v.x,2.025,v.z);
      if(!view.intersectsSphere(sphere))continue;
      const d=Math.sqrt(range);
      let alpha=smoothstep(d,3.12,5.08)*(1-smoothstep(d,far-5,far));
      // Fade a projection if the avatar walks behind it, including at a
      // long orbit radius. A card beyond the avatar stays fully legible.
      if(span>0){
        const along=-(x*px+z*pz)/span;
        if(along>0&&along<1.11){
          const cross=Math.abs(x*pz-z*px)/Math.sqrt(span);
          alpha*=Math.max(smoothstep(cross,.44,1.88),smoothstep(along,.91,1.11));
        }
      }
      if(alpha<.025)continue;
      // The public walkable corridors exclude the solid walls of the three
      // halls. A distant flash behind one must not steal a click indoors.
      if(!streetSegment(eye,v))continue;
      const slot=slots[count];
      slot.venue=v;
      slot.dx=x/d; slot.dz=z/d;
      slot.alpha=alpha; slot.range=range;
      slot.y=centre-base+(reduced?0:.062*Math.sin(clock*1.42+v.index*3.97));
      let j=count++;
      while(j>0&&slots[j-1].range<range){slots[j]=slots[j-1];j--;}
      slots[j]=slot;
    }
    if(!count)return;
    if(!mesh){mesh=display(atlas,capacity);scene.add(mesh);}
    const poses=mesh.geometry.attributes.cardData;
    for(let i=0;i<count;i++){
      const {venue:v,dx,dz,alpha,y}=slots[i];
      matrix.set(dz,0,dx,v.x, 0,1,0,base, -dx,0,dz,v.z, 0,0,0,1);
      mesh.setMatrixAt(i,matrix);
      poses.setXYZ(i,v.index,alpha,y);
    }
    mesh.material.uniforms.time.value=clock;
    mesh.material.uniforms.night.value=night;
    mesh.count=count;
    mesh.visible=true;
    mesh.instanceMatrix.needsUpdate=poses.needsUpdate=true;
  }
  draw.pick=ray=>{
    for(let i=count-1;i>=0;i--){
      const {venue:v,dx,dz,alpha,y}=slots[i];
      if(alpha<.2)continue;
      const dot=dx*ray.direction.x+dz*ray.direction.z;
      if(dot>=-1e-6)continue;
      const d=(dx*(v.x-ray.origin.x)+dz*(v.z-ray.origin.z))/dot;
      if(d<0)continue;
      const h=ray.origin.y+d*ray.direction.y-base-y;
      const u=Math.abs((ray.origin.x+d*ray.direction.x-v.x)*dz-(ray.origin.z+d*ray.direction.z-v.z)*dx);
      const sign=Math.abs(h-cap)<=.228&&u<1.235;
      if(sign||u<half&&Math.abs(h)<half)return v;
    }
    return null;
  };
  return draw;
}
