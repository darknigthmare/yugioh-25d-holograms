import * as T from 'three';
import { atmosphericLight } from './CampaignAtmosphere.js';
import { reefFoam } from './StarBreakwater.js';
import { ridgeMap,ridgeShader } from './StarRidges.js';
import { shoreDistricts } from './StarShore.js';
import { headlands } from './StarHeadlands.js';
import { reflectionShader,reflectionUniforms } from './BayReflection.js';

function randoms(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Seamless value noise. Clouds, the bay and the distant windows all
// read the same small texture, with independent scales and wind speeds.
function weatherTexture(eco){
  const n=eco?128:256, bytes=new Uint8Array(n*n*4), rand=randoms(314);
  const fields=[4,8,16,32,64,128].map(count=>{
    const f=Float32Array.from({length:count*count},rand);
    const get=(x,y)=>f[x%count+(y%count)*count];
    return (x,y)=>{
      const u=x*count/n,v=y*count/n,a=Math.floor(u),b=Math.floor(v);
      const tx=T.MathUtils.smoothstep(u-a,0,1),ty=T.MathUtils.smoothstep(v-b,0,1);
      return T.MathUtils.lerp(T.MathUtils.lerp(get(a,b),get(a+1,b),tx),
        T.MathUtils.lerp(get(a,b+1),get(a+1,b+1),tx),ty);
    };
  });
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const [a,b,c,d,e,f]=fields.map(field=>field(x,y));
    bytes.set([255*(.41*a+.26*b+.16*c+.10*d+.05*e+.02*f),
      255*(.48*c+.29*d+.15*e+.08*f),255*(.6*e+.4*f),255*rand()],(y*n+x)*4);
  }
  const map=new T.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Shared air colour at the mouth of each channel, including the strip
// where the water fades to the horizon outside the camera far plane.
const haze=`
  vec3 seaHaze(float night,float rain){
    vec3 day=mix(vec3(.576,.674,.744),vec3(.454,.569,.68),rain);
    vec3 color=mix(day,vec3(.112,.138,.278),night);
    return color+vec3(.13,.027,-.046)*(1.-abs(night*2.-1.))*(1.-rain);
  }`;
// Continue the bay to the apparent horizon even from the tower at 84 m,
// far beyond the clipping plane. Reuse the same view-ray calculation for
// the last water triangles and for the lower half of the sky.
const horizonWater=`
  vec3 openWater(vec3 d,vec3 mist) {
    if(d.y>=-.001||cameraPosition.y< -1.2)return mist;
    float reach=min(2300.,(cameraPosition.y+1.24)/max(.001,-d.y));
    vec2 sea=cameraPosition.xz+d.xz*reach;
    float low=texture2D(noiseMap,sea*.0031+.0021*t).g;
    vec2 wind=vec2(sea.x*.014,sea.y*.044)+.091*low+vec2(.0031,-.01)*t;
    vec3 n=texture2D(noiseMap,wind).rgb;
    float fog=smoothstep(247.,1210.-310.*rain,reach);
    vec3 wave=vec3(.039,.278,.387)+.16*(n.b-.5)+.095*(low-.5);
    wave=mix(wave,vec3(.026,.079,.173)+.042*(n.b-.5),night);
    float dusk=1.-abs(night*2.-1.);
    float gleam=max(0.,dot(normalize(d.xz+.0001),normalize(lightDir.xz+.0001)));
    wave+=pow(gleam,28.)*(.093+smoothstep(.59,.87,n.r)*.342)*
      mix(vec3(1.,.945,.684),vec3(.519,.661,1.),night)*(1.-rain);
    wave+=vec3(.084,.052,.054)*dusk;
    float face=smoothstep(.0,.13,-d.y);
    return mix(mist,wave,(.348+.323*face)*(1.-fog)*(.98-.29*rain));
  }`;
const skyShader=`
  ${haze}
  uniform float t, night, rain;
  uniform sampler2D noiseMap;
  uniform vec3 lightDir;
  varying vec3 ray;
  ${horizonWater}
  ${ridgeShader}
  ${atmosphericLight}
  void main(){
    vec3 d=normalize(ray);
    float h=max(.0,d.y), a=length(d-lightDir);
    float evening=1.-abs(night*2.-1.);
    vec3 horizon=mix(vec3(.811,.926,.989),vec3(.285,.255,.53),night);
    horizon=mix(horizon,vec3(1.,.61,.39),evening*.72);
    vec3 blue=mix(vec3(.186,.539,.887),vec3(.044,.109,.274),night);
    float glow=exp(-a*3.4);
    // The four passes overlap right around the bay. Below the lowest
    // saddle they hide the clouds completely, so skip the noise lookups.
    float altitude=d.y+min(.065,(cameraPosition.y+1.24)/1160.);
    if(altitude<.116){
      vec3 mist=seaHaze(night,rain);
      if(altitude<=.0){
        gl_FragColor=vec4(openWater(d,mist),1.);
        return;
      }
      gl_FragColor=vec4(summits(d,altitude,mist,horizon,glow,evening),1.);
      return;
    }
    vec3 zenith=mix(vec3(.047,.291,.655),vec3(.021,.028,.12),night);
    vec3 c=mix(horizon,blue,smoothstep(.0,.42,h));
    c=mix(c,zenith,smoothstep(.26,1.,h));
    vec2 uv=.112*d.xz/(h+.08)+vec2(.00097*t,.02);
    vec4 p=texture2D(noiseMap,uv*vec2(.66,1.26));
    float line=p.r+.22*p.g+.10*texture2D(noiseMap,uv*2.7-.0014*t).b;
    float cover=smoothstep(.61,.79,line)*smoothstep(.0,.12,h);
    vec3 cloud=mix(vec3(1.,.984,.95),vec3(.739,.817,.942),smoothstep(.69,.85,line));
    cloud*=vec3(1.,1.-.24*evening,1.-.39*evening);
    cloud=mix(cloud,vec3(.38,.343,.605),night*.88);
    float edge=clamp(cover*(1.-cover)*4.,0.,1.);
    cloud+=vec3(.254,.166,.081)*edge*glow;
    #ifdef CLOUD_VOLUME
      vec3 air=airColumn(d,lightDir,night,rain);
      c=mix(c,sqrt(air+.015),.148);
      if(cloudSteps>0)cover*=.47;
    #endif
    c=mix(c,cloud,.86*cover);
    vec2 delta=d.xy-lightDir.xy;
    vec2 fan=delta*inversesqrt(max(.0000001,dot(delta,delta)))*.24+vec2(.5,.0018*t);
    float shaft=smoothstep(.35,.68,texture2D(noiseMap,fan).g);
    c+=vec3(.17,.142,.085)*shaft*glow*(1.-night*.52)*(1.-cover*.94);
    c+=vec3(.069,.025,.004)*evening*exp(-h*8.);
    c+=mix(vec3(.93,.55,.31),vec3(.32,.43,.69),night)*glow*(.71-.36*cover);
    vec3 sun=mix(vec3(1.,.966,.767),vec3(.81,.928,1.),night);
    c=mix(c,sun,(1.-smoothstep(.048,.05,a))*(1.-cover*.21));
    c+=sun*.27*exp(-abs(a-.05)*48.);
    vec3 squall=mix(vec3(.48,.57,.72),vec3(.11,.15,.29),night);
    c=mix(c,squall*(1.42-.78*line)+glow*.077,rain*.86);
    #ifdef CLOUD_VOLUME
      vec3 cap=mix(vec3(1.3,1.27,1.22),vec3(.132,.126,.31),night);
      vec3 grey=mix(vec3(.384,.483,.68),vec3(.042,.063,.133),night);
      cap*=vec3(1.,1.-.33*evening,1.-.56*evening)*(1.-rain*.61);
      grey*=vec3(1.,1.-.16*evening,1.-.12*evening)*(1.-rain*.43);
      vec4 bank=cloudBank(d,lightDir,t,night,rain,cap,grey);
      c=sqrt(c*c*(1.-bank.a)+bank.rgb);
    #endif
    c=summits(d,altitude,c,horizon,glow,evening);
    gl_FragColor=vec4(c,1.);
  }`;

const waterShader=`
  ${haze}
  ${reefFoam}
  ${reflectionShader}
  uniform sampler2D noiseMap;
  uniform float t, night, rain;
  uniform vec3 lightDir;
  varying vec3 world;
  ${horizonWater}
  void main(){
    vec3 dir=normalize(world-cameraPosition);
    float range=length(world-cameraPosition);
    vec2 p=world.xz*.052;
    vec4 deep=texture2D(noiseMap,p*.29+vec2(.006,-.007)*t);
    vec4 ripple=texture2D(noiseMap,vec2(.88,1.53)*p+vec2(.023,.011)*t+.12*deep.rg);
    vec2 n=(deep.rg-.5)*.24+(ripple.gb-.5)*.15;
    vec3 reflectDir=reflect(dir,normalize(vec3(n.x,1.,n.y)));
    float f=pow(clamp(1.+dir.y,.0,1.),4.);
    float sunset=1.-abs(night*2.-1.);
    vec3 bay=mix(vec3(.032,.251,.325),vec3(.008,.061,.14),night);
    vec3 sky=mix(vec3(.592,.72,.825),vec3(.247,.226,.464),night);
    sky=mix(sky,vec3(.976,.556,.35),sunset*.39);
    vec3 color=mix(bay,sky,f*.74);
    color=quayReflection(color,world,n,f);
    vec3 gold=mix(vec3(1.,.723,.389),vec3(.55,.79,1.),night);
    // Stretch each light in the viewing direction, break up its streak
    // with three scales of wave normals and fade it near the quay.
    vec2 face=normalize(dir.xz+vec2(.0001));
    float spec=clamp(dot(reflectDir,lightDir),0.,1.);
    color+=gold*(pow(spec,29.)*.49+pow(spec,278.)*1.35);
    vec2 bank=world.xz+(n+vec2(ripple.b-.5,deep.b-.5)*.084)*7.;
    float beam=texture2D(noiseMap,bank*vec2(.024,.007)+.07*deep.gb).g;
    float lamps=exp(-abs(world.z-11.)*.18)+.93*exp(-abs(world.z-30.)*.27);
    float canopy=texture2D(noiseMap,vec2(dot(face,vec2(.73,.65))+n.y*.52,.06)).g;
    float broken=smoothstep(.36,.8,ripple.g+ripple.b*.26);
    float glint=smoothstep(.62,.85,beam)*lamps+.47*pow(f,.47)*smoothstep(.59,.8,canopy);
    color+=mix(vec3(.38,.93,.95),gold,step(0.,-world.x))*glint*(.14+.62*broken)*(.8+.34*night);
    // Thin crests linger where the water meets the box-shaped foundations.
    vec2 u=vec2(abs(world.x),world.z);
    float shore=min(length(max(abs(u-vec2(60.,20.))-vec2(10.,17.2),vec2(0.))),
      length(max(abs(u-vec2(33.,30.6))-vec2(9.,9.6),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(120.,0.))-vec2(18.,18.),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(.0,34.))-vec2(13.6,13.4),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(.0,0.))-vec2(19.,19.),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(33.,42.28))-vec2(8.67,2.1),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(60.,44.5))-vec2(2.94,7.88),vec2(0.))));
    shore=min(shore,length(max(vec2(min(abs(u.x-60.),u.x),abs(u.y-51.58))-vec2(9.92,2.4),vec2(0.))));
    // The north aqueduct, six pools and both rail jetties.
    float pool=min(abs(u.x-17.),min(abs(u.x-54.),abs(u.x-94.)));
    shore=min(shore,length(max(vec2(pool,abs(u.y+61.5))-vec2(12.65,14.61),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(54.,-21.8))-vec2(3.21,25.4),vec2(0.))));
    shore=min(shore,length(max(abs(u-vec2(0.,-91.))-vec2(106.6,2.26),vec2(0.))));
    if(u.y< -196.&&u.y> -319.){
      float shelf=islandDistance(world.xz);
      shore=min(shore,max(.0,shelf));
      float reef=exp(-abs(shelf)*.075);
      float crest=sin(shelf*1.59+t*1.7+deep.b*16.+ripple.r*3.35);
      float trail=smoothstep(.28,.99,crest)*(.21+.79*broken)*smoothstep(.2,.62,ripple.g);
      color+=reef*mix(vec3(.018,.142,.133),vec3(.041,.125,.18),night);
      color+=reef*reef*trail*vec3(.32,.43,.45)*(1.-night*.66)*smoothstep(-2.,1.,shelf);
    }
    shore=min(shore,length(max(abs(world.xz-vec2(87.,38.4))-vec2(12.9,13.8),vec2(0.))));
    shore=min(shore,length(max(abs(world.xz-vec2(-87.,35.65))-vec2(12.9,17.2),vec2(0.))));
    shore=min(shore,length(max(abs(world.xz-vec2(-87.32,38.145))-vec2(16.11,12.25),vec2(0.))));
    // Break the tall backlit windows into bands at grazing angles.
    float sill=exp(-abs(u.y-44.5)*.24)*smoothstep(20.,27.,u.x)*(1.-smoothstep(40.,46.,u.x));
    float glow=exp(-abs(u.y-54.)*.31)*(1.-smoothstep(7.,11.,min(abs(u.x-60.),u.x)));
    float bands=.25+.75*smoothstep(.57,.93,cos((bank.x+deep.b*.44)*2.77));
    color+=mix(vec3(.25,.89,1.),gold,step(world.x,8.))*(sill+glow)*bands*(.1+.61*broken);
    float roll=shore+.6*(ripple.g-.5)+.07*sin(2.42*t+deep.g*12.);
    float foam=1.-smoothstep(.04,.53,roll);
    color+=vec3(.21,.56,.52)*(.14+.8*broken)*foam;
    color+=vec3(.11,.47,.44)*exp(-shore*.44)*(.22+.22*deep.r);
    color+=(ripple.g-.5)*.092+smoothstep(.81,.94,ripple.b)*.27;
    // The marker lights line up with the red and green harbour signals.
    float banks=abs(abs(world.x-(world.z<0.?51.:-58.))-(world.z<0.?24.3:30.3));
    float outward=world.z<0.?-world.z-140.:world.z-116.;
    float marker=smoothstep(.0,.86,1.-abs(outward)*.027)*smoothstep(.0,.93,1.-banks*.34);
    vec3 guide=(world.x< -58.||world.x>51.)?vec3(.98,.27,.12):vec3(.18,.93,.69);
    color+=guide*marker*broken*(.17+.55*night);
    float offshore=smoothstep(114.,269.,range);
    color=mix(color,openWater(dir,seaHaze(night,rain)),offshore);
    float wave=.6*deep.g+.4*ripple.b;
    color+=(wave-.5)*.133*offshore*(1.-smoothstep(116.,252.,range));
    float surf=smoothstep(.72,.93,ripple.b+deep.g*.23)*smoothstep(44.,110.,range);
    color+=.085*surf*(1.-smoothstep(113.,186.,range))*(1.-night);
    gl_FragColor=vec4(color,1.);
  }`;

const mouth=s=>s<0?[24,78]:[-91,-25];

function cityscape(scene,uniforms,eco){
  return shoreDistricts(scene,uniforms,eco,{mouth,haze,randoms});
}

// A continuous water plane used to run under every foundation. Its foam,
// sky and reflection work is never visible there. Cut spans from the mesh
// at the waterline, keeping a narrow overlap under each stone quay.
export function tidalSurface(openSea=false){
  const land=[
    [0,0,19,19],[-120,0,18,18],[120,1.5,26.5,23],
    [0,34,13.65,13.4],
    ...[-60,60].map(x=>[x,20,10.12,17.2]),
    ...[-33,33].map(x=>[x,30.55,9.21,9.64]),
    ...[-94,-54,-17,17,54,94].map(x=>[x,-61.5,12.6,14.6])
  ].map(([x,z,w,d])=>[x-w+.08,x+w-.08,z-d+.08,z+d-.08]);
  // The inner harbour ends at the two lines of breakwaters.
  const cuts=[...new Set([-134,110,...land.flatMap(r=>r.slice(2))])].sort((a,b)=>a-b);
  const positions=[],indices=[];
  function span(x1,x2,z1,z2){
    if(x2<=x1)return;
    const n=positions.length/3;
    positions.push(x1,0,z1,x1,0,z2,x2,0,z1,x2,0,z2);
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  for(let i=1;i<cuts.length;i++){
    const z1=cuts[i-1],z2=cuts[i];
    let start=-168;
    const occupied=land.filter(r=>r[2]<=z1&&r[3]>=z2).sort((a,b)=>a[0]-b[0]);
    for(const [x1,x2] of occupied){
      span(start,x1,z1,z2);
      start=Math.max(start,x2);
    }
    span(start,168,z1,z2);
  }
  // Four spans extend the water through the harbour mouths and out past
  // the jetties. The inner basins remain available for coverage checks.
  if(openSea)for(const s of [-1,1]){
    const [a,b]=mouth(s);
    span(a-2,b+2,s<0?-218:110,s<0?-134:194);
    span(-300,350,s<0?-574:194,s<0?-218:330);
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.setIndex(indices);
  return mesh;
}

export function harbourSky(scene,eco) {
  const noise=weatherTexture(eco),relief=ridgeMap(eco);
  const sun=new T.Vector3(.65,.46,-.84).normalize();
  const uniforms={t:{value:0},night:{value:0},rain:{value:0},lightDir:{value:sun},noiseMap:{value:noise},...reflectionUniforms()};
  // The fragment shader reconstructs the direction from the interpolated
  // position. Six inside-facing quads cover all directions exactly.
  const sky=new T.Mesh(new T.BoxGeometry(360,360,360),new T.ShaderMaterial({
    uniforms:{...uniforms,relief:{value:relief}},side:T.BackSide,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:skyShader}));
  sky.name='Vault of the bay';
  sky.renderOrder=99;
  const water=new T.Mesh(tidalSurface(true),new T.ShaderMaterial({
    uniforms,toneMapped:false,
    vertexShader:`varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:waterShader}));
  water.position.y=-1.24;
  water.name='Tidal harbour';
  water.renderOrder=80;
  const cull=cityscape(scene,uniforms,eco);
  const islands=headlands(scene,uniforms,eco,haze);
  const towers=scene.getObjectByName('Far shore');
  const points=new T.BufferGeometry(), stars=[],rand=randoms(119);
  for(let i=0;i<870;i++){
    const a=rand()*Math.PI*2,h=rand()*1.29+.26;
    stars.push(188*Math.cos(h)*Math.cos(a),188*Math.sin(h),188*Math.cos(h)*Math.sin(a));
  }
  points.setAttribute('position',new T.Float32BufferAttribute(stars,3));
  const constellations=new T.Points(points,new T.PointsMaterial({color:0xfff9d1,size:.36,transparent:true,fog:false,depthWrite:false}));
  scene.add(sky,water,constellations);
  const dawn=new T.Color(0x989dba),dusk=new T.Color(0x373765);
  scene.fog=new T.FogExp2(dawn,.0098);
  const mist=new T.Color(0x9caec9),mistNight=new T.Color(0x3c4774);
  return {sun,sky,water,noise,excluded:[sky,constellations],update(t,camera,night,inspect,rain=false){
    const eye=camera.position;
    sky.position.copy(eye);
    constellations.position.copy(eye);
    constellations.material.opacity=night*.86*(1-rain);
    constellations.visible=rain<1&&night>.12;
    water.visible=!inspect;
    islands(camera,inspect);
    if(inspect)towers.visible=false;
    else {
      // Inspection hides the skyline without changing the last camera.
      // A repeated view may reuse the previous list without an upload.
      cull(camera,false);
      towers.visible=towers.count>0;
    }
    uniforms.t.value=t;
    uniforms.night.value=night;
    uniforms.rain.value=Number(rain);
    scene.fog.color.lerpColors(dawn,dusk,night);
    scene.fog.color.r+=.14*(1-Math.abs(2*night-1));
    scene.fog.density=.0094+.0014*night;
    if(rain){
      scene.fog.color.lerp(mist,.62*rain).lerp(mistNight,night*.78*rain);
      scene.fog.density+=.0052*rain;
    }
  },dispose(){noise.dispose();relief.dispose();}};
}
