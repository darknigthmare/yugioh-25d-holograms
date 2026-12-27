import * as T from 'three';
import { docks } from '../content/StarWalkways.js';
import { crossingPose,taxiPoses } from '../content/StarFerries.js';

const sides=[-1,1], brass=0xf5bd68, pearl=0xffefcf, navy=0x172b47, teal=0x217e85;
const wood=0xb36a45,red=0xe35237,glass=0x63b9ca,amber=0xffdc83;
const water=-1.24;
const lamps=[[-1.472,2.74,.35,0xff4841],[1.472,2.74,.35,0x71ffd2],[0,4.24,-.99,amber],
  [-.52,1.43,4.09,pearl],[.52,1.43,4.09,pearl]];

// Pack sRGB and surface type into four bytes and index the quads so the
// near and far fleets stay compact. Round handrails share ring vertices.
function launch(near){
  const pos=[],rgb=[],normal=[],indices=[];
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
  const paint=0,metal=1,window=2,lamp=3,flag=4,teak=5,polished=6,post=7;
  function vertex(v,shade,surface,direction){
    pos.push(...v);
    rgb.push(shade>>16,(shade>>8)&255,shade&255,surface);
    normal.push(Math.round(direction.x*127),Math.round(direction.y*127),Math.round(direction.z*127));
  }
  function face(p,q,r,s,shade,surface=paint){
    const i=pos.length/3;
    a.fromArray(p);
    b.fromArray(q).sub(a);
    n.fromArray(r).sub(a).cross(b).normalize();
    for(const v of (s?[p,q,r,s]:[p,q,r]))vertex(v,shade,surface,n);
    indices.push(i,i+1,i+2);
    if(s)indices.push(i,i+2,i+3);
  }
  function block(x,y,z,w,h,d,c,finish){
    const corner=(a,b,f)=>[x+w*a*.5,y+h*b*.5,z+d*f*.5];
    for(const s of sides){
      face(corner(s,-1,-1),corner(s,1,-1),corner(s,1,1),corner(s,-1,1),c,finish);
      face(corner(-1,-1,s),corner(1,-1,s),corner(1,1,s),corner(-1,1,s),c,finish);
      face(corner(-1,s,-1),corner(-1,s,1),corner(1,s,1),corner(1,s,-1),c,finish);
    }
  }
  // An open square tube for handrails, stanchions and rigging.
  function rail(p,q,r,shade=brass){
    const dir=new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize();
    const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.9?a.set(1,0,0):a.set(0,1,0)).setLength(r);
    const v=new T.Vector3().crossVectors(dir,u);
    const at=(base,k)=>base.map((t,i)=>t+[u,v][k%2].getComponent(i)*(k%4<2?1:-1));
    for(let i=0;i<4;i++)face(at(p,i),at(q,i),at(q,i+1),at(p,i+1),shade,metal);
  }
  // Sweep one continuous pipe around the bend, bisecting the tangent at
  // each station. This keeps the mitres closed even from the pilot's seat.
  function pipe(path,r,color,finish,count){
    const points=path.map(p=>new T.Vector3().fromArray(p));
    const axis=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3();
    for(let i=0;i<points.length;i++){
      const start=pos.length/3;
      axis.subVectors(points[i+1]||points[i],points[i-1]||points[i]).normalize();
      side.crossVectors(axis,Math.abs(axis.y)>.9?a.set(1,0,0):a.set(0,1,0)).normalize();
      up.crossVectors(axis,side);
      for(let j=0;j<count;j++){
        const t=2*Math.PI*j/count;
        n.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(up,Math.sin(t));
        vertex(point.copy(points[i]).addScaledVector(n,r).toArray(),color,finish,n);
        const p=start+j,q=start+(j+1)%count;
        if(i)indices.push(p-count,q-count,p,p,q-count,q);
      }
    }
  }
  function star(point,r,color){
    function edge(i){
      const theta=i*Math.PI/5,l=i%2?r*.46:r;
      return point(l*Math.sin(theta),l*Math.cos(theta));
    }
    for(let i=0;i<10;i++)face(point(0,0),edge(i),edge(i+1),null,color,lamp);
  }

  // Local +Z points forward. The lower chine draws in under the rubbing
  // strake. Sheer rises at the bow and the stem cuts back below the water.
  const stations=[[-4.7,1.03],[-4.39,1.32],[-3.72,1.54],[-2.65,1.58],[-1.2,1.6],
    [.24,1.59],[1.35,1.53],[2.25,1.41],[3.22,1.14],[4.09,.77],[4.67,.42],[5.16,.037]];
  const path=near?stations:[0,2,6,9,11].map(i=>stations[i]);
  const hull=near?
    [[.61,-.87],[.87,.071,navy],[.94,.27,teal],[.947,.33,brass,metal],
      [.99,.651,navy],[1,.803,pearl],[1.011,.86,brass,metal],[1,.931,teal],[.97,.991,pearl],[0,.991,wood,teak]]:
    [[.61,-.87],[.92,.31,navy],[1,.68,teal],[1,.99,pearl],[0,.99,wood]];
  for(const s of sides){
    const at=(i,r,h)=>{
      const [z,w]=path[i];
      const lift=.021*Math.max(0,z-.38)**2+.006*Math.min(z,0)**2;
      return [s*r*w,h+lift*Math.min(1,h+.87),z-.23*Math.max(0,z-4)*(1-h)];
    };
    for(let j=1;j<hull.length;j++){
      const [w,y]=hull[j-1],[r,h,tone,finish]=hull[j];
      for(let i=1;i<path.length;i++){
        face(at(i,w,y),at(i-1,w,y),at(i-1,r,h),at(i,r,h),tone,finish);
      }
      if(s>0&&r)for(const edge of [0,path.length-1]){
        face(at(edge,-w,y),at(edge,w,y),at(edge,r,h),at(edge,-r,h),tone,finish);
      }
    }
    if(!near)continue;
    for(let i=1;i<=8;i++){
      const low=at(i,.967,.99);
      const high=at(i,.967,1.53);
      if(i!==4){
        rail(at(i-1,.967,1.53),high,.044);
        rail(at(i-1,.967,1.242),at(i,.967,1.242),.023,pearl);
      }
      rail(low,high,.049,navy);
    }
    const fore=h=>[8,9,10,11].map(i=>at(i,.967,h));
    pipe(fore(1.53),.047,brass,polished,8);
    pipe(fore(1.242),.016,0xd4e3ed,polished,4);
    for(const i of [9,10])pipe([at(i,.967,.99),at(i,.967,1.53)],.039,navy,post,8);
    for(let i=3;i<8;i++){
      const point=(k,h)=>{
        const q=at(i-1,.998,h);
        return at(i,.998,h).map((v,j)=>T.MathUtils.lerp(v,q[j],k));
      };
      face(point(.31,.444),point(.69,.444),point(.69,.597),point(.31,.597),amber,lamp);
    }
    for(const z of [-3.91,-2.01]){
      block(s*.769,1.231,z,.775,.375,.464,navy);
      block(s*.769,1.451,z,.841,.127,.541,pearl);
      block(s*.769,1.606,z-.218,.862,.388,.133,teal);
      block(s*.769,1.812,z-.218,.875,.054,.143,brass,metal);
    }
    // Two mooring cleats and a pair of brass lamp stands.
    block(.78*s,1.219,2.864,.116,.193,.18,navy);
    block(.78*s,1.328,2.864,.149,.061,.477,brass,metal);
    const light=(k,h,r)=>[s*.52+Math.sin(k*Math.PI/3)*r,h,4.09+Math.cos(k*Math.PI/3)*r];
    for(let k=0;k<6;k++){
      const band=(l,w,h,d,c,f)=>face(light(k,l,w),light(k+1,l,w),light(k+1,h,d),light(k,h,d),c,f);
      band(1.255,.115,1.377,.08,brass,polished);
      band(1.377,.08,1.481,.08,pearl,lamp);
      band(1.481,.094,1.505,.094,navy,metal);
      face(light(k,1.505,.094),light(k+1,1.505,.094),light(k,1.548,0),null,brass,metal);
    }
  }
  if(near){
    for(const h of [1.35,1.65])rail([-1.01,h,-4.7],[1.01,h,-4.7],.041);
    for(const x of [-1,0,1])rail([x,1.11,-4.7],[x,1.66,-4.7],.04,navy);
    // Lifebuoy on the transom, alternating cork and linen wraps.
    const buoy=(i,r)=>[r*Math.sin(i*Math.PI/8),1.2+r*Math.cos(i*Math.PI/8),-4.757];
    for(let i=0;i<16;i++){
      face(buoy(i,.364),buoy(i+1,.364),buoy(i+1,.204),buoy(i,.204),i%4?red:pearl);
    }
    // The stem rakes outwards above the waterline. The brass shoe closes
    // both pipes, with a matching enamel rosette on its inner face.
    pipe([[0,1.42,5.147],[0,2.014,5.302]],.082,navy,post,8);
    const stone=[0x17849c,0x39b6bd,0x54f0e2,0xa9fff4,0x68ebea,0x41b6d6,
      0x238da5,0x1d6e94,0x204c77,0x116487,0x188399,0x38b8c2];
    const cap=(k,r,y)=>[r*Math.sin(k*Math.PI/4),y,5.285+r*Math.cos(k*Math.PI/4)];
    for(let k=0;k<8;k++){
      face(cap(k,.104,1.971),cap(k+1,.104,1.971),cap(k+1,.104,2.047),cap(k,.104,2.047),brass,metal);
      face(cap(k,.104,2.047),cap(k+1,.104,2.047),[0,2.075,5.302],null,brass,metal);
    }
    const dial=(t,r,d)=>[r*Math.sin(t),1.85+r*Math.cos(t),d];
    const rim=(k,r,d)=>dial(k*Math.PI/6,r,d);
    const back=k=>rim(k,.165,5.235);
    for(let k=0;k<12;k++){
      if(k>0&&k<11)face(back(0),back(k),back(k+1),null,navy);
      face(back(k),back(k+1),rim(k+1,.161,5.115),rim(k,.161,5.115),brass,metal);
      face(rim(k,.161,5.115),rim(k+1,.161,5.115),rim(k+1,.139,5.093),rim(k,.139,5.093),brass,metal);
      face(rim(k,.139,5.093),rim(k+1,.139,5.093),rim(k+1,.128,5.093),rim(k,.128,5.093),pearl,lamp);
      face(rim(k,.128,5.093),rim(k+1,.128,5.093),[0,1.85,5.093],null,navy);
      face(rim(k,.035,5.077),rim(k+1,.035,5.077),[0,1.85,5.05],null,stone[k],lamp);
    }
    const edge=j=>dial(j*Math.PI/5,j%2?.05:.114,5.086);
    for(let i=0;i<10;i++){
      face([0,1.85,5.076],edge(i),edge(i+1),null,i%2?0xe19034:0xffe98e,lamp);
    }
  }

  // A glazed saloon with a raked windscreen and gold roof moulding.
  // Footprint coordinates describe the starboard half from stern to stem.
  const cabin=[ [0,-1.47],[.896,-1.47],[1.34,-1.101],[1.34,1.51],[.92,2.184],[0,2.37] ];
  const rings=near?[[1,.93],[1,1.48,pearl],[1.016,1.57,teal],[1,1.7,brass,metal],
    [.914,2.553,navy],[1.089,2.63,pearl],[1.076,2.79,teal],[1.015,2.863,brass,metal],
    [.91,2.939,teal],[0,2.979,teal]]:
    [[1,.93],[1,1.7,pearl],[.921,2.56,glass,window],[1.06,2.78,teal],[0,2.97,teal]];
  for(const s of sides){
    const corner=(i,t,r,h)=>{
      const [x,z]=cabin[i], [u,v]=cabin[i+1];
      return [s*(x+(u-x)*t)*r,h,(z+(v-z)*t)*r];
    };
    for(let i=0;i<5;i++){
      for(let j=1;j<rings.length;j++){
        const [w,y]=rings[j-1], [r,h,c,f]=rings[j];
        const p=corner(i,0,w,y),q=corner(i,1,w,y);
        if(r)face(p,q,corner(i,1,r,h),corner(i,0,r,h),c,f);
        else face(p,q,[0,h,0],null,c,f);
      }
      if(!near)continue;
      const n=i===2?3:1;
      for(let j=0;j<n;j++){
        const start=(j+.058)/n,end=(j+.942)/n;
        const tint=i===0||i===2&&j===0?amber:glass;
        face(corner(i,start,1.002,1.769),corner(i,end,1.002,1.769),
          corner(i,end,.93,2.48),corner(i,start,.93,2.48),tint,window);
        rail(corner(i,j/n,1.008,1.674),corner(i,j/n,.925,2.55),.038,pearl);
      }
    }
    if(!near)continue;
    // A readable four-letter brass inlay on each sheer panel. Use a
    // mirrored baseline for the opposite side so both signs read DUEL.
    const sign=(u,v)=>[s*1.629,1.281+v,.216-s*u];
    block(s*1.602,1.313,.216,.041,.508,1.94,brass,metal);
    face(sign(-.923,-.184),sign(.923,-.184),sign(.923,.249),sign(-.923,.249),navy);
    const letters=[[0,1,4,6],[1,2,4,5,6],[0,1,3,4,6],[1,4,6]];
    const bars=[[0,2,.8,.29],[0,1,.171,1],[.64,1,.17,1],[0,1,.8,.27],[0,0,.171,1],[.64,0,.17,1],[0,0,.8,.29]];
    const at=(a,b)=>{const p=sign(a,b);p[0]+=s*.009;return p;};
    letters.forEach((letter,j)=>{
      for(const index of letter){
        const [x,y,w,h]=bars[index],u=.353*j-.65+x*.323,v=y*.151-.124;
        const end=u+(j===0&&w===.8?.17:w*.323);
        face(at(u,v),at(end,v),at(end,v+h*.151),at(u,v+h*.151),amber,lamp);
      }
    });
    face(at(-.48,.222),at(-.398,.147),at(-.451,.127),at(-.498,.178),amber,lamp);
    face(at(-.398,.147),at(-.398,-.047),at(-.451,-.023),at(-.451,.127),amber,lamp);
    face(at(-.398,-.047),at(-.48,-.124),at(-.498,-.08),at(-.451,-.023),amber,lamp);
    for(const off of sides)star((u,v)=>[s*1.643,1.303+v,.216+off*.773+u],.114,pearl);
    rail([s*.79,2.915,-.72],[s*.79,2.94,1.48],.042,pearl);
    for(const z of [-.49,1.31])rail([s*.79,2.85,z],[s*.79,3.145,z],.042,brass);
    rail([s*.79,3.145,-.49],[s*.79,3.145,1.31],.037,brass);
  }

  // Ridge, roof crest, radar mast and a small pennant. The pole faces
  // the stern so it stays clear of the helmsman's sightline.
  block(0,3.545,-.99,.094,1.218,.09,navy);
  block(0,3.659,-.99,1.04,.083,.086,pearl);
  if(near){
    block(0,3.025,-.91,.413,.225,.516,pearl);
    block(0,3.183,-.93,.305,.106,.363,brass,metal);
    star((u,v)=>[u,2.987,.439+v],.73,pearl);
    star((u,v)=>[u,2.993,.439+v],.478,amber);
    for(let j=0;j<7;j++){
      const flagPoint=(k,lower)=>[.06*Math.sin(k*1.33),4.063-.084*k-(lower?.486-.02*k:0),-.99-.218*k];
      face(flagPoint(j,false),flagPoint(j+1,false),flagPoint(j+1,true),flagPoint(j,true),
        j<2?amber:j===2?pearl:red,flag);
    }
    for(const [x,y,z,tint] of lamps)if(z<4)block(x,y,z,.152,.162,.132,tint,lamp);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(normal,3,true));
  g.setAttribute('finish',new T.Uint8BufferAttribute(rgb,4,false));
  g.setIndex(indices);
  return g;
}

// Inlays and woodwork use metres in the vessel's own frame. They lie on
// the sloping deck even as it rolls, with no decals, samplers or z-fighting.
const brightwork=/* glsl */`
  float strip(float v,float width,float aa){
    return 1.-smoothstep(width-aa,width+aa,abs(v));
  }
  vec3 compass(vec3 base,vec2 p,vec3 gold,float aa){
    if(abs(p.y)>.28||abs(p.x)>.28)return base;
    vec3 ivory=vec3(1.,.945,.768),blue=vec3(.044,.144,.231);
    float r=length(p);
    vec2 d=abs(p),q=vec2(max(d.x,d.y),min(d.x,d.y));
    vec3 disk=mix(blue,gold,strip(r-.259,.012,aa)+strip(r-.203,.0032,aa));
    if(r>.209&&r<.245){
      float angle=atan(q.y,q.x);
      float tick=abs(sin(16.*angle)),minor=step(.5,abs(sin(8.*angle)));
      disk=mix(disk,ivory,strip(tick,.168-.046*minor,aa*56.)*step(.214+.012*minor,r));
    }
    float h=(q.x+q.y)*.7071+3.46*(q.x-q.y);
    disk=mix(disk,p.x*p.y>0.?ivory:gold,1.-smoothstep(.172-aa,.172+aa,h));
    float spoke=q.x+3.57*q.y;
    vec3 facet=mix(gold*.71,ivory,step(0.,p.x*p.y*(d.x-d.y)));
    disk=mix(disk,facet,1.-smoothstep(.233-aa,.233+aa,spoke));
    disk=mix(disk,gold,1.-smoothstep(.04-aa,.04+aa,r));
    vec3 cabochon=mix(vec3(.017,.28,.351),vec3(.29,.91,.816),clamp(.45+36.*p.y-17.*p.x,.0,1.));
    disk=mix(disk,cabochon,1.-smoothstep(.024-aa,.024+aa,r));
    return mix(base,disk,1.-smoothstep(.271-aa,.271+aa,r));
  }
  vec3 decking(vec3 paint,vec2 p){
    float aa=clamp(.48*max(fwidth(p.x),fwidth(p.y)),.00045,.009);
    float plank=floor(p.x/.139+.5);
    float joint=p.x-.139*plank;
    float tone=fract(plank*.618034+.19);
    float end=fract(.52*p.y+.4*plank+.5)-.5;
    float grain=p.x*347.+tone*17.+sin(p.y*8.+p.x*31.)*.82;
    float fiber=sin(grain)+.6*sin(grain*1.73+.86*sin(p.y*5.));
    vec3 clean=paint*(1.07+.24*tone+.061*fiber*(1.-smoothstep(.002,.006,aa)));
    clean+=vec3(.071,.047,.029);
    float seam=min(.0695-abs(joint),abs(end)*1.92);
    vec3 colour=clean*(1.-.73*strip(seam,.0027,aa)+.14*strip(seam-.005,.002,aa));
    if(p.y<3.22)return colour;
    // Interpolate the plank margin between the last three hull stations.
    float side=p.y<4.09?1.14-.4253*(p.y-3.22):
      p.y<4.67?.77-.60345*(p.y-4.09):.42-.7816*(p.y-4.67);
    float edge=side*.97-abs(p.x);
    vec3 gold=vec3(1.,.753,.36)*mix(1.,.71,night);
    vec3 ink=vec3(.047,.14,.208);
    colour=mix(colour,ink,1.-smoothstep(.09-aa,.09+aa,edge));
    colour=mix(colour,gold,strip(edge-.069,.007,aa)+strip(edge-.02,.004,aa));
    float rivet=length(vec2(edge-.045,.228*(fract(p.y/.228+.5)-.5)));
    colour=mix(colour,gold,strip(rivet,.008,aa));
    colour*=.75+.25*smoothstep(.04,.19,edge);
    // Keep the hub above the pilot's controls as the launch pitches.
    return compass(colour,(p-vec2(0.,4.804))*1.63,gold,aa*1.63);
  }
  vec3 fittings(vec3 paint,vec3 point,bool post){
    vec3 reflected=reflect(normalize(ray),normalize(radial));
    float h=reflected.y;
    float gleam=1.-smoothstep(.0,.13,abs(h-.09));
    float light=smoothstep(-.11,.02,h)*.47+.40*gleam+.35*smoothstep(.49,.96,h);
    vec3 gold=vec3(1.,.737,.342)*mix(1.,.83,night);
    vec3 body=paint;
    if(post){
      float y=point.y-.991-.021*(point.z-.38)*(point.z-.38);
      float collar=min(min(abs(y-.061),max(.0,.51-y)),abs(y-.24));
      body=mix(vec3(.036,.122,.221)+.085*light,gold,strip(collar,.026,.004)+strip(collar-.043,.005,.004));
    }
    float shine=pow(max(0.,dot(reflected,normalize(vec3(.4,.96,-.27)))),37.);
    return body*(.42+.96*light)+vec3(1.,.946,.76)*(.105*gleam+.65*shine);
  }
`;

function boatMaterial(){
  return new T.ShaderMaterial({
    side:T.DoubleSide,toneMapped:false,
    uniforms:{night:{value:0},time:{value:0}},
    vertexShader:`
    attribute vec4 finish;
    uniform float night,time;
    varying vec3 pigment,radial,ray;
    varying vec4 local;
    void main(){
      vec3 p=position;
      if(finish.w>3.5&&finish.w<4.5){
        float across=max(0.,-.99-p.z);
        p.xy+=vec2(.128,.067)*across*sin(12.*time+4.5*across);
      }
      vec4 v=instanceMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*modelViewMatrix*v;
      vec3 n=normalize(mat3(instanceMatrix)*normal);
      vec3 eye=normalize(cameraPosition-v.xyz);
      radial=n;
      ray=v.xyz-cameraPosition;
      local=vec4(p,finish.w);
      vec3 sun=normalize(vec3(.4,.96,-.27));
      float diffuse=.57+.38*abs(dot(n,sun));
      vec3 tint=mix(vec3(1.,.98,.93),vec3(.57,.71,.99),night);
      vec3 paint=finish.xyz/255.;
      float spec=pow(abs(dot(n,normalize(sun+eye))),24.);
      pigment=paint*tint*diffuse;
      if(finish.w>5.5)pigment=paint*mix(vec3(1.),vec3(.76,.87,1.),night);
      if(finish.w>.5&&finish.w<1.5) pigment+=vec3(.7,.57,.33)*spec;
      if(finish.w>1.5&&finish.w<2.5){
        float sky=smoothstep(1.76,2.48,p.y);
        pigment=mix(paint*(.36+.7*sky),vec3(1.,.75,.34),night*(.98-.43*sky));
        pigment+=vec3(.27,.44,.47)*pow(max(0.,1.-abs(dot(eye,n))),2.);
      }
      if(finish.w>2.5&&finish.w<3.5) pigment=paint;
      float mist=smoothstep(37.,142.,distance(cameraPosition,v.xyz));
      pigment=mix(pigment,mix(vec3(.59,.62,.74),vec3(.16,.18,.35),night),mist*.91);
    }`,
    fragmentShader:`
      uniform float night;
      varying vec3 pigment,radial,ray;
      varying vec4 local;
      ${brightwork}
      void main(){
        vec3 result=pigment;
        if(local.w>4.5&&gl_FragCoord.w>.057){
          vec3 detail=local.w<5.5?decking(pigment,local.xz):fittings(pigment,local.xyz,local.w>6.5);
          result=mix(result,detail,smoothstep(.057,.118,gl_FragCoord.w));
        }
        gl_FragColor=vec4(result,1.);
      }`
  });
}

// Water, spray and the lamp halos share a single transparent draw. The
// wave ribbons are anchored at the waterline even when the hull rolls.
function sternWake(){
  const pos=[],uv=[],rgb=[],index=[];
  const g=new T.BufferGeometry();
  function quad(x,y,z,kind,seed,colour){
    const i=pos.length/3;
    for(const s of sides)for(const d of sides){
      pos.push(x,y,z);
      uv.push(s,kind===0?-1+2*(seed+.5+.5*d)/12:d,kind,seed);
      rgb.push(colour>>16,(colour>>8)&255,colour&255);
    }
    index.push(i,i+1,i+2,i+1,i+2,i+3);
  }
  for(let i=0;i<12;i++)quad(0,0,0,0,i,pearl);
  for(const s of sides){
    for(let i=0;i<34;i++){
      const phase=(i*.61803399)%1;
      const along=i%7===0?-4.46:3.64-2.3*phase;
      quad(s*(along<0?.85:.86+.639*phase),.083,along,1,i+1+.25*s,0xf5ffff);
    }
  }
  for(const [x,y,z,tint] of lamps)quad(x,y,z,2,0,tint);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('effect',new T.Float32BufferAttribute(uv,4));
  g.setAttribute('tint',new T.Uint8BufferAttribute(rgb,3,true));
  g.setAttribute('speed',new T.InstancedBufferAttribute(new Float32Array(9),1).setUsage(T.DynamicDrawUsage));
  g.setIndex(index);
  const m=new T.ShaderMaterial({
    uniforms:{time:{value:0},night:{value:0}},transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute vec4 effect;
      attribute vec3 tint;
      attribute float speed;
      uniform float time;
      varying vec4 particle;
      varying vec3 pigment;
      void main(){
        particle=effect;
        pigment=tint;
        if(effect.z<.5){
          float f=.5+.5*effect.y;
          float width=1.07+4.41*f+1.23*f*f;
          float z=4.26-(11.5+9.3*speed)*f;
          vec4 v=instanceMatrix*vec4(width*effect.x,0.,z,1.);
          v.y=-1.195;
          gl_Position=projectionMatrix*modelViewMatrix*v;
          particle.w=smoothstep(.02,.52,speed);
          if(speed<.02)gl_Position=vec4(0.,0.,2.,1.);
        }else{
          vec3 p=position;
          float radius=.62;
          float alpha=1.;
          if(effect.z<1.5){
            float seed=effect.w;
            float age=fract(time*(1.9+.3*cos(seed))+.618*seed);
            float lift=sin(3.14159*age);
            p.x+=sign(p.x)*(.084+.95*age+.133*lift)*speed;
            p.y+=lift*(.221+.161*cos(seed*1.638))*speed;
            p.z-=age*(1.29+.89*speed);
            radius=(.041+.029*sin(seed*4.89))*(.4+.8*lift)*speed;
            alpha=lift*speed;
          }
          vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
          eye.xy+=radius*effect.xy;
          gl_Position=projectionMatrix*eye;
          particle.w=alpha;
        }
      }`,
    fragmentShader:`
      uniform float time,night;
      varying vec4 particle;
      varying vec3 pigment;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float froth(vec2 p){
        vec2 i=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),a.x),
          mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),a.x),a.y);
      }
      void main(){
        vec3 foam=mix(vec3(.86,1.,1.),vec3(.39,.75,.93),night);
        if(particle.z>.5){
          float disk=max(0.,1.-dot(particle.xy,particle.xy));
          if(particle.z<1.5)gl_FragColor=vec4(foam,disk*particle.w);
          else gl_FragColor=vec4(pigment,pow(disk,4.)*(.25+.41*night));
          return;
        }
        float x=abs(particle.x),f=.5+.5*particle.y;
        float flow=56.*f-11.56*time;
        float crest=sin(flow+4.4*x)+.27*cos(2.42*flow+39.*x);
        float wave=2.*froth(vec2(flow*1.52,particle.x*24.+f*12.))-1.;
        float spray=froth(vec2(flow*4.09,particle.x*54.-17.*f));
        float jet=x-.66-.14*sin(5.1*f)-.042*crest;
        float edge=1.-smoothstep(.0,.144+.25*f,abs(jet+.068*wave));
        float lace=1.-smoothstep(.0,.037+.059*f,abs(jet-.153-.047*wave));
        float churn=(1.-smoothstep(.0,.62,x))*(.34+.174*crest+.16*wave)*smoothstep(.31,.53,f);
        float foamline=(.47*lace+edge*(.79+.18*crest+.39*wave)+churn)*(.46+spray);
        float alpha=foamline*smoothstep(.0,.079,f)*(1.-smoothstep(.36,1.,f))*particle.w;
        gl_FragColor=vec4(foam,alpha);
      }`
  });
  return new T.InstancedMesh(g,m,9);
}

export function harbourFleet(city,island=false){
  const material=boatMaterial();
  const boats=new T.InstancedMesh(launch(true),material,9);
  const distant=new T.InstancedMesh(launch(false),material,9);
  const wakes=sternWake(),speed=wakes.geometry.attributes.speed;
  boats.name='Water taxis'; wakes.name='Bow waves'; distant.name='Distant ferries';
  wakes.renderOrder=3;
  const groups=[boats,wakes,distant];
  for(const o of groups){
    o.frustumCulled=false;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    city.add(o);
  }
  const v=new T.Object3D(),frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere();
  return (camera,time,night,passage)=>{
    const eye=camera.position;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    boats.count=wakes.count=distant.count=0;
    function put({x,z,yaw,speed:load=0,scale=1}){
      sphere.center.set(x,island?-1.36:.34,z);
      sphere.radius=6*scale;
      const range=sphere.center.distanceToSquared(eye);
      if(range>128**2||!frustum.intersectsSphere(sphere))return;
      const phase=time*1.356+z*.074;
      v.position.set(x,water+.047*Math.sin(phase),z);
      v.rotation.set(.021*Math.sin(phase+.19)-load*.022,yaw,.014*Math.sin(phase*1.42),'YXZ');
      if(island){
        const a=x*.67+time*.9,b=z*.91+x*.4+time*1.6;
        v.position.y=-2.37+.13*Math.sin(a)+.083*Math.sin(b);
        v.rotation.z=-.036*Math.cos(b);
        v.rotation.x=-.028*Math.cos(a)-load*.019;
      }
      v.scale.setScalar(scale);
      v.updateMatrix();
      if(range>(34*scale)**2){
        distant.setMatrixAt(distant.count++,v.matrix);
        return;
      }
      boats.setMatrixAt(boats.count++,v.matrix);
      speed.setX(wakes.count,load);
      wakes.setMatrixAt(wakes.count++,v.matrix);
    }
    if(!island){
      for(const p of taxiPoses(time))put(p);
      for(const d of docks){
        if(passage&&(d===passage.to||d===passage.from||
          passage.free&&Math.hypot(d.x-passage.pose.x,56.44-passage.pose.z)<15))continue;
        put({x:d.x,z:56.44,yaw:d.x<=0?Math.PI/2:-Math.PI/2});
      }
    }
    if(passage)put(passage.pose);
    for(const o of groups){
      o.visible=o.count>0;
      if(!o.visible)continue;
      o.instanceMatrix.needsUpdate=true;
      o.material.uniforms.night.value=night;
      o.material.uniforms.time.value=time;
    }
    if(wakes.visible)speed.needsUpdate=true;
  };
}

export function ferryCamera(view,focus,eye,aim,elapsed,reduced,mobile,aspect=mobile?.49:1.6){
  // Match the narrow field-of-view breakpoint in the stage. Its mobile
  // caption breakpoint differs slightly on near-square screens.
  const portrait=mobile&&aspect<.84;
  const fit=portrait?Math.min(24.1,9.57/aspect):11.62/aspect;
  if(view==='dock'){
    if(focus.lastLight){
      // Start on the stamp, orbit out over the ferry, then hold the
      // illuminated channel. Keep the lower third clear for the dialogue.
      const amber=focus.lastLight===4,s=amber?-1:1;
      const u=reduced?1:T.MathUtils.smoothstep(elapsed,.64,6.42);
      const x=focus.x+s*3.48*(1-u),z=53.81;
      const r=2.18+u*Math.max(12.74,fit);
      const a=s*(.38+.43*u);
      eye.set(x+r*Math.sin(a),2.52+u*(amber?5.84:4.85),z+r*Math.cos(a));
      aim.set(x,2.38-r*(portrait?.295:.202),z+u*(amber?1.1:4.86));
      return;
    }
    const a=reduced?0:Math.sin(elapsed*.28);
    // Look back at the city from offshore. Clear the route caption at the bottom.
    const r=Math.max(12.54,fit);
    eye.set(focus.x+.51*r+a,5.02,56.44+.86*r);
    aim.set(focus.x,portrait?-.164*r:-.31,55.16);
  }else if(view==='crossing'){
    const {from,to,duration}=focus;
    const pose=crossingPose(from,to,reduced?.5:elapsed/duration);
    const dir=Math.sign(to.x-from.x),q=pose.progress;
    // Leave the berth in a three-quarter view. Track alongside at speed
    // and turn across the bow for the final approach to the next pier.
    const swell=Math.sin(Math.PI*q);
    const along=Math.abs(to.x-from.x)>60?Math.sin(swell*Math.PI/2):0;
    const angle=fit>21?-.64-.14*swell:(q-.5)*1.28-.134*Math.sin(2*Math.PI*q);
    const r=Math.max(fit,12.77-2.21*swell);
    eye.set(pose.x+dir*r*Math.sin(angle),5.64-(portrait?.91:1.88)*swell+along*2.7,pose.z+r*Math.cos(angle));
    aim.set(pose.x+dir*.25*swell,portrait?-.189*r:-.93,pose.z-.48);
    return {from,to,pose};
  }
}
