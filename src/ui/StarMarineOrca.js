import * as T from 'three';
import { fresnel,relief } from './StarSurfaceResponse.js';
const {clamp,lerp,smoothstep}=T.MathUtils;
const tau=Math.PI*2;
const spacing=.2,mid=14,stations=26;

// All measurements are in metres. The animal faces local +X. The shaft,
// flukes and pectorals share a spine measured along the body, while each
// fin has its own foil section, leading edge and trailing edge.
function cetacean(eco){
  const vertices=[],frames=[],indices=[];
  function point(x,y,z,part,pivot=x){
    vertices.push(x,y,z);
    frames.push(part,mid+pivot/spacing);
  }
  function loft(rows,sectors,steps,vertex,reverse=false){
    const sample=[];
    for(let i=0;i<=(rows.length-1)*steps;i++){
      const index=Math.min(rows.length-2,Math.floor(i/steps)),u=i/steps-index;
      const a=rows[Math.max(0,index-1)],b=rows[index];
      const c=rows[index+1],d=rows[Math.min(rows.length-1,index+2)];
      for(let j=0;j<b.length;j++){
        const k=.5*(c[j]-a[j]),l=.5*(d[j]-b[j]);
        sample[j]=lerp(b[j],c[j],u*u*(3-2*u))+u*(1-u)*(k*(1-u)-l*u);
      }
      for(let j=0;j<sectors;j++){
        const t=tau*j/sectors;
        vertex(sample,Math.cos(t),Math.sin(t));
        if(!i)continue;
        const p=vertices.length/3-1,q=p+(j===sectors-1?1-sectors:1);
        if(reverse)indices.push(p-sectors,p,q-sectors,p,q,q-sectors);
        else indices.push(p-sectors,q-sectors,p,p,q-sectors,q);
      }
    }
  }
  // Each station has its own waterline, height and girth. The melon rises
  // immediately behind a very short beak. Narrow the peduncle laterally
  // but retain the high keel almost to the root of the tail.
  const body=[
    [-2.338,.009,.018,.013],[-2.25,.004,.067,.109],[-2.077,0,.108,.13],
    [-1.882,.014,.154,.122],[-1.614,.025,.201,.133],[-1.268,.037,.254,.186],
    [-.854,.041,.333,.286],[-.568,.037,.426,.372],[-.212,.023,.505,.456],
    [.109,.016,.563,.526],[.468,.012,.592,.551],[.824,.007,.59,.547],
    [1.046,0,.571,.535],[1.271,-.008,.54,.508],[1.482,-.018,.511,.471],
    [1.687,-.023,.455,.423],[1.83,-.042,.4,.367],[1.947,-.063,.311,.291],
    [2.019,-.088,.235,.204],[2.067,-.104,.168,.132],[2.098,-.11,.087,.067],
    [2.105,-.108,.002,.001]
  ];
  loft(body,eco?14:32,eco?1:3,([x,centre,height,width],top,side)=>{
    const jaw=smoothstep(x,1.31,2.081);
    const y=centre+height*top*(1-.116*jaw*Math.min(0,-top));
    const lip=-.097-.047*smoothstep(x,1.431,1.855)+.036*smoothstep(x,1.93,2.144);
    const under=jaw*(1-smoothstep(y,lip-.03,lip+.03));
    const z=width*side*(1-.145*top*jaw-.068*under);
    const hole=Math.exp(-((x-1.339)**2*1250+z*z*1860));
    const eye=Math.exp(-((x-1.662)**2*114+(y-.011)**2*245));
    point(x-.032*under,y-.021*hole*Math.max(0,top),z*(1-.024*eye),0);
  });
  // A recurved dorsal fin. Shift the trailing edge forwards, then let
  // its tip lean back. The root is rounded where it enters the saddle.
  const dorsal=[
    [.401,-.699,.537,.163,.0],[.52,-.601,.441,.112,.0],
    [.698,-.424,.284,.071,.004],[.909,-.344,.093,.047,.015],
    [1.098,-.317,-.068,.031,.023],[1.234,-.336,-.213,.019,.025],
    [1.273,-.341,-.297,.008,.024],[1.278,-.346,-.339,.002,.023]
  ];
  loft(dorsal,eco?8:16,eco?1:3,([y,a,b,r,z],along,side)=>{
    point(lerp(a,b,.5+.5*along),y,z+r*side*(.81+.28*along),1,-.078);
  },true);
  for(const s of [-1,1]){
    const pectoral=[
      [.374,-.183,.523,1.283,.122],[.49,-.231,.443,1.239,.104],
      [.662,-.322,.332,1.157,.081],[.84,-.409,.255,1.044,.064],
      [.989,-.475,.232,.863,.053],[1.104,-.511,.298,.685,.038],
      [1.166,-.511,.404,.548,.02],[1.172,-.506,.465,.485,.005]
    ];
    loft(pectoral,eco?8:14,eco?1:3,([z,y,a,b,r],along,top)=>{
      const x=lerp(a,b,.5+.5*along);
      point(x,y+r*top*(.89+.19*along)+.044*along,s*z,2,.858);
    },s<0);
    // Split horizontal flukes have a small V notch at the centre.
    const fluke=[
      [0,-2.496,-2.071,.074,0],[.123,-2.602,-2.044,.082,-.011],
      [.28,-2.571,-2.077,.072,-.021],[.484,-2.502,-2.148,.059,-.015],
      [.63,-2.474,-2.236,.041,.009],[.756,-2.473,-2.331,.027,.049],
      [.834,-2.476,-2.423,.014,.068],[.866,-2.479,-2.475,.002,.071]
    ];
    loft(fluke,eco?8:14,eco?1:3,([z,a,b,r,y],along,top)=>{
      point(lerp(a,b,.5+.5*along),y+r*top*(.822+.213*along),s*z,3,-2.271);
    },s<0);
    // The true eye lies below and in front of the white patch.
    const pupil=[[-1,.063],[-.66,.742],[0,1],[.66,.742],[1,.062]];
    loft(pupil,eco?6:14,eco?1:2,([y,r],along,side)=>{
      const x=1.662+.044*along*r;
      point(x,.011+.031*y,s*(.414+.024*side*r-.319*(x-1.662)-.006*y),4);
    });
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('section',new T.Float16BufferAttribute(frames.map(T.DataUtils.toHalfFloat),2));
  geo.setIndex(indices);geo.computeVertexNormals();
  // The tail can beat beyond the static sphere even in the air.
  geo.boundingSphere=new T.Sphere(new T.Vector3(),3.08);
  return geo;
}

// Relative to the water surface. The airborne centre of mass follows a
// parabola, with velocity continuous through both crossings. Under water
// the kick and later the drag carry it into and out of the arc.
function submerge(s){
  const u=Math.min(1,(s-.95)/.4);
  return -9.3195*.4*u*(1-u)*(1-u)-1.492*u*u*(3-2*u);
}
const lead=.95,travel=3.74;
const exitPitch=Math.atan(2.07*lead),exitSlope=2.07/(1+(2.07*lead)**2);
export function breach(time,target={}){
  const elapsed=clamp(time,0,8),u=elapsed-3.3,s=Math.abs(u);
  const ahead=u<0?-1:1;
  let x=travel*u,y=4.905*(lead*lead-u*u),z=.55;
  let yaw=.034,pitch=-Math.atan(2.07*u),roll=.371*Math.exp(-3.64*u*u);
  if(s>lead){
    const v=s-lead;
    x=ahead*(travel*lead+travel*.361*(1-Math.exp(-v/.361)));
    y=submerge(s);
    const f=Math.min(1,v/.614);
    pitch=-ahead*(exitPitch*(1-smoothstep(f,0,1))+exitSlope*v*(1-f)**2);
    if(u<0){
      const breath=Math.exp(-((v-1.65)**2)*3.16);
      x=-travel*lead-travel*.157*(1-Math.exp(-v/.157))-.39*smoothstep(v,.18,2.4);
      y+=1.034*breath*smoothstep(v,.4,.89);
      z+=1.074*smoothstep(v,.5,1.68)-.556*smoothstep(v,1.657,2.525);
      pitch+=smoothstep(v,0,.207)*(.063*breath-.161*Math.exp(-((v-.97)**2)*14));
      yaw+=.18*smoothstep(v,.124,1.1)-.489*smoothstep(v,1.107,1.897);
    }else{
      const breath=Math.exp(-((v-2.143)**2)*3.241);
      const turn=smoothstep(v,.063,2.203);
      x-=.701*turn+2.617*Math.max(0,v-1.438)*smoothstep(v,1.438,1.836);
      z-=2.931*turn;
      yaw+=3.124*turn;
      y+=1.011*breath*smoothstep(v,0,.207);
      pitch+=smoothstep(v,0,.207)*(.073*breath-.143*Math.exp(-((v-2.872)**2)*11));
    }
  }
  target.x=x;target.y=y;target.z=z;
  target.yaw=yaw;target.pitch=pitch;target.roll=roll;
  target.flight=1-smoothstep(s,.83,1.1);
  return target;
}
function circuit(t,pose){
  const u=t*tau/15.9;
  const breath=Math.exp(-10.2*(1-Math.cos(u+.535)));
  pose.x=4.389*Math.sin(u);
  pose.z=2.893*Math.cos(u);
  pose.y=-1.518+.119*Math.sin(2.13*t)+1.104*breath;
  pose.yaw=Math.atan2(2.893*Math.sin(u),4.389*Math.cos(u));
  pose.pitch=.032*Math.sin(1.81*t)+.042*breath;
  pose.roll=-.126+.075*Math.cos(u*2);
  pose.flight=0;
}

// Integrate pitch along the spine in both directions from the centre of
// mass. The arc length stays fixed, even during a very deep fluke stroke.
function spine(row,phase,flight){
  for(let i=0;i<stations;i++){
    const x=(i-mid)*spacing;
    const amplitude=smoothstep(-x,.016,2.34);
    const beat=Math.sin(phase+x*2.15);
    const dive=lerp(.39*beat,.343,flight);
    const angle=dive*amplitude+.062*Math.sin(phase*.72+x)*Math.max(0,-x);
    const n=i*4;
    row[n+2]=Math.cos(angle);
    row[n+3]=Math.sin(angle);
  }
  for(const s of [-1,1]){
    for(let i=mid+s;i>=0&&i<stations;i+=s){
      const n=i*4,p=n-s*4;
      row[n]=row[p]+s*spacing*.5*(row[p+2]+row[n+2]);
      row[n+1]=row[p+1]+s*spacing*.5*(row[p+3]+row[n+3]);
    }
  }
}

// Spray is emitted at the time of separation, not at the current position
// of the animal. Sample the identical articulated frame for the droplet.
const rotation=new T.Euler(0,0,0,'YZX'),path=new Float32Array(4*stations),location={};
export function sprayOrigin(t,part,target,side=1){
  const {x,y,z,roll,yaw,pitch,flight}=breach(t,location);
  const phase=t*4.391-.286,stroke=Math.sin(phase);
  if(part==='tail'){
    spine(path,phase,flight);
    const n=(mid-11)*4;
    const along=-.227,up=.057-.032*stroke;
    target.set(path[n]+along*path[n+2]-up*path[n+3],path[n+1]+along*path[n+3]+up*path[n+2],side*.753);
  }else if(part==='flipper'){
    const a=side*(.123*stroke+.156*flight);
    target.set(.441,-.201-.305*Math.cos(a)-side*.784*Math.sin(a),
      side*(.385+.784*Math.cos(a))-.305*Math.sin(a));
  }else if(part==='back')target.set(.442,.523,.278*side);
  else target.set(1.34,.523,0);
  target.applyEuler(rotation.set(roll,yaw,pitch));
  target.x+=x;target.y+=y;target.z+=z;
  return target;
}

const vertex=`
  uniform vec4 spine[${stations}];
  uniform vec2 fold;
  attribute vec2 section;
  varying vec3 local,world,n;
  flat varying float part;
  void main(){
    int j=clamp(int(section.y),0,${stations-2});
    vec4 axis=mix(spine[j],spine[j+1],fract(section.y));
    vec3 p=position,N=normal;
    local=p;part=section.x;
    float x=(section.y-${mid}.0)*${spacing};
    p.x-=x;
    if(part==2.){
      float a=fold.x*smoothstep(.35,1.24,abs(p.z))*sign(p.z);
      mat2 swing=mat2(cos(a),sin(a),-sin(a),cos(a));
      float side=sign(p.z);
      p.yz=swing*(p.yz-vec2(-.2,.385*side))+vec2(-.2,.385*side);
      N.yz=swing*N.yz;
    }
    if(part==3.)p.y+=p.z*p.z*fold.y;
    mat2 turn=mat2(axis.z,axis.w,-axis.w,axis.z);
    p.xy=turn*p.xy+axis.xy;
    N.xy=turn*N.xy;
    n=mat3(modelMatrix)*N;
    world=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

const fragment=`
  ${fresnel}
  #ifndef ECO
    ${relief}
  #endif
  uniform float seconds,night,surface;
  varying vec3 local,world,n;
  flat varying float part;

  float fill(float d,float softness){
    float aa=.59*fwidth(d)+softness;
    return 1.-smoothstep(-aa,aa,d);
  }
  float ellipse(vec2 p,vec2 size,float softness){
    return fill(length(p/size)-1.,softness);
  }
  float mouth(float x){
    return -.097-.047*smoothstep(1.431,1.855,x)+.036*smoothstep(1.93,2.144,x);
  }
  // The white lower jaw continues down the ventral surface and rises
  // into a sweeping flank patch. Keep both markings fixed to the skin.
  vec3 hide(vec3 p){
    vec3 back=vec3(.008,.015,.029);
    vec3 white=vec3(.887,.914,.934);
    float x=p.x,y=p.y,side=abs(p.z);
    if(part==0.){
      float lip=mouth(x);
      float line=mix(-.446+.174*smoothstep(.024,.988,-x),lip-.012,smoothstep(.898,1.523,x));
      // The white side brush wraps down past the rear of the rib cage
      // until it meets the belly. A black tongue divides it near the tail.
      float high=.071-.497*smoothstep(-1.39,.175,x)-.109*(1.-smoothstep(-1.58,-1.211,x));
      float low=.071-.749*smoothstep(-1.53,-.13,x);
      float brush=mix(high,line,smoothstep(-.267,.236,x));
      float stroke=fill(y-brush,.005)*fill(low-y,.006);
      float chin=max(fill(y-line,.006),stroke);
      vec2 marking=vec2(x-1.367,y-.123+.222*(x-1.367));
      marking.y*=1.-.927*marking.x;
      marking.y+=.0047*sin(23.1*marking.x);
      float mask=ellipse(marking,vec2(.211,.089),.021);
      float steel=ellipse(vec2(x+.703,y-.327-.287*(x+.703)),vec2(.315,.131),.18);
      steel*=1.-ellipse(vec2(x+.903,y-.203-.171*(x+.91)),vec2(.182,.072),.246);
      vec3 shade=mix(back,vec3(.156,.209,.257),.87*steel);
      shade=mix(shade,white,max(mask,chin));
      float slit=fill(abs(y-lip)-.013,.003)*smoothstep(1.433,1.699,x);
      shade=mix(shade,vec3(.004,.003,.008),slit);
      float crease=ellipse(vec2(x-1.662,y-.011),vec2(.077,.037),.379);
      shade*=1.-.416*crease;
      float nostril=ellipse(vec2(x-1.339-.086*side,p.z),vec2(.019,.051),.081);
      shade=mix(shade,vec3(.002,.003,.006),nostril*smoothstep(.44,.49,y));
      return shade;
    }
    if(part==4.){
      float pupil=ellipse((p.xy-vec2(1.662,.011)),vec2(.024,.022),.05);
      return mix(vec3(.067,.041,.018),vec3(.002,.002,.003),pupil);
    }
    if(part==3.){
      float pale=fill(y+.024-.086*side*side,.007);
      float edge=fill(-x-2.535+.148*side,.009)*smoothstep(-2.482,-2.36,x+side*.133);
      return mix(back,white,.84*pale*edge*(1.-smoothstep(.72,.86,side)));
    }
    return back;
  }

  void main(){
    vec3 eye=normalize(cameraPosition-world);
    vec3 N=normalize(n+vec3(.00001));
    if(dot(N,eye)<0.)N=-N;
    float above=smoothstep(-.031,.03,world.y-surface);
    vec3 sun=normalize(vec3(-.278,.828,.536));
    vec3 light=mix(vec3(1.,.945,.862),vec3(.571,.764,1.),night);
    // Skin stretched between the spine and pectoral fins. Long shallow
    // grooves break up the reflection while the water film slides over it.
    float rough=.297;
    #ifndef ECO
      vec2 uv=part==2.||part==3.?local.xz:local.xy;
      if(part==0.)uv.y=.521*atan(local.y,abs(local.z)+.0001);
      vec2 phase=uv*vec2(71.,172.);
      phase.y+=.74*sin(phase.x*.285);
      float detail=surfaceFilter(fwidth(phase));
      vec3 tangent=surfaceAxis(N,dFdx(world),dFdy(world),vec2(dFdx(uv.x),dFdy(uv.x)));
      vec2 scale=uv*vec2(30.,19.)+vec2(.247,seconds*1.76);
      vec2 cell=floor(scale);
      float seed=fract(sin(dot(cell,vec2(12.37,61.93)))*3654.951);
      vec2 delta=fract(scale)-.5+.244*sin(seed*vec2(16.67,25.79));
      float film=ellipse(delta,vec2(.069,.103),.116);
      film*=smoothstep(.393,.79,seed)*(1.-smoothstep(.055,.242,length(fwidth(scale))))*above;
      float grain=sin(phase.x+cos(.649*phase.y))*cos(phase.y);
      float slick=.5+.5*sin(6.39*uv.y+.47*sin(11.*uv.x)+seconds*.783);
      rough=clamp(.318+.023*grain*detail-.064*above*slick-.134*film,.126,.461);
      vec2 slope=vec2(.0057*grain,.0061*sin(phase.y))*detail+film*delta*1.29;
      N=surfaceNormal(N,tangent,slope);
    #endif
    vec3 R=reflect(-eye,N);
    float rim=1.-max(0.,dot(N,eye));
    float spec=pow(max(0.,dot(R,sun)),12.4/(rough*rough));
    float soft=pow(max(0.,dot(R,sun)),9.);
    float blue=.5+.5*N.y;
    float key=clamp(dot(N,sun)*.69+.38,.0,1.);
    vec3 paint=hide(local);
    vec3 base=paint*(vec3(.311,.426,.598)+light*(.27*blue+.49*key));
    float fresnel=.131*rim*rim+.351*surfaceFresnel(1.-rim,.043);
    vec3 reflected=mix(vec3(.077,.438,.621),vec3(.451,.704,.955),smoothstep(-.02,.37,R.y));
    float sky=1.-smoothstep(.03,.143,abs(R.y-.41+.107*R.x));
    base=mix(base,reflected*(1.+sky*.44),fresnel);
    float streak=1.-smoothstep(.003,.039,abs(R.y-.547+.059*R.x));
    base+=light*(.071*soft+(.848-1.23*rough)*spec+.034*sky*max(.0,N.y)+.032*streak);
    base+=vec3(.021,.054,.084)*pow(rim,2.);
    if(part==0.){
      vec2 lid=local.xy-vec2(1.662,.011);
      float eyelid=ellipse(lid,vec2(.073,.037),.041)-ellipse(lid,vec2(.064,.031),.041);
      base+=.046*eyelid*max(0.,-lid.y*28.);
      float seam=local.y-mouth(local.x);
      base+=.062*fill(abs(seam+.019)-.002,.002)*smoothstep(1.557,1.918,local.x);
      base*=1.-.617*fill(abs(seam)-.008,.003)*smoothstep(1.47,1.694,local.x);
    }else if(part==4.)base+=1.48*ellipse(local.xy-vec2(1.671,.022),vec2(.008,.006),.09);
    #ifndef ECO
      base+=vec3(.257,.401,.729)*film*(.171+.513*max(0.,R.y));
    #endif
    // Caustics attenuate with depth. A thin wet rim follows the waterline
    // over the moving body even when the tank surface is viewed edge-on.
    vec2 p=world.xz+world.y*vec2(.32,.27);
    float t=seconds*1.35;
    float caustic=sin(5.*p.x+t+sin(7.81*p.y))+.69*sin(7.*p.y-1.24*t+cos(3.*p.x));
    float focus=1.-smoothstep(.013,.218,abs(caustic));
    float depth=max(.0,surface-world.y);
    vec3 water=base*vec3(.55,.875,.94)+vec3(.006,.078,.115)*(.52+.3*depth);
    water+=vec3(.019,.065,.063)*focus*blue;
    vec3 col=mix(water,base,above);
    col+=vec3(.56,.789,.806)*fill(abs(world.y-surface)-.014,.008);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function orca(root,eco,pool){
  const row=new Float32Array(4*stations),pose={};
  const uniforms={
    seconds:{value:0},night:{value:0},surface:{value:pool.surface},
    spine:{value:row},fold:{value:new T.Vector2()}
  };
  const mesh=new T.Mesh(cetacean(eco),new T.ShaderMaterial({uniforms,defines:{ECO:eco},
    side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment}));
  mesh.name='Orque';
  root.add(mesh);
  return (time,show,night)=>{
    const t=show??time;
    if(show===null)circuit(t,pose);
    else breach(show,pose);
    mesh.position.set(pool.x+pose.x,pool.surface+pose.y,pool.z+pose.z);
    mesh.rotation.set(pose.roll,pose.yaw,pose.pitch,'YZX');
    uniforms.seconds.value=t;
    uniforms.night.value=night;
    const phase=t*4.391-.286;
    const stroke=Math.sin(phase);
    spine(row,phase,pose.flight);
    uniforms.fold.value.set(.123*stroke+.156*pose.flight,-.051*stroke);
    return mesh;
  };
}
