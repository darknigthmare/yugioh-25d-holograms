import * as T from 'three';
import { wetSurface } from './StarRain.js';
import { aquarium,lagoon,tank } from '../content/StarAquarium.js';

// The brushed metal, painted panels, membrane and promenade share
// one material. Use sRGB vertex paint from the city's relief workshop.
const vertex=`
  uniform float t,night;
  attribute vec4 finish;
  varying vec3 world,dye;
  flat varying float layer;
  void main(){
    layer=finish.w;
    world=position;
    vec3 n=normal;
    vec3 eye=normalize(cameraPosition-position);
    if(dot(n,eye)<0.)n=-n;
    vec3 r=reflect(-eye,n);
    float sun=max(0.,dot(n,normalize(vec3(.39,.75,-.53))));
    float blue=.5+.5*n.y;
    float shade=.725+.245*sun+.082*blue;
    vec3 pigment=finish.rgb/255.;
    vec3 day=shade*pigment;
    vec3 nightPaint=(.38+.24*blue)*pigment*vec3(.69,.832,1.);
    float wash=exp(-abs(position.y-1.42)*.84);
    nightPaint+=vec3(.018,.21,.289)*wash*blue;
    if(layer==1.||layer==2.){
      // Polished aluminium and the blue enamel of the risers.
      float rib=abs(sin(1.64*r.x+4.29*r.z+1.23*r.y));
      float sheen=pow(max(0.,r.y),2.1)*.36+.19*pow(rib,8.);
      day+=vec3(.153,.224,.258)*sheen;
      nightPaint+=vec3(.074,.312,.528)*sheen;
      float shine=pow(max(0.,dot(r,normalize(vec3(.434,.647,-.743)))),17.);
      day+=shine*.33;
      if(layer==2.)nightPaint+=vec3(.053,.133,.16)*wash;
    }
    if(layer==8.){
      // Backlighting shows the tension panels on the covered stands.
      day=pigment*(.811+.218*abs(n.y));
      nightPaint=pigment*vec3(.38,.575,.719);
    }
    dye=mix(day,nightPaint,night);
    if(layer==5.)dye=pigment*(1.+.118*night);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragment=`
  uniform float t,night,wet;
  uniform bool liveCourt;
  uniform sampler2D noiseMap;
  varying vec3 world,dye;
  flat varying float layer;
  float line(float d,float w){
    float aa=.6*fwidth(d)+.00013;
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  float groove(vec2 p,float width){
    vec2 d=min(fract(p),1.-fract(p));
    vec2 a=fwidth(p)*.65+.0001;
    vec2 k=1.-smoothstep(width-a,width+a,d);
    return max(k.x,k.y);
  }
  vec3 paving(vec3 paint){
    vec2 p=world.xz-vec2(${tank.x}.,${tank.z}.);
    float pool=length(p/vec2(${tank.rx},${tank.rz}));
    float smallPool=length((world.xz-vec2(${lagoon.x},${lagoon.z}))/vec2(${lagoon.rx},${lagoon.rz}));
    float edge=min((pool-1.)*6.37,(smallPool-1.)*2.35);
    vec2 u=(p+vec2(.325,.0))/vec2(.65,1.3);
    vec4 stone=texture2D(noiseMap,floor(u)*.0271);
    vec4 grain=texture2D(noiseMap,world.xz*.245);
    float seam=groove(u,.0094);
    vec3 tile=paint*(.823+.22*stone.g+.102*grain.g);
    float curb=12.-abs(p.x);
    float trim=line(edge,.186)+line(edge-.29,.027);
    float rail=1.-smoothstep(.73,.85,curb);
    vec3 navy=mix(vec3(.106,.236,.357),vec3(.073,.135,.243),night);
    vec3 ice=vec3(.265,.862,.942);
    tile=mix(tile,navy,rail*.61);
    tile*=1.-.232*seam;
    tile=mix(tile,navy,clamp(trim,0.,1.));
    float sweep=.5+.5*sin(p.y*2.6+t*.67);
    tile+=ice*(line(edge-.231,.026)+.19*line(edge-.533,.076))*(.47+.21*sweep);
    // The shadow of the two undulating roofs sweeps across the deck.
    float overhang=smoothstep(8.4,9.12,abs(p.x)-.126*sin(.52*p.y));
    float under=overhang*smoothstep(-8.57,-7.72,p.y)*(1.-smoothstep(16.11,16.98,p.y));
    float gate=(1.-smoothstep(1.63,2.27,abs(p.y+15.32)))*(1.-smoothstep(3.47,4.35,abs(p.x+7.)));
    float tribune=(1.-smoothstep(1.52,2.26,abs(p.y+10.133)))*(1.-smoothstep(8.17,8.94,abs(p.x+2.55)));
    float occlusion=(1.-smoothstep(.08,.84,edge))+.67*under+.55*gate+.811*tribune;
    tile*=max(.41,1.-occlusion*.347);
    float spill=exp(-max(0.,edge)*1.6);
    tile+=vec3(.0,.245,.391)*spill*(.48+.65*night);
    float wetDeck=wet*(1.-max(tribune,max(under,gate)));
    float gloss=.092+.58*wetDeck;
    float border=1.-smoothstep(.59,.87,curb);
    tile+=ice*.21*(night+.14)*border;
    // Grates and tactile lane at the boarding edge, beyond the field.
    float quay=p.y-16.961;
    float railBase=1.-smoothstep(.03,.81,abs(quay-.96));
    float drain=line(quay,.109),grate=smoothstep(.22,.3,abs(fract(p.x*7.36)-.5));
    tile*=1.-.24*railBase;
    tile=mix(tile,navy,drain*(.45+.53*grate)+line(quay-.278,.026)*.58);
    tile+=vec3(.581,.38,.103)*line(quay+.384,.041);
    tile=mix(tile,navy,.53*line(curb-.568,.083)*step(1.1,p.y+8.64));
    #ifndef ECO
      float reflectance=gloss*(.55+.42*grain.g);
      vec3 eyeRay=reflect(normalize(world-cameraPosition),vec3(.0,1.,.0));
      float glint=pow(max(0.,dot(eyeRay,normalize(vec3(.39,.46,-.75)))),21.);
      tile+=vec3(.376,.498,.55)*glint*reflectance*(1.-.59*night);
      tile+=(grain.a-.5)*.045;
      // Approximate a single reflected image of the luminous signs
      // on the wet stone. No additional pass or reflection texture.
      vec2 hit=p+eyeRay.xz*6.647/max(.08,eyeRay.y);
      float ripple=(grain.g-.51)*.65+(grain.g-grain.r)*.15;
      float lit=exp(-abs(abs(hit.x+ripple)-10.416)*.704);
      float towards=1.-smoothstep(2.76,3.8,abs(abs(hit.y-4.32)-6.41));
      vec3 signColor=mix(ice,vec3(.936,.408,.317),step(4.32,hit.y));
      tile+=signColor*(.074+.312*night)*lit*reflectance*towards;
      float sheen=wetDeck*(.328+.672*grain.g)*(1.-.66*seam);
      tile+=ice*sheen*exp(-abs(edge-1.071)*.932)*(.128+.093*night);
    #endif
    return tile;
  }
  vec3 arena(){
    vec2 p=world.xz-vec2(${aquarium.x}.,${aquarium.z});
    float d=length(p);
    float a=atan(p.x,p.y+.00001);
    float u=abs(fract(a*1.27323955+.5)-.5);
    float joint=1.-smoothstep(.005,.009+fwidth(u),u);
    vec3 metal=mix(vec3(.328,.458,.574),vec3(.114,.205,.316),night);
    vec3 navy=mix(vec3(.062,.161,.296),vec3(.027,.071,.139),night);
    vec3 cyan=vec3(.172,.821,.951);
    vec3 lamp=p.y<0.?vec3(.985,.511,.274):cyan;
    vec3 edge=mix(metal,navy,.56+.42*sin(d*31.));
    vec3 col=mix(navy,edge,smoothstep(3.48,3.54,d));
    col+=navy*line(d-3.661,.016);
    float ring=line(d-3.388,.023)+line(d-3.727,.031);
    float steps=abs(fract(a*15.2788745)-.5);
    float ph=.71+.183*cos(d*4.2-t);
    float marks=line(d-3.501,.058)*smoothstep(.18,.23,steps);
    col+=lamp*(ring*.76+marks*.71)*ph*(1.-joint);
    col+=vec3(.175,.274,.32)*exp(-abs(d-3.388)*14.)*night;
    // The projected table has its own interactive grid. Keep just the
    // circular perimeter underneath it and preserve the visit photograph.
    if(liveCourt)return col;
    // Two duelists face one another. Each side has five monster and
    // five spell / trap zones, with two extra monster zones in between.
    vec2 board=vec2(p.x/.746,abs(p.y)/.889);
    vec2 slot=abs(fract(board+.5)-.5);
    float frame=max(slot.x-.356,slot.y-.414);
    float row=step(.51,board.y)*step(board.y,2.49)*step(abs(board.x),2.492);
    float extra=step(abs(abs(board.x)-1.),.49)*step(board.y,.49);
    float border=line(frame,.012)*(row+extra);
    float dark=(1.-smoothstep(-.05,-.03,frame))*(row+extra);
    col+=vec3(.087,.122,.153)*dark;
    col+=mix(lamp,cyan,extra)*border*(.496+.117*night);
    col+=lamp*line(abs(p.y)-2.36,.017)*step(abs(p.x),1.804);
    col+=cyan*line(abs(p.x)-2.049,.011)*step(abs(p.y),2.251)*.5;
    float filament=exp(-abs(abs(p.x)-2.049)*23.)*step(abs(p.y),2.23);
    col+=cyan*filament*night*.146;
    col+=vec3(.108,.151,.208)*line(d-2.966,.018);
    col+=vec3(.147,.184,.198)*line(d-.312,.026);
    col+=cyan*line(length(vec2(p.x,p.y*.568))-.124,.016);
    return col;
  }
  void main(){
    vec3 col=dye;
    if(layer==6.)col=paving(col);
    if(layer==7.)col=arena();
    if(layer==8.){
      float seam=abs(fract(world.z*1.37+world.x*.073)-.5);
      col*=1.-.102*(1.-smoothstep(.001,.004+fwidth(seam),seam));
      col+=.036*texture2D(noiseMap,world.xz*.137).g;
    }
    if(layer==9.){
      vec2 uv=vec2(world.x+world.z,world.y)*8.68;
      float joint=groove(uv,.022);
      vec3 mosaic=texture2D(noiseMap,floor(uv)*.021).rgb;
      col*=.811+mosaic.g*.288+.178*joint;
    }
    if(layer==10.){
      vec3 view=normalize(cameraPosition-world);
      float wavy=sin(4.62*view.z+2.322*world.z+t*.37);
      float hue=.5+.5*sin(world.y*7.88+view.y+wavy*.57);
      float streak=.5+.5*sin(world.z*11.83+world.y*6.83+view.z*.3);
      col=vec3(.029,.188,.328)+vec3(.037,.323,.431)*hue;
      col+=vec3(.04,.275,.468)*pow(streak,6.);
      col+=.178*texture2D(noiseMap,world.yz*.184).ggg;
      col*=1.-night*.39;
    }
    if(layer==11.){
      float stains=texture2D(noiseMap,vec2((world.x+world.z)*.417,world.y*.062)).g;
      float tide=1.-smoothstep(-1.22,-.834,world.y+stains*.312);
      col*=.659+.55*stains;
      col=mix(col,vec3(.054,.281,.245),.594*tide);
      col+=vec3(.016,.194,.226)*exp(-abs(world.y+.128)*3.728);
    }
    #ifndef ECO
      if(layer==1.){
        float brush=dot(world,vec3(108.,351.,127.));
        col+=.043*sin(brush)*(1.-smoothstep(.47,2.1,fwidth(brush)));
      }
    #endif
    float range=length(cameraPosition-world);
    vec3 haze=mix(vec3(.751,.867,.952),vec3(.162,.191,.312),night);
    gl_FragColor=vec4(mix(col,haze,.76*smoothstep(27.,122.,range)),1.);
  }
`;

export function stadiumMetal(eco,noise){
  const uniforms={t:{value:0},night:{value:0},wet:{value:0},noiseMap:{value:noise},liveCourt:{value:false}};
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
    toneMapped:false,side:T.DoubleSide,defines:{ECO:eco},uniforms});
  return {material,draw(t,night,weather,liveCourt){
    uniforms.t.value=t;
    uniforms.night.value=night;
    uniforms.liveCourt.value=liveCourt;
    uniforms.wet.value=wetSurface(weather,.76);
  }};
}
