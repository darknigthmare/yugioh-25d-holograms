import * as T from 'three';
import { wetSurface } from './StarRain.js';
import { grain } from './StarValleyMaterial.js';

// The two halves of each clock record the actual duels in that district.
// Project all sixty marks, the star and the seals on one flush stone. The
// glossy inserts stay in world space even when a player orbits the clock.
const vertex=`
  varying vec2 at;
  varying vec3 viewer;
  void main(){
    at=position.xz;
    vec4 world=modelMatrix*vec4(position,1.);
    viewer=cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const fragment=`
  varying vec2 at;
  uniform vec2 wins;
  uniform float seconds,night;
  ${grain}
  const float tau=6.2831853;
  const vec3 silver=vec3(.817,.833,.839);
  #ifdef EAST
    const vec3 enamel=vec3(.086,.369,.376);
    const vec3 tint=vec3(.508,1.,.927);
    const vec3 metal=vec3(.614,.827,.781);
  #else
    const vec3 enamel=vec3(.559,.171,.171);
    const vec3 tint=vec3(1.,.748,.387);
    const vec3 metal=vec3(.886,.636,.37);
  #endif
  float aa;
  float line(float d,float w){
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  float panel(vec2 p,vec2 size,float r){
    vec2 d=max(abs(p)-size,0.);
    return 1.-smoothstep(r-aa,r+aa,length(d));
  }
  void main(){
    vec2 p=at;
    vec3 v=normalize(viewer);
    float r=length(p);
    aa=.6*fwidth(r)+.001;
    float angle=atan(p.x,-p.y+.00001)/tau;
    float a=angle+.5;
    float sector=fract(a*24.);
    float tile=fract(r*2.35);
    vec3 stone=vec3(.096,.159,.229);
    float rough=grain(p*4.876)-.5;
    float mortar=line(min(tile,1.-tile)/2.35,.007);
    mortar=max(mortar,line(min(sector,1.-sector)*r*.2618,.006));
    stone*=.974+.258*rough-mortar*.226;
    vec3 navy=mix(stone,enamel,.207);
    vec3 base=mix(navy,stone,smoothstep(3.13,3.98,r));
    // The light and machining on the metal follow the pedestal.
    float brush=sin(186.*r+.7*rough)*(1.-smoothstep(.007,.036,aa));
    float spec=pow(max(0.,dot(v,normalize(vec3(.26*sign(p.x),.55,.61)))),7.);
    vec3 plate=metal*(.764+.173*cos(2.*angle*tau)+.121*brush+.391*spec);
    float side=p.x<0.?wins.x:wins.y;
    float both=wins.x*wins.y;
    float beam=.5+.5*cos(tau*(angle*2.+seconds*.133));
    float flare=side*(.291+.341*beam)+both*.279;
    vec3 light=tint*(.679+flare+.21*night);
    float outer=max(line(r-5.31,.122),line(r-4.457,.052));
    base=mix(base,enamel,outer);
    float rim=max(line(r-5.18,.029),line(r-4.179,.053));
    rim+=line(r-4.277,.011)+line(r-5.381,.015)+line(r-3.816,.014);
    float major=line((fract(a*12.+.5)-.5)*2.277,.035);
    float notch=line((fract(a*60.+.5)-.5)*.49,.018)*line(r-4.892,.144);
    float tooth=abs(fract(a*12.+.5)-.5)*2.228+abs(r-4.201);
    float jewel=1.-smoothstep(.171-aa,.171+aa,tooth);
    rim=max(rim,max(notch,major*line(r-4.791,.258)));
    // A five-point inlay with a compass needle, followed by two arched
    // tracks. Each track ends at a numbered, enamelled seal.
    float q=(fract(angle*5.+.5)-.5)*tau/5.;
    vec2 wedge=vec2(abs(sin(q)),cos(q))*r;
    float star=dot(wedge,vec2(.951057,.309017))-1.029;
    float core=1.-smoothstep(.028-aa,.028+aa,star);
    vec3 gem=mix(navy,enamel,.34+.21*step(0.,q)+.2*side);
    base=mix(base,gem,core);
    rim=max(rim,line(star,.059));
    rim+=line(star+.165,.014);
    float ray=line(wedge.x,.01)*core;
    float halo=line(r-.99,.021)+line(r-1.11,.062);
    float dial=step(.51,abs(p.x))*line(r-3.562,.073);
    float pulse=dial*(.159+.72*side)+jewel+.42*line(star,.011)+.41*halo;
    pulse+=both*(.21+.53*beam)*max(line(star+.136,.019),ray);
    #ifdef EAST
      for(int i=0;i<3;i++){
        float f=tau*float(i)/3.;
        vec2 axis=vec2(sin(f),cos(f));
        vec2 orbit=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x))*.677);
        rim+=line(length(orbit)-.576,.019);
      }
    #else
      float hand=seconds*.114;
      pulse+=line(dot(p,vec2(cos(hand),sin(hand))),.066)*(1.-smoothstep(.115,.481,r));
    #endif
    rim+=line(abs(p.x)-.303,.017)*line(abs(p.y)-3.557,.116);
    float lamp=line(r-.167,.076);
    vec2 mark=vec2(abs(p.x)-3.57,p.y);
    float frame=panel(mark,vec2(.263,.336),.17);
    base=mix(base,plate,min(1.,rim));
    base=mix(base,enamel,frame);
    base=mix(base,navy,panel(mark,vec2(.245,.321),.106));
    float numeral=p.x<0.?abs(mark.x):abs(abs(mark.x)-.104);
    float symbol=line(numeral,.033)*line(mark.y,.226);
    symbol+=line(abs(mark.y)-.221,.029)*line(mark.x,.179);
    pulse=mix(pulse,min(symbol,1.)+.361*side,frame);
    vec3 dye=base*(1.-.357*night);
    dye=wetStone(dye,p,vec2(4.171,7.53),tint,seconds,night);
    dye=mix(dye,light,min(1.,pulse+lamp));
    gl_FragColor=vec4(dye,1.);
  }
`;

export function windRose(scene,site,eco,shared){
  const u={...shared,wet:{value:0}};
  const stone=new T.Mesh(new T.CircleGeometry(5.426,eco?44:68).rotateX(-Math.PI/2),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,toneMapped:false,
    uniforms:u,defines:{EAST:site.x>0}
  }));
  stone.position.set(site.x,.024,site.z);
  stone.name=site.title+' · rose des vents';
  scene.add(stone);
  return (range,weather)=>{
    stone.visible=range<96**2;
    u.wet.value=wetSurface(weather);
  };
}
