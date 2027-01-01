import * as T from 'three';
import { atmosphericLight } from './CampaignAtmosphere.js';
import { reflectionShader,reflectionUniforms } from './BayReflection.js';
import { islands,bridges } from '../content/BeaconStory.js';

// A seamless height field and its derivatives. Generate it once for the
// voyage so that the sky, the water and the cliffs share a weather scale.
export function weatherField(eco){
  const n=eco?128:256,heights=new Float32Array(n*n);
  let seed=81437;
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(let size=8,weight=.53;size<=n/2;size*=2,weight*=.53){
    const grid=Float32Array.from({length:size*size},random),mask=size-1;
    const at=(x,y)=>grid[(x&mask)+size*(y&mask)];
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=j*size/n,v=i*size/n,x=Math.floor(u),y=Math.floor(v);
      const a=T.MathUtils.smoothstep(u-x,0,1),b=T.MathUtils.smoothstep(v-y,0,1);
      const top=T.MathUtils.lerp(at(x,y),at(x+1,y),a);
      const base=T.MathUtils.lerp(at(x,y+1),at(x+1,y+1),a);
      heights[j+i*n]+=(T.MathUtils.lerp(top,base,b)-.5)*weight;
    }
  }
  const sample=(x,y)=>heights[(x&(n-1))+n*(y&(n-1))];
  const bytes=new Uint8ClampedArray(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n);
    bytes[i]=255*(.5+sample(x,y));
    bytes[i+1]=128+7*n*(sample(x+1,y)-sample(x-1,y));
    bytes[i+2]=128+7*n*(sample(x,y+1)-sample(x,y-1));
    bytes[i+3]=255*random();
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const common=/* glsl */`
  uniform sampler2D weather;
  uniform float time,night,dawn,overcast,rainfall,noon;
  uniform vec3 sun;
  varying vec3 world;
  vec3 air(float h){
    float t=max(0.,h);
    vec3 haze=mix(mix(vec3(.94,.294,.133),vec3(.86,.43,.251),dawn),vec3(.083,.092,.23),night);
    vec3 mid=mix(mix(vec3(.216,.165,.373),vec3(.137,.377,.65),dawn),vec3(.013,.031,.123),night);
    vec3 top=mix(mix(vec3(.026,.054,.191),vec3(.027,.134,.38),dawn),vec3(.003,.007,.036),night);
    haze=mix(haze,vec3(.73,.866,.961),noon);
    mid=mix(mid,vec3(.065,.31,.71),noon);
    top=mix(top,vec3(.026,.132,.401),noon);
    return mix(mix(haze,mid,smoothstep(.0,.35,t)),top,smoothstep(.22,.91,t));
  }
  vec3 sunlight(){
    vec3 beam=mix(mix(vec3(1.,.51,.19),vec3(1.,.753,.434),dawn),vec3(.283,.576,1.),night);
    return mix(beam,vec3(1.,.94,.76),noon)*(1.-.73*overcast);
  }
`;
const tone=/* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

const firmament=/* glsl */`
  ${common}
  ${atmosphericLight}
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    vec3 d=normalize(world);
    float h=max(.0,d.y),r=length(d-sun);
    vec3 sky=air(h);
    vec2 grid=d.xz*151./(.82+h);
    float seed=hash(floor(grid));
    float star=smoothstep(.977,.999,seed)*(1.-smoothstep(.0,.31,length(fract(grid)-.5)));
    sky+=night*star*(1.55+.33*sin(time*1.74+seed*837.))*smoothstep(.04,.31,h);

    // Low stratus and cirrus move at different speeds over the same dome.
    vec2 p=d.xz*vec2(.093,.17)/(h+.064);
    vec4 layer=texture2D(weather,p+vec2(time*.00124,.41));
    vec4 curls=texture2D(weather,p*3.1+.08*layer.rg-vec2(time*.0019,.22));
    float mass=.78*layer.r+.22*curls.r;
    float cover=smoothstep(.49,.607,mass)*smoothstep(.026,.192,h);
    float high=smoothstep(.54,.77,texture2D(weather,p*vec2(.76,3.8)-time*.00087).r);
    sky+=mix(vec3(.243,.147,.122),vec3(.036,.054,.093),night)*high*smoothstep(.015,.42,h);
    vec3 rim=mix(mix(vec3(1.11,.444,.187),vec3(1.,.771,.603),dawn),vec3(.104,.128,.269),night);
    vec3 core=mix(mix(vec3(.22,.113,.291),vec3(.397,.493,.65),dawn),vec3(.018,.021,.063),night);
    rim=mix(rim,vec3(1.09,1.095,1.16),noon);
    core=mix(core,vec3(.325,.464,.68),noon);
    vec3 cloud=mix(rim,core,smoothstep(.506,.68,mass+.08*layer.g));
    float edge=4.*cover*(1.-cover);
    float haze=exp(-r*3.81);
    cloud+=sunlight()*haze*(.63*edge+.08*curls.b);
    #ifdef CLOUD_VOLUME
      sky=mix(sky,airColumn(d,sun,night,overcast),.13);
      if(cloudSteps>0)cover*=.48;
    #endif
    sky=mix(sky,cloud,cover*.88);

    // Radial shafts are anchored to the disk, never the camera.
    vec2 axis=(d.xy-sun.xy)/max(r,.03);
    float veil=texture2D(weather,.22*axis+vec2(.002*time,.51)).r;
    float shaft=.18*smoothstep(.42,.68,veil);
    sky+=sunlight()*(.65+shaft)*(1.-night*.46)*haze*(1.-cover*.77);
    sky+=sunlight()*.45*exp(-r*14.)*(1.-cover*.57);
    float radius=mix(.047,.054,night);
    float body=1.-smoothstep(radius-.0013,radius+.0013,r);
    vec2 disk=(d.xy-sun.xy)/radius;
    float maria=texture2D(weather,disk*.22).r;
    vec3 moon=vec3(.739,1.08,1.43)*(1.26-.6*maria-.25*smoothstep(.58,1.,r/radius));
    vec3 sunDisk=mix(vec3(4.,2.,.57),vec3(7.,4.47,1.6),dawn);
    sky=mix(sky,mix(sunDisk,moon,night),body*(1.-.49*cover));
    sky+=sunlight()*.18*exp(-abs(r-radius)*42.);
    #ifdef CLOUD_VOLUME
      vec4 bank=cloudBank(d,sun,time,night,overcast,rim*1.35,core*.86);
      sky=sky*(1.-bank.a)+bank.rgb;
    #endif
    vec3 grey=mix(vec3(.269,.337,.44),vec3(.023,.037,.081),night);
    sky=mix(sky,grey*(1.71-1.42*mass)+.16*haze*sunlight(),overcast*.86);

    // Fixed distant ranges close gaps in the 3D terrain even from the
    // high dawn camera. Only the clouds move across these ridges.
    float ridge=texture2D(weather,d.xz*.78).r;
    float peak=.024+.152*ridge+.011*texture2D(weather,d.xz*3.51).r;
    float low=.013+.091*texture2D(weather,d.xz*1.41).r;
    vec3 mist=mix(air(.06),air(.34),.6)+sunlight()*haze*.18;
    sky=mix(sky,mist,1.-smoothstep(peak-.002,peak,d.y));
    sky=mix(sky,mix(mist,air(.49),.42),1.-smoothstep(low-.002,low,d.y));
    sky+=sunlight()*haze*.231*(1.-smoothstep(.0,.13,h));
    float highEye=smoothstep(24.,121.,cameraPosition.y);
    vec3 aerial=mix(air(.08),air(.51),smoothstep(-.44,.0,d.y));
    sky=mix(sky,aerial+.28*haze*sunlight(),highEye*(1.-smoothstep(-.12,.01,d.y)));
    gl_FragColor=vec4(sky,1.);
    ${tone}
  }`;

// The shoals follow the real promenade, the market slips, the garden
// spring and the outer keep. A ferry's foam follows its *moving* hull.
const sea=/* glsl */`
  ${common}
  ${reflectionShader}
  uniform vec2 vessels[2];
  uniform vec2 plazas[3];
  uniform vec4 spans[3];
  float hull(vec2 p) {
    vec2 q=vec2(dot(p,vec2(.9425,.3342)),dot(p,vec2(.3342,-.9425)));
    return length(max(abs(q)-vec2(2.9,.127),vec2(0.)))-.84;
  }
  float shore(vec2 p) {
    float island=min(length(p-plazas[0]),min(length(p-plazas[1]),length(p-plazas[2])))-17.02;
    float slips=length(max(abs(vec2(abs(p.x),p.y)-vec2(19.7,1.))-vec2(3.69,8.7),vec2(0.)));
    float headland=min(length(p-vec2(53.3,-22.47))-6.81,length(p-vec2(-52.,-38.8))-6.1);
    return min(island,min(slips,headland));
  }
  float spanDistance(vec2 p,vec4 span) {
    vec2 ab=span.zw;
    float t=clamp(dot(p-span.xy,ab)/dot(ab,ab),-.5,.5);
    return length(p-span.xy-ab*t);
  }
  void main(){
    vec3 ray=normalize(world-cameraPosition);

    vec2 p=world.xz;
    vec4 swell=texture2D(weather,p*.019+vec2(.003,-.002)*time);
    vec4 ripple=texture2D(weather,p*vec2(.038,.062)-vec2(.007,.018)*time+.092*swell.rr);
    vec4 chop=texture2D(weather,p*vec2(.11,.21)+vec2(.012,-.015)*time+.08*ripple.rr);
    float crossWave=cos(p.y*.91+p.x*.4+time*1.6);
    vec2 drift=(swell.gb-.5)*.136+(ripple.gb-.5)*.152+(chop.gb-.5)*.073;
    drift+=rainfall*.176*(chop.gb-.5);
    vec2 slope=vec2(-.0871*cos(p.x*.67+time*.9)-.0332*crossWave,-.07553*crossWave);
    // Average sub-pixel waves in the far field to avoid stripes in a pan.
    float distant=smoothstep(51.,119.,length(world-cameraPosition));
    slope=mix(slope,.063*(swell.gb-.5),distant*.88);
    vec3 normal=normalize(vec3(slope.x+drift.x,1.,slope.y+drift.y));
    vec3 reflected=reflect(ray,normal);
    float fresnel=.026+.785*pow(1.-clamp(-dot(ray,normal),0.,1.),4.);
    float glitter=clamp(dot(reflected,sun),0.,1.);
    float sparkle=pow(glitter,33.)*.31+pow(glitter,368.)*1.67;
    float coast=shore(p);
    float distanceToSpan=min(spanDistance(p,spans[0]),min(spanDistance(p,spans[1]),spanDistance(p,spans[2])));
    float shade=1.-smoothstep(1.8,4.44,distanceToSpan);
    float vessel=min(hull(p-vessels[0]),hull(p-vessels[1]));
    float edge=min(coast,vessel);
    float shallow=1.-smoothstep(.5,8.,coast+.67*(swell.r-.5));
    vec3 bay=mix(vec3(.003,.067,.129),vec3(.014,.319,.313),shallow*.84+.29*(swell.r-.5));
    bay*=1.-night*.7;
    vec3 water=mix(bay,air(max(.044,reflected.y)),fresnel);
    water=quayReflection(water,world,drift,fresnel);
    water+=sunlight()*sparkle*(1.-.55*night);
    water*=1.-.56*shade;
    water*=.52+.48*smoothstep(-.13,1.48,edge);

    // Lanterns reflect in narrow, broken trails below the companionways.
    float jitter=(ripple.r-.5)*2.1+(chop.r-.5)*.9;
    float strip=exp(-abs(distanceToSpan-3.18+jitter)*.926);
    float pots=exp(-abs(vessel-.56+jitter)*1.88);
    vec4 foamCells=texture2D(weather,p*vec2(.297,.536)+drift*.41+time*vec2(.019,.028));
    float streak=smoothstep(.494,.722,ripple.r+.64*(chop.r-.5)+.46*(foamCells.r-.5));
    float flicker=.14+.86*smoothstep(.35,.782,foamCells.r+.68*(chop.g-.5));
    water+=vec3(.972,.443,.113)*(strip+pots)*(.17+.84*night)*(.017+.39*streak*flicker);
    // Two narrow crests and a few scattered whitecaps away from land.
    float foam=edge+jitter*.34+.39*(foamCells.r-.5)+.124*sin(1.62*time+.67*p.y);
    float lace=(1.-smoothstep(.03,.31,abs(foam-.39)))+.44*(1.-smoothstep(.02,.17,abs(foam-.97)));
    float white=smoothstep(.777,.88,ripple.r)*smoothstep(.56,.78,chop.r);
    water+=vec3(.281,.529,.541)*(1.-.52*night)*(.42*white+lace*(.14+.84*streak+.17*foamCells.r));
    float surface=.83*(ripple.r-.5)+.6*(chop.r-.5)+.31*(foamCells.r-.5);
    water+=vec3(.028,.071,.089)*surface*(1.-night*.71);
    float caustic=1.-smoothstep(.0,.058,abs(swell.g-.5+.5*(chop.r-.5)));
    water+=vec3(.005,.042,.049)*caustic*shallow*(1.-night*.72);
    water*=1.-overcast*vec3(.23,.18,.09);
    water+=vec3(.058,.113,.173)*rainfall*smoothstep(.72,.92,chop.g+.19*chop.r)*(1.-distant);
    // Keep the water below the high portrait fly-over blue. Only the
    // horizon needs aerial perspective, not the ocean underneath the eye.
    float fog=smoothstep(54.,171.,length(world.xz-vec2(0.,-14.)));
    water=mix(water,air(.26),.58*fog);
    gl_FragColor=vec4(water,1.);
    ${tone}
  }`;

export function horizon(scene,time,{sun,night},eco){
  const noise=weatherField(eco);
  const uniforms={time,weather:{value:noise},sun:{value:sun},night:{value:night},dawn:{value:0},...reflectionUniforms(),
    overcast:{value:0},rainfall:{value:0},noon:{value:0},
    vessels:{value:[new T.Vector2(),new T.Vector2()]},
    plazas:{value:islands.map(({x,z})=>new T.Vector2(x,z))},
    spans:{value:bridges.map(({x,z,angle,length})=>new T.Vector4(x,z,
      Math.sin(angle)*(length-29),Math.cos(angle)*(length-29)))}
  };
  const sky=new T.Mesh(new T.SphereGeometry(290,32,14),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,fragmentShader:firmament
  }));
  sky.name='Le ciel du détroit';
  sky.renderOrder=99;
  sky.material.addEventListener('dispose',()=>noise.dispose());
  const segments=eco?54:92;
  const plane=new T.PlaneGeometry(420,420,segments,segments).rotateX(-Math.PI/2);
  const a=plane.attributes.position;
  const warp=v=>v*.36+v*.64*Math.pow(v/210,4);
  for(let i=0;i<a.count;i++)a.setXYZ(i,warp(a.getX(i)),0,warp(a.getZ(i))-14);
  const water=new T.Mesh(plane,new T.ShaderMaterial({
    uniforms,vertexShader:`
      uniform float time;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        world.y+=.13*sin(world.x*.67+time*.9)+.083*sin(world.z*.91+world.x*.4+time*1.6);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,fragmentShader:sea
  }));
  water.position.y=-2.3;
  water.name='Le chenal';
  water.renderOrder=90;
  scene.add(sky,water);
  return sky;
}

// Two connected ridgelines read as land even from the last aerial shot.
// Colors are baked at the vertices, the campaign lights supply the time of day.
export function headlands(scene,eco){
  const count=eco?146:222,positions=[],colors=[];
  const point=(p,c)=>{positions.push(...p);colors.push(...c);};
  const angle=i=>i*Math.PI*2/count;
  for(let k=0;k<2;k++){
    const palette=k===0?[0x314d64,0x325363,0x345368,0x5c7098,0xb7c5d3]:
      [0x424e76,0x544e77,0x736586,0x887b91,0xf2e5e9];
    const layers=[];
    for(let i=0;i<count;i++){
      const a=angle(i),p=a+k*2.35;
      const rough=Math.sin(27*p)*Math.cos(14*p)+.47*Math.sin(61*p);
      const crest=.31*Math.sin(p*5+1)+.28*Math.cos(p*9)+.14*Math.sin(p*17);
      const elevation=(k?26:14)+crest*(k?24:12)+rough*(k?5.4:3.34);
      const range=(k?140:99)+9*Math.sin(3*p)+4.81*Math.cos(8*p)+2.5*rough;
      const ring=[];
      for(let j=0;j<5;j++){
        const slope=[0,.24,.52,.78,1][j];
        const radius=range+slope*(k?27:18)+4*Math.cos(7*p+.81*j);
        const t=a+.016*Math.sin(13*p+j);
        const color=new T.Color(palette[j]);
        const y=j?elevation*slope+Math.sin(j*.78+p*29)*.81:-4.5;
        if(j===4&&y<(k?29:19))color.setHex(palette[3]);
        color.multiplyScalar(.84+.13*Math.cos(15*p-.71*j));
        ring.push([[Math.sin(t)*radius,y,Math.cos(t)*radius-14],color]);
      }
      layers.push(ring);
    }
    for(let i=0;i<count;i++){
      const row=layers[i],next=layers[(i+1)%count];
      for(let j=1;j<5;j++){
        for(const v of [row[j-1],row[j],next[j],row[j-1],next[j],next[j-1]])point(...v);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}));
  mesh.name='Les crêtes du détroit';
  scene.add(mesh);
}

// Shade the metal trim, coastal stone and footings without adding material
// batches. Position is projected in world units so small and large blocks
// have the same grain. Paving already has its own normal and inlay maps.
export function saltPatina(material,{weather,night},eco){
  material.onBeforeCompile=shader=>{
    shader.uniforms.weather=weather;
    shader.uniforms.tideNight=night;
    shader.vertexShader='varying vec3 coast;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      coast=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader='varying vec3 coast; uniform sampler2D weather; uniform float tideNight;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 rock=coast.xz+coast.y*vec2(.34,.88);
      vec4 patina=texture2D(weather,rock*.084);
      float worn=patina.r-.5;
      float fleck=${eco?'0.':'texture2D(weather,rock*.39).r-.5'};
      float brass=smoothstep(.15,.43,diffuseColor.r-diffuseColor.g)*smoothstep(.049,.18,diffuseColor.g-diffuseColor.b);
      float tideline=smoothstep(-2.31,-.62,coast.y+worn*.39);
      diffuseColor.rgb*=.72+.28*tideline;
      diffuseColor.rgb*=1.+worn*.218+fleck*.167;
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-.24*brass+worn*.18-.25*(1.-tideline),.22,.96);
      `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=mix(metalnessFactor,.52,brass);
      `).replace('#include <opaque_fragment>',`
      float brassRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      outgoingLight+=brass*(.1+.31*brassRim)*vec3(.914,.44,.121)*(.82+.29*tideNight);
      #include <opaque_fragment>
      `);
  };
}
