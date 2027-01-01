import * as T from 'three';
import { fresnel,relief,transmission } from './StarSurfaceResponse.js';
import { tank } from '../content/StarAquarium.js';
const tau=Math.PI*2;

const rayPhase=(t,i)=>t*.488+Math.PI*i+.558;
const rayX=2.621,rayZ=.927;

// Share the position used by the instance matrix and the travelling
// camera. Index zero is visible in both quality modes.
export function rayPoint(seconds,index=0,position=new T.Vector3(),pool=tank){
  const a=rayPhase(seconds,index);
  const heave=.043*Math.sin(2.71*a+(index-1)*.169-.5);
  return position.set(pool.x+rayX*Math.sin(a),.506+heave,pool.z+3.022+rayZ*Math.cos(a));
}

// All fins share the dorsal/ventral pigment of the body and have a
// separate root-to-tip coordinate for flex and backlighting.
function shell(){
  const positions=[],part=[],triangles=[];
  const point=([x,y,z],type,f=0)=>{
    const i=positions.length/3;
    positions.push(x,y,z);
    part.push(type,f);
    return i;
  };
  const quad=(a,b,c,d)=>triangles.push(a,b,c,c,d,a);
  function loft(n,k,at,type){
    for(let i=0;i<=n;i++){
      const u=i/n;
      for(let j=0;j<k;j++){
        const a=tau*j/k;
        const s=Math.sin(a);
        // Wing colour follows the hydrofoil, including its curled tips.
        const p=point(at(u,Math.cos(a),s,i),type,type===7?Math.round(128+127*s):0);
        if(!i)continue;
        const q=p+(j===k-1?1-k:1);
        quad(p-k,q-k,q,p);
      }
    }
  }
  function foil(type,rows){
    for(const [i,[start,end]] of rows.entries()){
      const p=point(start,type,0);
      point(end,type,1);
      if(i)quad(p-2,p-1,p+1,p);
    }
  }
  function mesh(){
    const geo=new T.BufferGeometry();
    geo.setIndex(triangles);
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('zone',new T.BufferAttribute(new Uint8Array(part),2));
    geo.computeVertexNormals();
    return geo;
  }
  return {loft,foil,mesh};
}

function surgeon(eco){
  const {loft,foil,mesh}=shell();
  // Rounded forehead, pinched, protruding snout, high dorsal and short
  // caudal peduncle. A juvenile tang is rounder than an adult.
  const stations=[
    [-.324,.003,.044,.026],[-.266,.001,.052,.037],[-.187,.006,.136,.065],
    [-.074,.008,.208,.089],[.082,.012,.248,.102],[.168,.021,.241,.096],
    [.226,.021,.216,.087],[.289,.014,.176,.071],[.352,.002,.112,.053],
    [.401,-.016,.057,.032],[.464,-.024,.033,.019],[.489,-.023,.008,.009]
  ].filter((_,i)=>!eco||![1,5,7,10].includes(i));
  loft(stations.length-1,eco?6:11,(_u,top,side,i)=>{
    const [x,y,h,r]=stations[i];
    return [x,y+h*top,r*side];
  },0);
  for(const s of [-1,1]){
    // The upper and lower fins grow out of the curved body. The trailing
    // scallops are kept in the silhouette, rather than a transparent card.
    const extra=s<0?.827:1;
    foil(s>0?1:2,[
      [[-.287,.039*s,0],[-.332,.079*s,.008]],
      [[-.221,.072*s,0],[-.339,extra*.146*s,0]],
      [[-.174,.116*s,0],[-.279,extra*.235*s,0]],
      [[-.089,.173*s,0],[-.171,extra*.289*s,0]],
      [[.009,.193*s,0],[-.045,extra*.318*s,0]],
      [[.1,.221*s,0],[.062,extra*.316*s,0]],
      [[.168,.194*s,0],[.149,extra*.287*s,0]],
      [[.219,.157*s,0],[.227,extra*.221*s,0]],
      [[.268,.117*s,0],[.269,.172*s,0]]
    ]);
    foil(3,[
      [[.116,-.037,.091*s],[-.094,-.095,.177*s]],
      [[.122,-.011,.092*s],[-.095,-.036,.19*s]],
      [[.104,.031,.088*s],[-.053,.011,.16*s]],
      [[.092,.047,.086*s],[.037,.047,.128*s]]
    ]);
    if(!eco)foil(4,[
      [[.13,-.126,.04*s],[-.058,-.256,.08*s]],
      [[.16,-.116,.041*s],[.049,-.235,.077*s]],
      [[.185,-.11,.042*s],[.181,-.171,.051*s]]
    ]);
  }
  foil(5,[
    [[-.311,.033,0],[-.511,.148,0]],
    [[-.295,.039,0],[-.497,.088,0]],
    [[-.284,.017,0],[-.463,.032,0]],
    [[-.285,.001,0],[-.461,0,0]],
    [[-.285,-.021,0],[-.467,-.039,0]],
    [[-.293,-.036,0],[-.496,-.091,0]],
    [[-.312,-.033,0],[-.511,-.147,0]]
  ]);
  return mesh();
}

function eagleRay(eco){
  const {loft,mesh}=shell();
  // The wings are one broad hydrofoil. Both tips move with the rear of
  // each wing lagging behind the front. A whiplike tail extends below it.
  const sections=eco?16:34;
  loft(sections,eco?10:17,(u,c,s)=>{
    const span=2*u-1,z=Math.abs(span);
    const leading=.409-.455*z**1.35+.061*Math.exp(-134*z*z);
    const trailing=-.363+.117*Math.sin(5.2*z)+.413*z;
    const x=leading+(trailing-leading)*(.5-.5*c);
    const h=.002+(.022+.072*Math.exp(-32*z*z))*(1-z*z);
    return [x,.037*z+.014*c+s*h,.688*span];
  },7);
  loft(eco?7:13,eco?4:6,(u,c,s)=>{
    const r=.024*(1-u)+.002;
    return [-.287-.887*u,c*r-.071*u,u*.047+s*r];
  },8);
  for(const s of [-1,1]){
    loft(eco?3:6,eco?5:7,(u,c,d)=>{
      const r=.002+.051*Math.sin(Math.PI*u);
      return [.173+.211*u,.071+c*r*.743,s*(.092+d*r)];
    },9);
  }
  return mesh();
}

const vertex=`
  uniform float t;
  uniform float big;
  attribute vec2 zone;
  varying vec3 local,n,world;
  varying float edge;
  flat varying float part,kind;
  void main(){
    vec3 p=position,N=normal;
    float i=float(gl_InstanceID);
    part=zone.x;
    edge=zone.y;
    local=position;
    float phase=i*2.39;
    if(part>=7.){
      kind=4.;
      float cycle=t*3.16+phase;
      if(part==8.){
        p.z+=.116*sin(3.9*p.x+cycle)*smoothstep(.288,1.1,-p.x);
        p.y+=.043*sin(6.7*p.x+.82*cycle)*smoothstep(.338,.714,-p.x);
      }else{
        float a=cycle+p.x*2.616-abs(p.z)*1.6;
        float roll=.342*sin(a)*p.z*1.467;
        p.y+=roll*p.z;
        p.z*=1.-.53*roll*roll;
        N.yz=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*N.yz;
      }
    }else{
      #ifdef ECO
        kind=big>.5?(i<8.?3.:i<14.?2.:1.):(i<8.?0.:i<12.?1.:2.);
      #else
        kind=big>.5?(i<11.?3.:i<21.?2.:1.):(i<12.?0.:i<17.?1.:2.);
      #endif
      float glide=t*(7.94+mod(i,3.))+phase;
      float power=smoothstep(.04,.576,.103-p.x);
      float sway=sin(7.21*p.x+glide);
      p.z+=.156*sway*power;
      if(part==3.)p.z+=sign(p.z)*.084*edge*sin(1.71*glide);
      if(part==1.&&kind==1.)p.y+=.217*edge*smoothstep(-.218,.191,p.x);
      float slim=kind==3.?.437:kind==2.?.731:1.;
      p.y*=slim;
      N.y/=slim;
      p.x+=.057*cos(1.78*glide)*edge*step(4.5,part);
    }
    mat4 transform=modelMatrix*instanceMatrix;
    world=(transform*vec4(p,1.)).xyz;
    n=mat3(transform)*N;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;

const fragment=`
  ${fresnel}
  #ifndef ECO
    ${relief}
    ${transmission}
  #endif
  uniform float t,night;
  varying vec3 local,n,world;
  varying float edge;
  flat varying float part,kind;
  float line(float d,float w){
    float a=clamp(.65*fwidth(d),.001,.036);
    return 1.-smoothstep(w-a,w+a,abs(d));
  }
  float disk(vec2 p,float r){
    return line(length(p),r);
  }
  vec3 ray(vec3 p){
    vec3 back=vec3(.014,.054,.096);
    float belly=part==7.?1.-smoothstep(102.,141.,edge):0.;
    vec3 shade=mix(back,vec3(.741,.894,.857),belly);
    vec2 cell=p.xz*20.;
    vec2 id=floor(cell);
    vec2 delta=.26*sin(id.xy*5.36+id.yx*37.18);
    vec2 gap=fract(cell)-.5+delta;
    float spots=disk(gap,.142);
    shade+=vec3(.5,.706,.833)*spots*(1.-belly)*smoothstep(.064,.112,abs(p.z));
    float jaw=p.x+.462*abs(p.z);
    float gill=line(fract(jaw*24.)-.5,.112)*smoothstep(.013,.072,p.x);
    gill*=1.-smoothstep(.17,.21,p.x);
    gill*=line(abs(p.z)-.134,.034);
    float lip=line(p.x+.829*p.z*p.z-.342,.008)*line(p.z,.116);
    shade*=1.-(.324*gill+.823*lip)*belly;
    if(part==9.){
      vec2 eye=vec2(p.x-.287,abs(p.z)-.128+.13*(p.y-.071));
      shade=mix(back,vec3(.002,.003,.004),disk(eye,.031));
      shade+=.39*disk(eye-vec2(.01,-.011),.005);
    }
    if(part==8.)shade=back;
    return shade;
  }
  vec3 fish(vec3 p){
    float x=p.x,y=p.y;
    vec3 gold=vec3(1.,.461,.002),snow=vec3(.873,.964,1.),ink=vec3(.003,.005,.021);
    vec3 c=mix(vec3(.976,.259,.004),vec3(1.,.802,.012),smoothstep(-.184,.116,y));
    if(part!=0.)c=mix(c,vec3(1.,.289,.001),.26+.51*edge);
    if(kind==1.){
      float band=x-.364*y-.061;
      float black=max(line(band+.167,.078),line(band-.143,.066));
      c=mix(snow,ink,black);
      c=mix(c,gold,1.-smoothstep(-.333,-.212,band));
    }else if(kind==2.){
      float wing=y+.037*x-.024;
      float black=line(wing,.032)+line(wing-.141+.821*x*x,.031);
      c=mix(vec3(.007,.062,.589),ink,min(1.,black));
      if(x<-.273)c=gold;
    }else if(kind==3.){
      float blue=smoothstep(-.014,.089,y);
      c=mix(snow,vec3(.031,.133,.237),blue);
      c*=1.-.431*blue*line(fract(15.*x+1.131*sin(5.*y))-.5,.079);
      c+=vec3(.211,.718,.829)*line(y,.016);
      if(part==5.)c=vec3(.923,.431,.039);
    }
    if(part==0.){
      // A hard dark iris, the mouth, the gill cover and a narrow scalpel
      // at the tail remain visible through the acrylic.
      float gill=x-.152-.31*y-1.621*y*y;
      float cover=1.-smoothstep(.091,.183,abs(y));
      c*=1.-.421*line(gill,.004)*cover;
      c+=vec3(.138,.113,.055)*line(gill+.023,.011)*cover;
      if(kind==0.)c+=vec3(.235,.221,.106)*line(y-.019-.044*sin(6.141*x),.009)*line(x+.018,.181);
      float beak=line(y+.023+.018*(x-.393),.005)*smoothstep(.389,.437,x);
      c=mix(c,ink,beak);
      c=mix(c,snow,disk(vec2((x+.238)*.31,y),.009));
      float size=kind==3.?1.483:kind==2.?1.143:1.;
      vec2 eye=p.xy-vec2(.298,.044);
      eye.x*=kind==3.?2.279:kind==2.?1.364:1.;
      c=mix(c,ink,disk(eye,.041*size));
      c=mix(c,gold,disk(eye,.034*size));
      c=mix(c,ink,disk(eye,.027*size));
      c+=1.129*disk(eye-vec2(.009,.011),.008*size);
    }else{
      float ray=part==5.?atan(y,-x-.226)*56.:(x+.348*y)*171.;
      float grain=.31+.23*sin(ray)*(1.-smoothstep(.46,2.4,fwidth(ray)));
      c*=.62+grain;
      c+=vec3(.182,.106,.017)*smoothstep(.84,1.,edge);
      c*=1.-.629*line(edge-.921,.037);
    }
    return c;
  }
  void main(){
    vec3 eye=normalize(cameraPosition-world);
    vec3 N=normalize(n+vec3(.0001));
    if(dot(N,eye)<0.)N=-N;
    vec3 base=part>=7.?ray(local):fish(local);
    vec3 sun=normalize(vec3(-.27,.79,.53));
    float rough=.468;
    #ifndef ECO
      // Stagger the scale rows from the gill to the tail. A ray has
      // finer denticles over the wing. Neither pattern coats the eyes.
      bool wing=part==7.;
      vec2 uv=wing?local.xz:local.xy;
      vec2 grid=uv*(wing?83.:43.);
      float detail=surfaceFilter(fwidth(grid)*6.283);
      vec2 du=vec2(dFdx(uv.x),dFdy(uv.x));
      vec3 axis=surfaceAxis(N,dFdx(world),dFdy(world),du);
      if(part==0.||wing){
        float covered=wing?1.:1.-smoothstep(.113,.184,local.x-.38*local.y);
        grid.x+=.5*mod(floor(grid.y),2.);
        vec2 cell=fract(grid)-.5;
        float arc=cell.x-.781*cell.y*cell.y;
        float lip=1.-smoothstep(.03,.207,abs(arc+.173));
        float face=1.-smoothstep(.332,.5,abs(cell.y));
        float reflectance=covered*detail*face*(lip-.296);
        vec2 slope=vec2(.157,-.391*cell.y)*reflectance;
        N=surfaceNormal(N,axis,slope);
        rough-=.21*reflectance;
        base*=1.+.163*reflectance;
      }
    #endif
    float rim=1.-max(0.,dot(N,eye));
    float spec=pow(max(0.,dot(normalize(eye+sun+vec3(.00001)),N)),4.36/(rough*rough));
    float caustic=sin(world.x*6.1+world.y*3.1+t)+cos(7.4*world.z-1.61*t);
    vec3 light=vec3(.976,.965,.95)*(.706+.383*N.y);
    light*=.877+.223*smoothstep(.3,1.61,caustic);
    float glint=.071*rim*rim+.151*surfaceFresnel(1.-rim,.019);
    vec3 c=light*base+vec3(.002,.011,.014)+vec3(.376,.683,.81)*(glint+.164*spec);
    #ifndef ECO
      if(wing||part>0.&&part<6.){
        float thin=wing?smoothstep(.162,.684,abs(local.z)):.23+.7*edge;
        vec3 tint=wing?vec3(.066,.153,.177):base*vec3(.68,.557,.321)+vec3(.019,.028,.052);
        c+=surfaceScatter(tint,N,eye,sun,thin);
      }
    #endif
    c*=1.-night*.163;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function shoals(root,eco,pool,nursery){
  const fish=surgeon(eco),ray=eagleRay(eco),uniforms={t:{value:0},night:{value:0}};
  const marker=new T.Object3D();
  function add(name,geo,amount,tank,big){
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,defines:{ECO:eco},
      uniforms:{...uniforms,big:{value:big}},side:T.DoubleSide});
    const mesh=new T.InstancedMesh(geo,material,amount);
    mesh.name=name;
    mesh.position.set(tank.x,0,tank.z);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,tank.surface*.5,0),tank.rx+.28);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const yellow=add('Chirurgiens jaunes',fish,eco?16:23,nursery,0);
  const blue=add('Banc du grand bassin',fish,eco?19:29,pool,1);
  const rays=add('Raies léopards',ray,eco?1:2,pool,1);
  function school(mesh,t,r){
    const full=mesh===blue;
    for(let slot=0;slot<mesh.count;slot++){
      // Omit trailing fish in each species on smaller devices, retaining
      // the same composition and leaders in both close-up cameras.
      const gap=full?(slot<14?3:7):(slot<12?4:5);
      const i=slot+(eco&&slot>=8?gap:0);
      const lane=full?(i<11?0:i<21?1:2):(i<12?0:i<17?1:2);
      const n=full?(i<11?i:i<21?i-11:i-21):(i<12?i:i<17?i-12:i-17);
      const row=n%3;
      // Stagger the fish vertically. Equal angular velocity keeps another
      // school from arriving in the same lane later in a long visit.
      const phase=(row-1)*.169+Math.floor(n/3)*(full?.371:.447)+lane*tau/3-.5;
      const xz=Math.sin(2.84*i);
      const rhythm=.019*Math.sin(t*.857+phase*2);
      const speed=full?.227:.417;
      const a=t*speed+phase+rhythm;
      const x=r.rx*(full?.914+.027*xz:.731+.067*xz);
      const z=r.rz*(full?.906+.031*xz:.746+.073*xz);
      const c=Math.cos(a),s=Math.sin(a);
      const heave=full?.093:.046;
      const y=full?1.388+.469*row+.128*Math.sin(phase*1.387):.698+.347*row;
      marker.position.set(x*s,y+heave*Math.sin(2.71*a+phase),z*c);
      marker.rotation.set(.061*Math.cos(t+phase),Math.atan2(z*s,x*c),.089*Math.sin(t*1.643+phase),'YZX');
      const scale=(full?.402:.366)*(1+.157*Math.sin(i*2.71));
      marker.scale.setScalar(scale);
      marker.updateMatrix();
      mesh.setMatrixAt(slot,marker.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  const schools={yellow,blue,rays};
  let previous=null;
  return (time,night,distance)=>{
    uniforms.t.value=time;
    uniforms.night.value=night;
    const small=distance<29,big=distance<(eco?24:31);
    if(time===previous&&small===yellow.visible&&big===blue.visible)return schools;
    yellow.visible=small;
    blue.visible=rays.visible=big;
    previous=time;
    if(yellow.visible)school(yellow,time,nursery);
    if(blue.visible){
      school(blue,time,pool);
      for(let i=0;i<rays.count;i++){
        const a=rayPhase(time,i),phase=(i-1)*.169-.5;
        const yaw=Math.atan2(rayZ*Math.sin(a),rayX*Math.cos(a));
        rayPoint(time,i,marker.position,pool).sub(rays.position);
        marker.rotation.set(.061*Math.cos(time+phase),yaw,.089*Math.sin(time*1.643+phase),'YZX');
        marker.scale.setScalar(1.015-.134*i);
        marker.updateMatrix();
        rays.setMatrixAt(i,marker.matrix);
      }
      rays.instanceMatrix.needsUpdate=true;
    }
    return schools;
  };
}
