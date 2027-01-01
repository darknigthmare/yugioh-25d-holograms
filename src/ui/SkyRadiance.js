import * as T from 'three';

// A prefiltered, linear half-float HDR image. The low roughness faces
// carry sky, skyline and the sun. Rougher faces broaden each lobe while
// conserving its integrated power. No cube cameras or six extra scene
// renders. The layout is the CubeUV sampler used by Three r180.
const roughness=[1,.8,2/3,8/15,.4,.305,.21,.1524,.1078];
const lookups=new Map();
const {clamp,smoothstep}=T.MathUtils;
const half=T.DataUtils.toHalfFloat;
const half1=half(1);
const cap=x=>clamp(x,0,1);

function directions(size){
  if(lookups.has(size))return lookups.get(size);
  const width=3*Math.max(112,size),height=4*size;
  let count=0;
  for(let n=size;n>=16;n/=2)count+=6*n*n;
  count+=6*6*16*16;
  const ray=new Float32Array(count*4),address=new Int32Array(count);
  let i=0;
  for(let mip=Math.log2(size);mip>=-2;mip--){
    const n=2**Math.max(4,mip);
    const originX=48*Math.max(0,4-mip),originY=4*(size-n);
    const rough=roughness[mip+2];
    for(let face=0;face<6;face++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=(2*x+1-n)/(n-2),v=(2*y+1-n)/(n-2);
      let a,b,c;
      switch(face){
        case 0:a=1;b=v;c=u;break;
        case 1:a=-u;b=1;c=-v;break;
        case 2:a=-u;b=v;c=1;break;
        case 3:a=-1;b=v;c=-u;break;
        case 4:a=-u;b=-1;c=v;break;
        case 5:a=u;b=v;c=-1;break;
      }
      const inv=1/Math.sqrt(1+u*u+v*v);
      ray[4*i]=a*inv;ray[4*i+1]=b*inv;ray[4*i+2]=c*inv;ray[4*i+3]=rough;
      address[i++]=4*(originX+(face%3)*n+x+width*(originY+(face>2?n:0)+y));
    }
  }
  const lookup={ray,address,width,height};
  lookups.set(size,lookup);
  return lookup;
}

// Horizon bands break up the reflection on steel. In
// enclosed rooms the same sky illuminates broad overhead light panels.
// No RGB channel is clamped to 1 until the final display transform.
export function radianceMap(ultra=false){
  const n=ultra?64:32;
  const {ray,address,width,height}=directions(n);
  const buffer=new Uint16Array(width*height*4);
  const image=new T.DataTexture(buffer,width,height,T.RGBAFormat,T.HalfFloatType);
  image.name='Ciel HDR · reflets et lumière diffuse';
  image.colorSpace=T.LinearSRGBColorSpace;
  image.mapping=T.CubeUVReflectionMapping;
  image.minFilter=image.magFilter=T.LinearFilter;
  image.generateMipmaps=false;
  image.userData.sharedCampaignResource=true;
  const last=new T.Vector3(),light=new T.Vector3();
  let time=-1,storm,interior,island,high,palette;
  function refresh(sun,night,rain=false,inside=false,coast=false,noon=0,arena=null){
    light.copy(sun).normalize();
    const hour=clamp(Math.round(night*32)/32,0,1);
    // Quantise fronts along with the sun. A slow drizzle should not send
    // an entire radiance probe to the GPU on every animation frame.
    const cover=clamp(Math.round(Number(rain)*24)/24,0,1);
    noon=coast?clamp(Math.round(noon*24)/24,0,1):0;
    if(time===hour&&storm===cover&&high===noon&&interior===inside&&island===coast&&palette===arena?.signature&&
        last.distanceToSquared(light)<.004)return false;
    palette=arena?.signature;
    last.copy(light);
    time=hour;storm=cover;interior=inside;island=coast;high=noon;
    const dusk=coast?(1-hour)*.91*(1-noon):4*hour*(1-hour);
    const day=1-hour,beam=inside?.045:1-.933*cover;
    const skyLight=inside?.65:(1-.32*cover)*(.92*day+.08);
    const dRed=(day*1.12+.19*hour)*beam;
    const dGreen=(day*(1.02-.47*dusk)+.32*hour)*beam;
    const dBlue=(day*(.86-.65*dusk)+.71*hour)*beam;
    for(let i=0;i<address.length;i++){
      const x=ray[4*i],y=ray[4*i+1],z=ray[4*i+2],rough=ray[4*i+3];
      const soft=rough*rough;
      const up=cap(.5+y/(.07+1.6*soft));
      const height=cap(y*(1-.63*soft)+.32*soft);
      const air=1-height,low=air*air;
      const spot=Math.max(0,1-(x*light.x+y*light.y+z*light.z));
      // The centre of a 16 px face falls between four rays. Integrate
      // over at least half a texel to avoid a dip as roughness changes.
      const spread=(rough>.2?.0051:.0016)+.218*soft*soft;
      const energy=.079/(spread*(1+spot/spread)**2)+.72/(1+spot*8.3);
      const stripe=inside?Math.abs(x*1.2-z*.31):Math.abs(y-.047)+.11*Math.abs(x-z);
      const lamp=(1-smoothstep(.04,.087+soft*.45,stripe))*(inside?1.32:hour*.81+.079)*(1.-.75*soft);
      const band=inside?.069:.022+.17*day;
      let r=band+up*(skyLight*(.07+.85*low+.61*dusk*air)-band);
      let g=band*1.057+up*(skyLight*(.315+.559*low-.16*dusk)-band*1.057);
      let b=band*1.29+up*(skyLight*(.878+.13*air-.39*dusk)-band*1.29);
      if(cover){
        const grey=.23*r+.64*g+.13*b;
        r+=(grey-r)*.59*cover;g+=(grey-g)*.58*cover;b+=(grey-b)*.53*cover;
      }
      const offset=address[i];
      if(arena){
        // The studio's hemisphere carries the colours sampled from the
        // active public Field. The light panel broadens with roughness,
        // and a lower strip reproduces the rail in grazing reflections.
        const {sky,floor,key,trim,shade}=arena;
        const below=.49*(1-up),above=.71*up;
        const edge=low*(1.-soft)*.14;
        const strip=(1.-smoothstep(.043,.16+soft*.45,Math.abs(y+.089)+.13*Math.abs(z)))*.39*(1.-soft*.64);
        const panel=.47*lamp+.137*energy;
        r=r*.47+sky.r*above+floor.r*below+shade.r*edge+key.r*panel+trim.r*strip;
        g=g*.47+sky.g*above+floor.g*below+shade.g*edge+key.g*panel+trim.g*strip;
        b=b*.47+sky.b*above+floor.b*below+shade.b*edge+key.b*panel+trim.b*strip;
      }
      buffer[offset]=half(Math.max(0,r+energy*dRed+lamp));
      buffer[offset+1]=half(Math.max(0,g+energy*dGreen+lamp*.865));
      buffer[offset+2]=half(Math.max(0,b+energy*dBlue+lamp*.768));
      buffer[offset+3]=half1;
    }
    image.needsUpdate=true;
    return true;
  }
  return {image,refresh};
}

// Scene-level lighting is inherited by existing and subsequently added
// standard and physical materials. An authored envMap always wins.
export function skyLight(scene,{eco=false,ultra=false,coast=false,gain=1,canvas}={}){
  if(eco||scene.environment)return null;
  const {image,refresh}=radianceMap(ultra);
  const previous=scene.environmentIntensity;
  scene.environment=image;
  // Independent studios have no campaign resource manager. Three rebuilds
  // the sampler after restoration, without regenerating the HDR pixels.
  const lost=()=>image.dispose();
  canvas?.addEventListener?.('webglcontextlost',lost);
  let closed=false;
  function update(sun,night,rain=false,inside=false,noon=0){
    if(closed||scene.environment!==image)return;
    const changed=refresh(sun,night,rain,inside,coast,noon);
    scene.environmentIntensity=gain*(inside?.268:.285-.067*night);
    return changed;
  }
  function studio(light,hemisphere,trim,shade){
    if(closed||scene.environment!==image||!light||!hemisphere)return;
    const key=light.color,sky=hemisphere.color,floor=hemisphere.groundColor;
    const signature=[key,sky,floor,trim,shade].map(c=>c.getHex()).join('.');
    scene.environmentIntensity=gain*.268;
    return refresh(light.position,0,0,true,false,0,{signature,key,sky,floor,trim,shade});
  }
  return {image,update,studio,dispose(){
    if(closed)return;
    canvas?.removeEventListener?.('webglcontextlost',lost);
    if(scene.environment===image){
      scene.environment=null;
      scene.environmentIntensity=previous;
    }
    image.dispose();
    closed=true;
  }};
}
