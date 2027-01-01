import * as T from 'three';

// Angular distance and height share the same scale on the relief map.
// The noise period divides the circumference, so gullies continue smoothly
// across north. Keep the profile seed independent of the interior detail.
function erosion(){
  const field=new Float32Array(256*256);
  let seed=7835;
  for(let i=0;i<field.length;i++)field[i]=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1;
  return (x,y)=>{
    const u=Math.floor(x),v=Math.floor(y),p=u&255,q=(u+1)&255;
    const a=(v&255)*256,b=((v+1)&255)*256;
    x-=u;y-=v;
    x*=x*(3-2*x);y*=y*(3-2*y);
    const t=field[a+p]+(field[a+q]-field[a+p])*x;
    return t+(field[b+p]+(field[b+q]-field[b+p])*x-t)*y;
  };
}

// A cylindrical relief map in four passes, from the wooded foothills to
// the highest summits. Pack depth, exposed rock, snow and sky coverage.
// The sun and haze are evaluated in the sky shader, not baked into the map.
export function ridgeMap(eco){
  const w=eco?1536:3072,h=eco?72:144;
  const bytes=new Uint8Array(w*h*4);
  let seed=762;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const height=new Float32Array(w),rock=new Float32Array(w),drift=new Float32Array(w);
  // Midpoint displacement on a ring keeps the north seam closed. Skip
  // the last set of random midpoints on eco so every pass keeps its seed.
  function relief(field,step,scale,decay){
    for(let i=0;i<w;i+=step)field[i]=(random()-.5)*scale;
    while(step>1){
      scale*=decay;
      const half=step/2;
      for(let i=0;i<w;i+=step){
        field[i+half]=.5*(field[i]+field[(i+step)%w])+(random()-.5)*scale;
      }
      step=half;
    }
    if(eco)for(let i=0;i<w;i++)random();
  }
  // Paint only the visible strips between successive silhouettes, from
  // the base up. The angular profile is independent of the cloud clock.
  const row=new Uint16Array(w),gradient=new Float32Array(w);
  const gain=w/(2*Math.PI);
  const slopeNoise=erosion();
  const scale=256/w;
  const belt=.28*gain/h*scale;
  for(let layer=3;layer>=0;layer--){
    const step=(eco?64:128)*(layer===0?2:1);
    relief(height,step,.085-.012*layer,.62);
    relief(rock,eco?16:32,1,.69);
    relief(drift,eco?32:64,1,.68);
    const top=.156-.044*layer;
    for(let i=0;i<w;i++){
      const a=i/gain;
      const crest=1-Math.abs(Math.sin(a*7+layer*3.84-.35+.48*Math.sin(a*3)));
      const peak=1-Math.min(1,Math.abs(a-Math.PI-.081)*7.4);
      height[i]+=top+(.068-.013*layer)*crest*crest+.011*rock[i]+(layer===0?.049*peak*peak:0);
    }
    for(let i=0;i<w;i++){
      const step=eco?7:14;
      const slope=(height[(i+step)%w]-height[(i+w-step)%w])*gain/(2*step);
      gradient[i]=.53+.29*slope+.25*rock[i];
    }
    for(let x=0;x<w;x++){
      const line=height[x],end=Math.min(h,Math.round(line*h/.28));
      const twist=.38*drift[x]+.39*(layer%2?1:-1);
      for(let y=row[x];y<end;y++){
        const level=(y+.5)*.28/h,gap=line-level;
        const u=(x+.5)*scale,v=(y+.5)*belt+layer*11;
        const fracture=slopeNoise(u*2+v*.78,v*1.52);
        const wind=slopeNoise(u+fracture*.23,v*.63);
        const fold=slopeNoise(u*4-v*2.35+wind*1.91,v*3.13);
        const gravel=slopeNoise(u*8+v*1.3+fold,v*9.34);
        const hill=gap*gain*(twist+.36*wind)+gain*(.005*fracture+.003*fold);
        const i=(x+Math.round(hill)+w)%w;
        const j=(x+Math.round(y*.82+rock[i]*(eco?4:8))+w)%w;
        const k=(y*w+x)*4;
        const canopy=.15*gravel+.28*fold+.32*fracture+.36*wind;
        const steeps=gradient[i]+.31*rock[j]+.21*wind+.15*fold+.068*gravel;
        const exposed=layer<2?steeps:.47+.39*canopy+.067*gradient[i];
        const snow=(level-.173+wind*.033+fracture*.019+fold*.011+gravel*.008+rock[i]*.024)*68;
        bytes[k]=Math.max(0,Math.min(255,228-65*layer+336*gap+16*drift[i]+12*canopy));
        bytes[k+1]=Math.max(0,Math.min(255,exposed*255));
        bytes[k+2]=Math.max(0,Math.min(255,snow*255));
        bytes[k+3]=255;
      }
      row[x]=Math.max(row[x],end);
    }
  }
  const map=new T.DataTexture(bytes,w,h);
  map.wrapS=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export const ridgeShader=`
  uniform sampler2D relief;
  vec3 summits(vec3 d,float altitude,vec3 sky,vec3 horizon,float glow,float evening){
    if(altitude>.28||altitude<=0.)return sky;
    float u=atan(d.x,d.z)*.15915494+.5;
    vec2 uv=vec2(u,altitude/.28);
    // When the camera crosses north, ignore the jump from U=1 to U=0.
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    vec4 texel=textureGrad(relief,uv,vec2(fract(dx.x+.5)-.5,dx.y),vec2(fract(dy.x+.5)-.5,dy.y));
    vec3 surface=texel.rgb/max(.001,texel.a);
    float distant=surface.r;
    float side=dot(vec2(d.z,-d.x),lightDir.xz);
    float facing=mix(1.-surface.g,surface.g,smoothstep(-.4,.4,side));
    float light=smoothstep(.22,.91,facing);
    vec3 shade=mix(vec3(.061,.191,.295),vec3(.026,.05,.135),night);
    vec3 slope=mix(vec3(.389,.518,.644),vec3(.17,.206,.371),night);
    vec3 snow=mix(vec3(.94,.947,.976),vec3(.51,.605,.83),night);
    vec3 sunset=vec3(.233,.028,-.044)*evening;
    slope+=sunset;
    vec3 stone=mix(shade,slope,.087+.197*distant+light*.59);
    stone=mix(stone,snow+sunset*1.52,surface.b*(.35+.64*light));
    vec3 spruce=mix(vec3(.043,.142,.199),vec3(.287,.44,.334),light);
    spruce=mix(spruce,vec3(.032,.068,.114)+vec3(.076,.097,.125)*light,night);
    stone=mix(spruce,stone,smoothstep(.15,.55,distant));
    float haze=.106+.53*distant+.16*(1.-smoothstep(.0,.085,d.y));
    vec3 air=mix(horizon,vec3(.48,.69,.978),.59*(1.-night));
    vec3 mountain=mix(stone,air,haze)+glow*vec3(.416,.35,.29);
    mountain=mix(mountain,mix(vec3(.54,.629,.727),vec3(.137,.172,.31),night),rain*(.38+.34*distant));
    float fog=smoothstep(.0,.029+.033*rain,altitude);
    return mix(seaHaze(night,rain),mix(sky,mountain,texel.a),fog);
  }`;
