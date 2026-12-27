import * as T from 'three';
import { ridgeMap,ridgeShader } from './StarRidges.js';
import { visibleBatches } from './StarArchitecture.js';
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
const skyShader=`
  ${haze}
  uniform float t, night, rain;
  uniform sampler2D noiseMap;
  uniform vec3 lightDir;
  varying vec3 ray;
  ${ridgeShader}
  void main(){
    vec3 d=normalize(ray);
    float h=max(.0,d.y), a=length(d-lightDir);
    float evening=1.-abs(night*2.-1.);
    vec3 horizon=mix(vec3(.998,.845,.716),vec3(.285,.255,.53),night);
    horizon=mix(horizon,vec3(1.,.61,.39),evening*.72);
    vec3 blue=mix(vec3(.22,.485,.775),vec3(.044,.109,.274),night);
    float glow=exp(-a*3.4);
    // The four passes overlap right around the bay. Below the lowest
    // saddle they hide the clouds completely, so skip the noise lookups.
    float altitude=d.y+min(.094,(cameraPosition.y+1.24)/480.);
    if(altitude<.116){
      vec3 mist=seaHaze(night,rain);
      gl_FragColor=vec4(summits(d,altitude,mist,horizon,glow,evening),1.);
      return;
    }
    vec3 zenith=mix(vec3(.047,.149,.351),vec3(.021,.028,.12),night);
    vec3 c=mix(horizon,blue,smoothstep(.0,.42,h));
    c=mix(c,zenith,smoothstep(.26,1.,h));
    vec2 uv=.112*d.xz/(h+.08)+vec2(.00097*t,.02);
    vec4 p=texture2D(noiseMap,uv*vec2(.66,1.26));
    float line=p.r+.22*p.g+.10*texture2D(noiseMap,uv*2.7-.0014*t).b;
    float cover=smoothstep(.61,.79,line)*smoothstep(.0,.12,h);
    vec3 cloud=mix(vec3(1.,.764,.653),vec3(.65,.62,.773),smoothstep(.69,.85,line));
    cloud=mix(cloud,vec3(.38,.343,.605),night*.88);
    float edge=clamp(cover*(1.-cover)*4.,0.,1.);
    cloud+=vec3(.254,.166,.081)*edge*glow;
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
    c=summits(d,altitude,c,horizon,glow,evening);
    gl_FragColor=vec4(c,1.);
  }`;

const waterShader=`
  ${haze}
  ${reflectionShader}
  uniform sampler2D noiseMap;
  uniform float t, night, rain;
  uniform vec3 lightDir;
  varying vec3 world;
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
    float offshore=smoothstep(56.,213.,range);
    color=mix(color,seaHaze(night,rain),offshore);
    float wave=.6*deep.g+.4*ripple.b;
    color+=(wave-.5)*.084*offshore*(1.-smoothstep(116.,213.,range));
    float surf=smoothstep(.72,.93,ripple.b+deep.g*.23)*smoothstep(44.,110.,range);
    color+=.085*surf*(1.-smoothstep(113.,186.,range))*(1.-night);
    gl_FragColor=vec4(color,1.);
  }`;

const mouth=s=>s<0?[24,78]:[-91,-25];

// Hundreds of windows are shaded in a single pass on the tower façades.
// Pixel derivatives blend distant panes together instead of aliasing.
function cityscape(scene,uniforms,eco){
  const boxes=[],rand=randoms(881),obj=new T.Object3D();
  function box(x,z,y,w,h,d,azimuth,hue){
    obj.rotation.y=azimuth;
    obj.position.set(x,y+h/2,z);
    obj.scale.set(w,h,d);
    obj.updateMatrix();
    boxes.push({x,y:y+h/2,z,matrix:obj.matrix.clone(),color:new T.Color(hue),
      radius:Math.hypot(w,h,d)/2,range:355});
  }
  const palette=[0x192c4b,0x30435f,0x493651,0x112f4f,0x245868];
  // Two openings in the seawall line up with the gaps in the skyline.
  // Keep the wings of the breakwaters in the same instanced batch.
  for(const s of [-1,1]){
    const z=s<0?-132:108;
    const [left,right]=mouth(s);
    for(const [a,b] of [[-192,left],[right,192]]){
      const x=(a+b)/2;
      box(x,z+s*43,-1.7,b-a,2.4,86,0,0x0c2434);
      box(x,z+s*.12,.58,b-a,.46,.54,0,0x987651);
    }
    // Taper the ends into the channel. The green and red port lights
    // are physical markers on the wall, safely clear of the launch.
    for(const dir of [-1,1]){
      const x=dir<0?left:right;
      box(x-dir*2,z+s*8,-1.7,5.1,2.2,12,0,0x263850);
      box(x-dir*1.7,z+s*8,.51,5.7,.32,13.1,0,0x715351);
      box(x-dir*2,z+s*28,-1.7,5.9,1.77,34,0,0x263850);
      const u=x-dir*2.7,v=z+s*8.46;
      const paint=dir*s<0?0xc85542:0x317073;
      box(u,v,.83,2.4,.53,2.4,0,0x445771);
      box(u,v,1.36,1.87,1.7,1.87,.08,paint);
      box(u,v,3.06,1.73,.86,1.73,.08,0xf5dfb2);
      box(u,v,3.92,1.61,1.14,1.61,.08,paint);
      box(u,v,5.06,2.07,.27,2.07,0,0x20304a);
      box(u,v,5.33,1.36,1.21,1.36,.08,dir*s<0?0xff653b:0x4dffcc);
      box(u,v,6.54,1.8,.31,1.8,0,0x20304a);
      for(let j=0;j<(eco?2:6);j++){
        const a=x-dir*4.9;
        box(a,z+s*(15+5.73*j),-.36,.74,1.4,.78,.28,0x3c4656);
      }
    }
    box(s*185,-12,-1.7,38,2.35,248,0,0x102838);
    for(let i=0;i<32;i++){
      const x=-171+11*i,height=.56+rand()*1.24;
      if(x>left-4&&x<right+4)continue;
      box(x,z,.49,.577,1.31,.48,0,0xa79975);
      box(x,z+s*2.7,.76,9.91,height,4.23,0,palette[i%5]);
    }
  }
  for(const s of [-1,1])for(let row=0;row<(eco?2:3);row++){
    for(let i=0;i<41;i++){
      const x=-171+8.5*i+5*rand(),z=s*(52+row*24+rand()*12+(s===1?61:84));
      const w=4.8+5*rand(),h=(7+(8+row*7)*rand()+20*rand()**5)*(s<0?1.57:1.13);
      const a=rand()*.45-.23,hue=palette[i%5];
      if((x>21&&x<81&&s<0)||(x< -21&&x> -96&&s>0))continue;
      box(x,z,-1.7,w,h+1.7,7,a,hue);
      if(i%3===0)box(x,z,h,w*.66,2.4,5,a,hue);
      if(i%5===3){
        box(x,z,h,w+.41,.48,7.41,a,0x825c43);
        box(x,z,h-1.6,w+.12,.21,7.13,a,0x917456);
        box(x,z,h+.48,w*.52,1.2,3.8,a,hue);
      }
      if(i%6===0)box(x,z,h,.22,6.6,.22,0,hue);
    }
    for(let i=-6;i<=6;i++){
      const h=7+22*rand();
      box(s*(176+row*17+rand()*6),i*9,-1.7,6,h,8,rand(),palette[(i+6)%5]);
    }
  }
  const material=new T.ShaderMaterial({uniforms,toneMapped:false,
    vertexShader:`
    varying vec3 base;
    varying vec2 panes;
    varying vec3 world;
    varying float side;
    varying float offset;
    void main(){
      vec4 v=instanceMatrix*vec4(position,1.);
      world=v.xyz;
      offset=fract(instanceMatrix[3].x*.5667+instanceMatrix[3].z*.1386);
      base=pow(instanceColor,vec3(.4545));
      side=.85+normal.x*.13+normal.z*.18+normal.y*.28;
      // Roofs, cornices and sea walls are solid, even after dark.
      float h=length(instanceMatrix[1].xyz);
      float w=length(normal.x!=0.?instanceMatrix[2].xyz:instanceMatrix[0].xyz);
      panes=(normal.y!=0.||h<4.||w<1.)?vec2(-1.):uv*vec2(w*.9,h*.73);
      gl_Position=projectionMatrix*modelViewMatrix*v;
    }`,
    fragmentShader:`
    uniform sampler2D noiseMap;
    uniform float night,rain;
    ${haze}
    varying vec3 world;
    varying vec3 base;
    varying vec2 panes;
    varying float side;
    varying float offset;
    void main(){
      vec2 cell=abs(fract(panes)-.5);
      float light=texture2D(noiseMap,(floor(panes)+.5)/64.+vec2(offset),-8.).a;
      float glazed=step(.51,offset);
      float stripe=step(.92,offset);
      float level=smoothstep(.1,.82,world.y);
      vec2 fade=clamp(fwidth(panes)*.47,vec2(.001),vec2(.26));
      vec2 bars=smoothstep(vec2(.286,.16)-fade,vec2(.286,.16)+fade,cell);
      float pixels=(1.-bars.x)*(1.-bars.y);
      vec3 lamp=mix(vec3(.45,.756,.969),vec3(1.,.695,.341),step(.64,light));
      float line=step(.106,cell.y)*step(cell.y,.32);
      pixels=mix(pixels,(1.-bars.x)*(1.-bars.y*.53),glazed);
      vec3 col=base*side+vec3(.074,.131,.171)*glazed*pixels;
      float occupied=step(.781-.235*night,light);
      col+=lamp*mix(.046,.56+.42*night,occupied)*pixels*level;
      col+=line*stripe*.041;
      if(panes.x<0.)col=base*side;
      col*=.67+.34*smoothstep(-1.,8.,world.y);
      float mist=smoothstep(25.,183.,length(world-cameraPosition));
      vec3 air=mix(vec3(.652,.626,.714),vec3(.168,.158,.361),night);
      air+=vec3(.203,.032,.006)*(1.-abs(night*2.-1.));
      air=mix(air,seaHaze(night,rain),rain*.55);
      col=mix(col,air,mist*.88+rain*(.23-.13*mist));
      if(panes.x>=0.)col+=.22*night*lamp*occupied*pixels*level*mist;
      if(max(base.r,base.g)>.998)col=base+vec3(.11+.12*night);
      gl_FragColor=vec4(col,1.);
    }`});
  return visibleBatches(scene,[{geometry:new T.BoxGeometry(),material,name:'Far shore',
    list:boxes,renderOrder:70}]);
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
    span(-194,194,s<0?-330:194,s<0?-218:330);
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
  return {sun,water,noise,excluded:[sky,constellations],update(t,camera,night,inspect,rain=false){
    const eye=camera.position;
    sky.position.copy(eye);
    constellations.position.copy(eye);
    constellations.material.opacity=night*.86;
    constellations.visible=!rain&&night>.12;
    water.visible=!inspect;
    if(inspect)towers.visible=false;
    else {
      // Inspection hides the skyline without changing the last camera.
      // A repeated view may reuse the previous list without an upload.
      cull(camera,false);
      towers.visible=towers.count>0;
    }
    uniforms.t.value=t;
    uniforms.night.value=night;
    uniforms.rain.value=rain?1:0;
    scene.fog.color.lerpColors(dawn,dusk,night);
    scene.fog.color.r+=.14*(1-Math.abs(2*night-1));
    scene.fog.density=.0094+.0014*night;
    if(rain){
      scene.fog.color.lerp(mist,.62).lerp(mistNight,night*.78);
      scene.fog.density+=.0052;
    }
  },dispose(){noise.dispose();relief.dispose();}};
}
