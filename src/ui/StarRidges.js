import * as T from 'three';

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
      const slope=(height[(i+3)%w]-height[(i+w-3)%w])*gain/6;
      gradient[i]=.53+.24*slope+.35*rock[i];
    }
    for(let x=0;x<w;x++){
      const line=height[x],end=Math.min(h,Math.round(line*h/.28));
      const twist=.48*drift[x]-.18+layer*.086+.22*(layer%2?1:-1);
      for(let y=row[x];y<end;y++){
        const level=(y+.5)*.28/h,gap=line-level;
        const i=(x+Math.round(gap*gain*twist)+w)%w;
        const j=(x+Math.round(y*.49+rock[i]*(eco?3:6))+w)%w;
        const k=(y*w+x)*4;
        const seam=rock[(x+3*y)%w];
        const exposed=gradient[i]+.31*rock[j]+.15*seam;
        const snow=(level-.151-rock[j]*.084+rock[i]*.043+.014*seam)*36;
        bytes[k]=Math.max(0,Math.min(255,235-58*layer+175*gap+24*drift[i]));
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
    vec3 shade=mix(vec3(.072,.208,.352),vec3(.029,.05,.145),night);
    vec3 slope=mix(vec3(.371,.526,.71),vec3(.17,.206,.371),night);
    vec3 snow=mix(vec3(.94,.947,.976),vec3(.51,.605,.83),night);
    vec3 sunset=vec3(.233,.028,-.044)*evening;
    slope+=sunset;
    vec3 stone=mix(shade,slope,.05+.34*distant+light*.43);
    stone=mix(stone,snow+sunset*1.52,surface.b*(.35+.59*light));
    float haze=.046+.37*distant+.16*(1.-smoothstep(.0,.085,d.y));
    vec3 air=mix(horizon,vec3(.48,.69,.978),.59*(1.-night));
    vec3 mountain=mix(stone,air,haze)+glow*vec3(.416,.35,.29);
    mountain=mix(mountain,mix(vec3(.54,.629,.727),vec3(.137,.172,.31),night),rain*(.38+.34*distant));
    float fog=smoothstep(.0,.029+.033*rain,altitude);
    return mix(seaHaze(night,rain),mix(sky,mountain,texel.a),fog);
  }`;
