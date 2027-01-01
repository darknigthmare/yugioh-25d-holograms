// Shared three-dimensional fields use local coordinates so the grit
// follows each surface when the mills or sluice wheels turn.
export const grain=`
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float grain(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float crease(float v,float width){
    float pixel=max(.01,fwidth(v));
    return (1.-smoothstep(width-pixel*.33,width+pixel*.82,abs(v)))*(1.-smoothstep(.72,2.1,pixel));
  }
  // The posts either side of the northern gate throw two streaks of
  // their field colour onto wet paving. Follow the eye across puddles
  // without a second camera or texture fetch.
  uniform float wet;
  varying vec3 viewer;
  vec3 wetStone(vec3 stone,vec2 xz,vec2 gate,vec3 accent,float t,float night){
    if(wet<.01)return stone;
    float dist=length(viewer);
    vec3 ray=viewer/max(.001,dist);
    float grazing=1.-abs(ray.y);
    float mask=grain(xz*vec2(.543,.719));
    float wetness=wet*(.21+.79*smoothstep(.22,.74,mask));
    float wave=.0;
    if(wet>.95&&dist<14.&&t>.001){
      vec2 cell=xz*1.377;
      float seed=hash(floor(cell));
      float tick=fract(seed*6.79+t*(.81+.88*seed));
      vec2 d=fract(cell)-.5-(vec2(seed,fract(seed*36.82))-.5)*.51;
      float impact=length(d)-tick*.261;
      wave=(1.-smoothstep(.012,.036,abs(impact)))*(1.-tick)*(1.-smoothstep(6.,14.,dist));
    }
    vec2 puddle=xz+vec2(.76*mask-.38,wave*.311);
    vec2 shine=puddle-ray.xz*(2.76+mask)/max(.18,abs(ray.y));
    vec2 delta=(vec2(abs(shine.x),shine.y)-gate)/vec2(1.65,7.15);
    float beam=1./(1.+dot(delta,delta));
    vec3 tint=mix(vec3(.337,.496,.619),vec3(.143,.239,.418),night);
    vec3 sky=vec3(.087,.113,.197)*wave+tint*(.239+.47*grazing*grazing);
    return mix(stone,stone*vec3(.586,.652,.679)+sky*.594+accent*beam*(.273+.315*night),wetness);
  }
`;
