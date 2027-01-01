import * as T from 'three';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { chainProjection } from './StarChainProjection.js';
import { socketSpacing,signSpacing,courtFront,courtPanel } from './StarArcades.js';

const height=2.08,width=height*268/391;
const colors=[0xffad39,0x469fff,0xc17aff,0x78ffc4,0xffcb43,0x24dbff];
const highlights=[0xffec9c,0x94ecff,0xff7985,0xe3fbff,0xb28aff,0xff6653];
const angle=.062;
// Fan the three sockets toward the corresponding names on the wall.
const lane=focus=>focus.bench.deck%3-1;
const swivel=focus=>-lane(focus)*Math.atan2(signSpacing-socketSpacing,focus.z-courtFront-.54);

// Shift the principal point, so the real card stays rectangular even in an
// ultrawide view. The camera, the light well and the card share one axis.
export function benchCamera(camera,eye,aim,focus,w,h){
  const aspect=w/h;
  const wide=w>=840&&aspect>=1||w>=610&&h<=520&&aspect>=1.36;
  const size=wide?Math.min(.449,.279*aspect):Math.min(.177,.47*aspect);
  const distance=Math.min(14,height/(2*size*Math.tan(T.MathUtils.degToRad(camera.fov*.5))));
  const yaw=swivel(focus);
  aim.set(focus.x+lane(focus)*socketSpacing,1.81,focus.z);
  eye.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle));
  eye.multiplyScalar(distance).add(aim);
  const dx=wide?-.31*w:0,dy=(wide?.04:.36)*h;
  const lens=camera.view;
  if(!lens?.enabled||lens.width!==w||lens.height!==h||lens.offsetX!==dx||lens.offsetY!==dy)
    camera.setViewOffset(w,h,dx,dy,w,h);
}

const common=/* glsl */`
  uniform vec3 hue,accent;
  uniform float t,success,bloom,burst,mode;
  varying vec2 coord;
  const float tau=6.2831853;
  float line(float d,float w){
    float edge=max(.001,fwidth(d)*.62);
    return 1.-smoothstep(w-edge,w+edge,abs(d));
  }
  float haze(float d,float w){return 1./(1.+d*d/(w*w));}
`;
const plane=/* glsl */`
  varying vec2 coord;
  void main(){
    coord=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

// Backlit tracery: paired streams, a ritual seal, three strands of a
// spiral, tuning rings, orbital paths and two downward Link arrows.
const halo=/* glsl */`
  ${common}
  float polygon(float a,float sides){
    float span=tau/sides;
    return cos(mod(a+span*.5,span)-span*.5);
  }
  void main(){
    vec2 p=coord;
    float r=length(p),a=atan(p.y,p.x);
    float phase=t*.17+bloom*.38;
    float outer=1.39+.045*bloom;
    float marks=0.,hot=0.;
    if(mode<.5){
      vec2 q=vec2(abs(p.x),p.y);
      float plume=q.x-.98+.31*q.y*q.y;
      float v=.58+.42*cos(2.1*q.y-t*1.14);
      marks=haze(plume,.026)*v+line(plume-.096,.007);
      marks+=line(plume-.19,.005)*step(.15,cos(34.*q.y-phase));
      hot=haze(q.y-.31-.52*sin(phase*3.1),.064)*haze(plume,.051);
    }else if(mode<1.5){
      float a1=a+phase;
      float d=min(abs(r*polygon(a1,3.)-.67),abs(r*polygon(a1+tau*.5,3.)-.67));
      marks=line(d,.008)+haze(d,.036)*.36;
      hot=line(r-1.19,.006)+line(r-1.31,.008);
    }else if(mode<2.5){
      float spiral=cos(3.*(a-phase*2.7)+r*7.7);
      float d=spiral-.51;
      marks=haze(1.-spiral,.136)*.89;
      hot=line(d,.068)+.31*haze(1.+spiral,.19);
    }else if(mode<3.5){
      for(int k=-1;k<=1;k++){
        vec2 q=p;
        q.y=(q.y-float(k)*.63)*2.78;
        float d=length(q)-1.21;
        marks+=line(d,.014)+haze(d,.063)*.32;
        hot+=haze(d,.057)*pow(.5+.5*cos(atan(q.y,q.x)-phase*5.+float(k)*1.13),9.);
      }
    }else if(mode<4.5){
      float c=cos(phase*2.),s=sin(phase*2.);
      vec2 q=mat2(c,s,-s,c)*p;
      for(int k=-1;k<=1;k+=2){
        float dir=float(k);
        vec2 u=vec2(q.x*.68+dir*q.y*.73,(q.y*.68-dir*q.x*.73)*1.58);
        float d=length(u)-1.44;
        marks+=line(d,.012)+haze(d,.053)*.39;
        float orbit=atan(u.y,u.x)-dir*t*1.46;
        hot+=haze(length(vec2(d,sin(orbit))),.128);
      }
    }else{
      float d=r*polygon(a,8.);
      marks=line(d-1.146,.008)+line(d-1.254,.012);
      vec2 q=vec2(abs(p.x),-p.y);
      float u=(q.x+q.y)*.7071;
      float v=abs(q.x-q.y)*.7071;
      float chevron=abs(u+v-1.443)-.045;
      hot=step(v,.257)*(.97*line(chevron,.045)+haze(chevron,.051));
      marks+=line(d-1.33,.012)*step(.61,sin(32.*a-phase*8.));
    }
    float fade=smoothstep(.57,.93,r)*(1.-smoothstep(1.34,1.64,r));
    float sweep=.5+.5*cos(2.*a-phase*4.);
    float ring=line(r-outer,.009)+line(r-outer-.092,.004);
    ring+=line(r-outer-.044,.021)*step(.69,cos(a*88.-phase*4.));
    float glare=haze(r-outer,.071)*(.26+.53*sweep);
    float wave=haze(r-.64-burst*1.2,.049)*bloom;
    float ray=pow(max(0.,cos(21.*a+.9*sin(a*11.)+t*.13)),12.);
    float edge=1.-smoothstep(1.19,1.79,r);
    vec3 stream=mix(hue,accent,sweep*.64);
    vec3 energy=stream*(glare+ring*.81+marks*fade+wave+edge*(.09+.23*ray)+.44*bloom*ray);
    energy+=accent*hot*fade*1.32+vec3(ring*bloom*.8);
    float alpha=max(.74*edge,min(1.,max(energy.r,max(energy.g,energy.b))));
    gl_FragColor=vec4(vec3(.029,.039,.096)*edge+energy*(.76+.24*success),alpha*(1.-smoothstep(1.6,1.78,r)));
  }`;

// A column of narrow shafts stretches out of the selected socket. The
// cone's actual depth lets the card and the particles pass through it.
const beam=/* glsl */`
  ${common}
  void main(){
    float u=coord.x*tau,v=coord.y;
    float column=pow(max(0.,sin(15.*u+sin(7.*u-t*.55))),8.);
    float fine=pow(max(0.,cos(34.*u-t*.61)),20.);
    float falloff=pow(1.-v,2.);
    float spark=pow(max(0.,cos(6.*u-t*1.42)),4.);
    float light=falloff*(.135+.46*column+.28*fine+.24*spark);
    light+=haze(v-.071,.036)*.48+haze(v-.11,.008)*.46;
    light+=haze(v-burst,.086)*bloom*.69;
    light*=1.-smoothstep(.2,.347,v);
    gl_FragColor=vec4(mix(hue,accent,spark),light*(.83+.28*success+bloom));
  }`;
const floor=/* glsl */`
  ${common}
  void main(){
    float r=length(coord),a=atan(coord.y,coord.x);
    float bright=haze(r-.36,.062)+haze(r,.29)*.78;
    float radial=line(r-.531,.021)+line(r-.636,.042)*step(.22,cos(24.*a+t));
    radial+=line(r-.79,.012)+line(r-.86,.022)*step(.5,sin(5.*a-t));
    float wave=haze(r-.38-burst,.055)*bloom;
    vec3 shade=mix(hue,accent,.5+.5*cos(a*3.+t));
    gl_FragColor=vec4(shade,(bright+radial*.88+wave+.18*haze(r,.73))*(.77+bloom));
  }`;

function printedCard(map,uniforms){
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,printFace:{value:map}},toneMapped:false,
    vertexShader:`
      varying vec2 tex;
      varying vec3 side;
      void main(){
        tex=uv;
        side=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D printFace;
      uniform float t,bloom,success;
      uniform vec3 hue,accent;
      varying vec2 tex;
      varying vec3 side;
      void main(){
        vec3 paper=texture2D(printFace,tex).rgb;
        float slide=tex.x*.73+tex.y+1.3-mod(.32*t,4.2);
        float glint=exp(-92.*slide*slide);
        vec3 foil=.5+.5*cos(vec3(.24,2.4,4.28)+tex.y*17.+tex.x*7.-t);
        vec2 d=min(tex,1.-tex)*vec2(.6854,1.);
        float rim=1.-smoothstep(.0,.007,min(d.x,d.y));
        vec3 c=paper+glint*foil*(.049+.051*success)+bloom*(.012+.023*hue);
        c+=rim*hue*.91;
        if(side.z<.5)c=mix(hue,accent,.5+.5*sin(tex.y*20.+t));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  mat.map=map;
  const mesh=new T.Mesh(new T.BoxGeometry(width,height,.036),mat);
  mesh.name='Workshop · card';
  mesh.visible=false;
  return mesh;
}

function pollen(uniforms,eco){
  const n=eco?72:164,seed=[];
  for(let i=0;i<n;i++)seed.push(i/n,i%2,i%3);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(seed,3));
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      uniform float t,success,bloom,burst,mode,px;
      uniform vec3 hue,accent;
      varying vec3 tint;
      varying float glow;
      const float tau=6.2831853;
      void main(){
        float id=position.x;
        float seed=fract(id*157.155);
        float speed=.123+.168*fract(id*57.39);
        float q=fract(id*27.17+speed*t);
        float a=tau*id+.47*t;
        float s=position.y*2.-1.;
        vec3 p;
        if(mode<.5){
          float y=q*3.13-1.6;
          p=vec3(s*(1.243-.31*y*y+.12*cos(5.*y+t)),y,.26*sin(a));
        }else if(mode<1.5){
          float stepId=floor(id*6.);
          float f=stepId*tau/6.-t*.17;
          p=vec3(cos(f),sin(f),0.)*(1.16+.31*q)+vec3(.09*cos(a),.09*sin(a),.32*seed);
        }else if(mode<2.5){
          float spin=tau*position.z/3.+3.6*q-1.3*t;
          p=vec3(cos(spin),sin(spin),.32*sin(spin*2.))*(1.61-.81*q);
        }else if(mode<3.5){
          p=vec3(cos(a)*1.24,(position.z-1.)*.63+.36*sin(a),.65*sin(a));
        }else if(mode<4.5){
          float orbit=3.*a;
          vec2 pos=vec2(1.47*cos(orbit),.94*sin(orbit));
          float yaw=s*.836+.3*t;
          p=vec3(mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*pos,.64*sin(orbit));
        }else{
          float lane=position.z*.09;
          p=vec3(s*(.55+.67*q+lane),.36-1.38*q+lane,.11+.14*seed);
        }
        // One non-looping corona when the player completes a summon.
        if(seed<.34&&bloom>0.){
          float r=(.21+burst*1.92)*(1.+seed);
          p=mix(p,vec3(r*cos(a),r*sin(a),sin(6.*a)*.68),smoothstep(.0,.11,bloom));
        }
        tint=mix(hue,accent,seed);
        // Sparks can fly past the lit edge but keep print fully visible.
        float margin=max(abs(p.x)-.802,abs(p.y)-1.21);
        glow=(.52+.22*success+bloom*.92)*sin(3.14159*q)*smoothstep(-.097,.082,margin);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((.057+.15*seed+bloom*.097)*px/max(.1,-mv.z),2.,63.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float glow;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float d=dot(p,p);
        float flare=max(0.,1.-d)*(.36/(1.+175.*p.x*p.x)+.31/(1.+175.*p.y*p.y));
        float hot=exp(-19.*d);
        gl_FragColor=vec4(tint+.58*hot,glow*(flare+hot+.17*exp(-5.*d)));
      }`
  });
  const points=new T.Points(g,mat);
  points.frustumCulled=false;
  return points;
}

function projector(scene,eco,ready){
  const root=new T.Group();
  root.name='Workshop · light well';
  scene.add(root);
  const u={t:{value:0},mode:{value:-1},success:{value:0},bloom:{value:0},burst:{value:0},
    hue:{value:new T.Color()},accent:{value:new T.Color()},px:{value:1}};
  function surface(geometry,fragmentShader,vertexShader=plane,blending=T.AdditiveBlending){
    const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
      toneMapped:false,blending,vertexShader,fragmentShader});
    const mesh=new T.Mesh(geometry,material);
    root.add(mesh);
    return mesh;
  }
  const lens=new T.Group();
  root.add(lens);
  lens.position.y=1.81;
  lens.rotation.x=-angle;
  const seal=surface(new T.PlaneGeometry(3.59,3.59),halo,plane,T.NormalBlending);
  seal.position.z=-.42;
  seal.renderOrder=1;
  lens.add(seal);
  const socket=surface(new T.PlaneGeometry(2.94,2.94),floor);
  socket.position.y=.117;
  socket.rotation.x=-Math.PI*.5;
  const column=surface(new T.CylinderGeometry(.965,.148,1.95,40,1,true),beam,`
    varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`);
  column.position.y=1.089;
  column.renderOrder=2;
  const sparks=pollen(u,eco);
  sparks.renderOrder=3;
  lens.add(sparks);
  const map=new T.Texture();
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=eco?1:4;
  const card=printedCard(map,u);
  lens.add(card);
  let current,picture,links;
  function change(id,chain){
    if(picture)picture.onload=picture.onerror=null;
    picture=null;
    current=id;
    card.visible=false;
    const art=chain&&getNativeCardReferenceArt(id);
    const src=art?.full?.assetPath||getLocalCardImagePath(id,'small')||art?.small?.assetPath;
    if(!src||!globalThis.Image)return;
    const image=picture=new Image();
    image.onload=()=>{
      if(image!==picture)return;
      // An existing WebGL2 texture has immutable storage dimensions.
      // Club cards can switch between a small print and a full scan.
      if(map.image&&(map.image.width!==image.width||map.image.height!==image.height))map.dispose();
      map.image=image;
      map.needsUpdate=true;
      card.visible=true;
      ready();
    };
    image.src=src;
  }
  return {
    show(focus,elapsed,reduced,px){
      const {bench:{deck,card:id,won},x,z}=focus;
      if(current!==id)change(id,focus.chain);
      if(u.mode.value!==deck){
        u.mode.value=deck;
        u.hue.value.setHex(colors[deck]).convertLinearToSRGB();
        u.accent.value.setHex(highlights[deck]).convertLinearToSRGB();
        root.position.set(x+lane(focus)*socketSpacing,0,z);
        root.rotation.y=swivel(focus);
      }
      const t=reduced?0:elapsed;
      if(focus.chain)links??=chainProjection(lens,eco);
      links?.(focus.bench.links,focus.bench.active,t);
      const burst=won&&!reduced?T.MathUtils.smoothstep(elapsed,0,1.6):1;
      const rise=burst===1?0:Math.sin(burst*Math.PI);
      const pulse=rise*rise;
      u.t.value=t;
      u.px.value=px;
      u.success.value=won?1:0;
      u.bloom.value=pulse;
      u.burst.value=burst;
      card.position.y=.033*Math.sin(t*1.41)+.071*rise;
      card.rotation.y=.108*Math.sin(t*.92)+.366*rise;
      card.rotation.z=.011*Math.sin(t*.85)+.039*rise;
      card.scale.setScalar((won?1.048:.957)+.041*pulse);
      seal.scale.setScalar(1.+pulse*.034);
      column.scale.x=column.scale.z=1.+pulse*.21;
      return colors[deck];
    },
    close(){
      change(null);
      root.removeFromParent();
      root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});
      map.dispose();
    }
  };
}

// A single projection exists only while a workbench is open. The ordinary
// court panels resume their original roles on the very next walking frame.
export function schoolLights(scene,eco,reduced,ready){
  let active,panel;
  return {
    draw(focus,elapsed,px){
      if(!focus){
        if(panel)panel.visible=true;
        panel=null;
        active?.close();
        active=null;
        return;
      }
      active??=projector(scene,eco,ready);
      const title=courtPanel(focus);
      if(panel?.name!==title){
        if(panel)panel.visible=true;
        panel=scene.getObjectByName(title);
        if(panel)panel.visible=false;
      }
      return active.show(focus,elapsed,reduced,px);
    }
  };
}
