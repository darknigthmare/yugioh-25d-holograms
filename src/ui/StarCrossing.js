import { quayPaving } from './StarQuayPaving.js';

// The avenue is pedestrianised during the tournament. Paint, drains and
// tactile paving must stay put under rain, ACES, shadows and the wet pass.
// Compute the markings in metres instead of stretching them over tile UVs.
export const surfaceGLSL=`
  float band(float distanceFromCentre,float halfWidth,float aa){
    return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(distanceFromCentre));
  }
  ${quayPaving}
  vec3 avenue(vec2 p){
    vec2 a=abs(p);
    vec2 edge=fwidth(p)*.54+.0004;
    // Both ends are closed to motor traffic for the tournament. The
    // angled approach and the bollard line stop before the two galleries.
    float cut=p.y+3.-1.25*smoothstep(9.75,16.9,a.x);
    float road=abs(cut);
    vec2 metro=p*vec2(1.34,2.);
    metro.x+=.5*mod(floor(metro.y),2.);
    vec2 uv=fract(metro);
    vec2 joint=min(uv,1.-uv);
    vec2 seam=smoothstep(vec2(.006)-edge,vec2(.006)+edge,joint);
    vec4 chip=texture2D(streetNoise,(floor(metro)+.5)/256.,-6.);
    vec4 dust=texture2D(streetNoise,p*.15);
    vec4 grit=texture2D(streetNoise,p*1.28);
    float grain=.47*grit.b+.27*grit.a+.26*dust.g;
    vec3 pearl=mix(vec3(.337,.347,.355),vec3(.445,.439,.418),chip.a);
    pearl*=.67+.33*seam.x*seam.y;
    float plinth=band(a.x-3.28,.22,edge.x);
    vec3 stone=pearl*mix(vec3(1.),vec3(.655,.762,.856),1.-smoothstep(2.94,3.04,a.x));
    stone=mix(stone,vec3(.103,.14,.181),plinth);
    float roof=band(road-3.47,.118,edge.y);
    float gully=roof*band(fract(p.x*15.)-.5,.153,min(.3,edge.x*13.));
    stone=mix(stone,vec3(.17,.18,.18),roof*.77);
    stone*=1.-.81*gully;
    float guide=band(a.x-3.93,.155,edge.x)+band(road-4.1,.155,edge.y);
    guide*=1.-smoothstep(16.48,16.6,a.x);
    float pips=band(fract(p.x*14.)-.5,.3,min(.29,edge.x*13.))*band(fract(p.y*14.)-.5,.3,min(.29,edge.y*13.));
    stone=mix(stone,vec3(.76,.418,.068)*(.72+.6*pips),min(1.,guide)*.91);
    float gritLight=.58+.6*grain+.2*dust.r;
    stone*=gritLight;
    if(road>3.32+edge.y||a.x>16.62+edge.x)return stone;
    float tracks=band(fract((cut-1.)*.62)-.5,.16,.17);
    vec3 asphalt=vec3(.078,.093,.119)*(.31+1.23*grain+.21*dust.g-.09*tracks);
    float paint=band(road-3.01,.058,edge.y);
    float dashed=band(fract(p.x*.31)-.5,.26,min(.25,.31*edge.x));
    paint+=band(cut,.048,edge.y)*dashed;
    float crossing=band(a.x-6.43,1.59,edge.x);
    paint*=1.-band(a.x-6.43,2.1,edge.x);
    paint+=crossing*band(fract(cut/.78)-.5,.256,min(.25,edge.y/.78))*band(cut,2.75,edge.y);
    paint+=band(a.x-9.17,.145,edge.x)*band(cut-1.42*sign(p.x),1.31,edge.y);
    float end=band(a.x-15.44,1.,edge.x);
    float wedges=band(fract((a.x+.72*road)*1.41)-.5,.23,min(.21,edge.y+edge.x));
    paint=mix(paint,.66*wedges,end);
    asphalt=mix(asphalt,vec3(.675,.688,.648),min(1.,paint)*smoothstep(.15,.43,grain));
    return mix(asphalt,stone,max(smoothstep(3.28-edge.y,3.28+edge.y,road),
      smoothstep(16.59-edge.x,16.59+edge.x,a.x)));
  }`;

export function citySurface(shader){
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 local=quayWorld.xz;
      bool crossing=abs(local.x)<18.998&&abs(local.y)<18.998&&abs(quayWorld.y+.004)<.001;
      vec2 quay=vec2(abs(local.x)-120.,local.y);
      bool promenade=all(lessThanEqual(abs(quay),vec2(18.001)))&&abs(quayWorld.y+.005)<.0008;
      vec2 hall=quay-vec2(0.,24.);
      bool interior=all(lessThanEqual(abs(hall),vec2(7.001,6.001)))&&abs(quayWorld.y+.004)<.0008;
      vec2 deck=vec2(abs(local.x),local.y);
      bool canal=local.y<3.12&&abs(quayWorld.y+.01)<.00046;
      bool square=local.y>14.081&&local.y<52.805&&local.x>68.71&&local.x<99.99&&abs(quayWorld.y+.003)<.00038;
      bool bridge=abs(quayWorld.y+.0075)<.0005&&(
        (deck.x>18.99&&deck.x<102.21&&abs(deck.y-11.)<3.21)||
        (abs(deck.x-60.)<10.001&&abs(deck.y-20.)<17.01));
      if(crossing)diffuseColor.rgb=avenue(local);
      if(promenade)diffuseColor.rgb=quayFloor(quay,local.x>0.);
      if(interior)diffuseColor.rgb=hallFloor(hall,local.x>0.);
      if(canal)diffuseColor.rgb=canalFloor(deck,local.x>0.);
      if(square)diffuseColor.rgb=clockFloor(local-vec2(87.,36.));
      if(bridge)diffuseColor.rgb=bridgeFloor(deck,local.x>0.);`)
    .replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      if(crossing||promenade||bridge||interior||canal||square){
        metalnessFactor=interior?.093:.018;
        roughnessFactor=interior?.53:.86-.32*wetPaving.x;
      }`)
    .replace('#include <normal_fragment_maps>',`
      if(!crossing&&!promenade&&!bridge&&!interior&&!canal&&!square){
        #include <normal_fragment_maps>
      }`);
}
