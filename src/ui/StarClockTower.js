import * as T from 'three';
import { wetSurface } from './StarRain.js';
import { clockBasin } from '../content/StarClockSquare.js';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';

const tau=Math.PI*2;
const steel=0x51677b,polished=0xb6cbd3,graphite=0x183048,sea=0x19526a;
const pearl=0xe6e6db,bronze=0xb8834c,cream=0xffe6b6,led=0xd4f8ff,copper=0xab392b;
const porcelain=3,water=4,granite=6;
const cardinal=[0,1,2,3],sides=[-1,1];
const {x,z,r}=clockBasin;
export const clockHeight=7.49;
const depth=1.727,minuteRadius=1.283;
const dialAxes=[[0,1],[1,0],[0,-1],[-1,0]];

// An eight-sided casing surrounds the movement. Each group of hands
// is authored in its own local face. All twelve hands then turn in
// one draw call around the same instants, including during a saved photo.
function dial(work,side,close){
  const [s,c]=dialAxes[side];
  const at=(u,v,d)=>[c*u+s*(depth+d),clockHeight+v,c*(depth+d)-s*u];
  const f=work.plane(at);
  const n=f.eco?32:64;
  if(!close){
    f.ring(0,0,-.224,1.612,.067,polished,metal,.208,n);
    f.ring(0,0,-.016,1.545,.112,graphite,metal,.113,n);
    f.ring(0,0,.097,1.433,.061,bronze,metal,-.062,n);
    f.ring(0,0,.035,1.372,.041,steel,metal,-.021,n);
    f.ring(0,0,.014,1.333,1.333,0xfff2d7,porcelain,0,n);
    f.ring(0,0,.035,.092,.092,graphite,metal,.112,12);
    f.ring(0,0,.145,.056,.056,bronze,metal,.026,10);
    for(let i=0;i<60;i+=f.eco?5:1){
      const a=i*tau/60,major=i%5===0,u=Math.sin(a),v=Math.cos(a);
      const h=major?1.136:1.215;
      f.strip(h*u,h*v,minuteRadius*u,minuteRadius*v,.022,major?.052:.021,graphite);
    }
    // Top two bits store orientation. The next pair selects hour,
    // minute or seconds. The surface occupies the bottom three bits.
    const short=32*side+8,long=short+8,second=short+16;
    f.cut(0,.381,.047,.16,.956,.012,graphite,short);
    f.strip(0,-.22,0,.624,.046,.069,graphite,short);
    f.cut(0,.567,.079,.119,1.326,.009,graphite,long);
    f.strip(0,-.28,0,.941,.078,.054,graphite,long);
    f.strip(0,-.365,0,1.265,.102,.024,copper,second);
    f.ring(0,-.292,.102,.058,.058,copper,second,0,9);
    return;
  }
  f.ring(0,0,.095,1.511,.021,cream,lamp,0,n);
  f.ring(0,0,.023,1.308,.017,sea,0,0,n);
  f.ring(0,0,.024,.809,.014,bronze,metal,0,n);
  if(!f.eco)f.ring(0,0,.024,.788,.008,steel,0,0,n);
  f.star(0,.521,.024,.111,.011,bronze,metal);
  for(const d of sides)f.strip(.127*d,.51,.339*d,.51,.024,.014,bronze);
  const glyphs=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(const [i,name] of glyphs.entries()){
    const a=i*tau/12,u=Math.sin(a),v=Math.cos(a);
    const roman=work.plane((x,y,d)=>at(v*x+u*(y+.983),-u*x+v*(y+.983),d));
    const widths=Array.from(name,h=>h==='I'?.068:.154);
    let offset=-widths.reduce((x,y)=>x+y)*.5;
    for(const [j,g] of [...name].entries()){
      const width=widths[j],centre=offset+width*.5;
      if(g==='I')roman.panel(centre,0,.033,.036,.201,graphite);
      else{
        roman.strip(centre-.061,.097,g==='X'?centre+.061:centre,-.097,.033,.036,graphite,0);
        roman.strip(centre+.061,.097,g==='X'?centre-.061:centre,-.097,.033,.019,graphite,0);
      }
      offset+=width;
    }
    if(!f.eco)for(const d of sides)roman.panel(0,d*.102,.032,offset*2,.013,graphite);
    f.cut(1.471*u,1.471*v,.076,.061,.061,.051,cream,lamp);
  }
  if(f.eco)for(let i=0;i<60;i++)if(i%5){
    const a=i*tau/60,u=Math.sin(a),v=Math.cos(a);
    f.strip(1.215*u,1.215*v,minuteRadius*u,minuteRadius*v,.022,.021,graphite);
  }
}

function casing(work){
  const f=work.plane();
  const turn=(levels,n=8)=>profile(f,levels.map(([y,r,c,m])=>[y,0,0,r,r,c,m]),n);
  // Tapered pole, flared capital, eaves and glass hip roof.
  turn([[.32,1.347],[.659,1.28,steel,metal],[.769,1.37,pearl],[.863,1.4,bronze,metal],
    [1.052,1.354,sea,metal],[1.113,1.407,polished,metal],[1.155,1.395,pearl],[1.155,1.245,pearl],
    [1.06,1.209,steel,metal],[1.057,.687,0x337daa,water],[1.286,.687,graphite],
    [1.398,.616,polished,metal],[1.462,.52,bronze,metal],[2.14,.456,sea,metal],
    [2.242,.427,graphite,metal],[4.91,.307,steel,metal],[5.41,.664,polished,metal],
    [5.516,1.343,graphite,metal],[5.708,1.747,steel,metal],[5.784,1.815,polished,metal],
    [5.861,1.742,bronze,metal],[5.929,1.679,graphite],[9.041,1.679,graphite],
    [9.165,1.878,polished,metal],[9.217,1.899,cream,lamp],[9.263,1.941,graphite,metal],
    [9.377,1.953,sea,metal],[9.464,1.804,bronze,metal],[9.893,.805,0x287a95,crystal],
    [9.974,.664,polished,metal],[10.082,.605,graphite],[10.14,.234,bronze,metal],[10.63,0,polished,metal]]);
  // Eight ribs weld the rim to the pole and continue the mast silhouette
  // on the four diagonals between faces of the casing.
  for(let i=0;i<8;i++){
    const a=i*tau/8,s=Math.sin(a),c=Math.cos(a);
    const g=work.plane((u,y,d)=>[u*c+d*s,y,d*c-u*s]);
    const sections=[[1.43,.501,.086],[2.15,.502,.066],[4.59,.369,.04],[4.98,.465,.05],
      [5.25,.821,.056],[5.58,1.34,.075]];
    for(let k=1;k<sections.length;k++){
      const [y,d,w]=sections[k-1],[v,t,h]=sections[k];
      const p=(u,y,r)=>[u*c+r*s,y,r*c-u*s];
      g.face(p(-w,y,d),p(w,y,d),p(h,v,t),p(-h,v,t),i%2?bronze:polished,metal);
      for(const q of sides)g.face(p(q*w,y,d),p(q*h,v,t),p(q*h,v,t-.13),p(q*w,y,d-.13),steel,metal);
      if(i%2===0)g.face(p(-.016,y,d+.004),p(.016,y,d+.004),
        p(.016,v,t+.004),p(-.016,v,t+.004),led,lamp);
    }
    if(i%2){
      g.plaque(0,7.529,1.509,.584,3.257,.112,sea,metal,.059);
      for(const q of sides)g.panel(q*.217,7.529,1.63,.042,3.163,polished,metal);
      g.panel(0,7.529,1.631,.044,2.911,cream,lamp);
      g.cut(0,7.529,1.636,.39,.69,.113,polished,metal);
      g.cut(0,7.529,1.753,.221,.481,.045,0x92e4f6,crystal);
    }
  }
  for(const side of cardinal)dial(work,side,false);
}

function basin(work){
  const f=work.plane(),n=f.eco?48:96;
  profile(f,[
    [-.089,r-.21],[.124,r-.21,steel,metal],[.174,r-.14,graphite],[.374,r-.14,graniteStone,granite],
    [.394,r-.081,sea,metal],[.43,r-.078,led,lamp],[.478,r,steel,metal],
    [.546,r,polished,metal],[.628,r-.058,0xb7bdbe,granite],[.628,3.627,pearl,granite],
    [.593,3.589,0x93a2a8,granite],[.502,3.589,sea],[.471,3.589,led,lamp],
    [.416,3.589,steel,metal],[.416,.075,0x4abfd6,water]
  ].map(([y,r,c,m])=>[y,0,0,r,r,c,m]),n);
}
const graniteStone=0x788c94;

function detail(work){
  const f=work.plane(),n=f.eco?12:24;
  for(let j=0;j<12;j++){
    const a=j*tau/12,c=Math.cos(a),s=Math.sin(a);
    // Jets depart just above the submerged sockets in the upper bowl.
    const u=1.01*c,v=1.01*s;
    profile(f,[[1.022,u,v,.12,.12],[1.093,u,v,.094,.094,bronze,metal],
      [1.121,u,v,.071,.071,polished,metal],[1.121,u,v,0,0,steel,metal]],6);
    // Flush bronze medallions in the granite coping.
    const badge=work.plane((x,y,d)=>[c*(3.785+y)-s*x,.631+d,s*(3.785+y)+c*x]);
    badge.ring(0,0,0,.127,.127,graphite,metal,0,n);
    badge.ring(0,0,.003,.121,.016,bronze,metal,0,n);
    badge.star(0,0,.006,.083,.012,bronze,metal);
  }
  for(const side of cardinal)dial(work,side,true);
}

// The second hand is intentionally independent from the sampled weather.
// Morning, dusk and midnight have a distinct reading in the photo menu.
export function clockTime(slot,t){
  if(typeof slot==='number')return slot*60%43200;
  const base=slot==='night'?0:slot==='sunset'?18*3600+19*60:10*3600+10*60;
  return (base+t)%43200;
}
// Eight-bit surface code packs the clock hand's index and orientation.
// Light and metal are evaluated at vertices except for the water and
// the joints running between individual stones around the fountain.
const vertex=`
  uniform float clock,second,night,wet;
  attribute vec4 finish;
  varying vec3 pigment,local,eye;
  flat varying float layer;
  void main(){
    float code=finish.a;
    layer=mod(code,8.);
    vec3 p=position;
    if(code>=8.){
      float i=floor(code/32.);
      float hand=mod(floor(code/8.),4.);
      float period=hand==1.?43200.:hand==2.?3600.:60.;
      float phase=fract((hand==3.?second:clock)/period)*6.28318530718;
      float st=sin(phase),ct=cos(phase);
      vec2 right=i==0.?vec2(1.,0.):i==1.?vec2(0.,-1.):i==2.?vec2(-1.,0.):vec2(0.,1.);
      float u=dot(p.xz,right),v=p.y-${clockHeight};
      p.xz+=right*(u*ct+v*st-u);
      p.y+=v*ct-u*st-v;
    }
    local=p;
    vec4 world=modelMatrix*vec4(p,1.);
    eye=cameraPosition-world.xyz;
    vec3 v=normalize(eye);
    vec3 n=normalize(mat3(modelMatrix)*normal);
    n=faceforward(n,-v,n);
    vec3 L=normalize(vec3(.48,.72,-.692));
    vec3 albedo=finish.rgb/255.;
    float h=max(0.,dot(n,L));
    float sidelight=1.-abs(n.y);
    float edge=1.-abs(dot(n,v));
    vec3 col=albedo*(.623+.33*h+.071*n.y);
    vec3 wash=mix(vec3(.994,1.,1.021),vec3(.439,.547,.696),night);
    wash+=vec3(.172,.028,-.096)*(1.-abs(2.*night-1.));
    col*=wash;
    if(layer==1.||layer==2.){
      float sky=reflect(-v,n).y;
      float glint=pow(max(0.,dot(n,normalize(v+L))),21.);
      vec3 horizon=mix(vec3(.126,.179,.257),vec3(.537,.718,.823),smoothstep(-.21,.17,sky));
      horizon+=vec3(.887,.971,.976)*(1.-smoothstep(.0,.116,abs(sky+.014)));
      col=mix(col,horizon*albedo*wash,.15+.38*edge);
      col+=vec3(.21,.31,.397)*edge*edge*(.57+.32*wet);
      col+=vec3(1.,.817,.62)*(.43-.25*night)*glint;
      if(layer==2.)col+=vec3(.026,.197,.279)*(.6+night);
    }else if(layer==3.||layer==5.){
      col=albedo*(layer==3.?.943+.057*night:1.);
    }else if(code>7.)col=albedo*.92;
    else if(layer==6.)col+=vec3(.071,.098,.125)*wet*edge;
    if(p.y<1.46)col+=vec3(.081,.227,.268)*night*(1.46-p.y)*sidelight;
    pigment=col;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const fragment=`
  uniform float t,night,wet;
  varying vec3 pigment,local,eye;
  flat varying float layer;
  float noise2(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.111,.109,.137));
    a+=dot(a,a.yzx+31.7);
    return fract((a.x+a.y)*a.z);
  }
  vec3 fountain(vec2 p){
    // Shallow tiled basin and interference from twelve individual jets.
    float radius=length(p);
    float a=atan(p.y,p.x+.00001)/6.2831853;
    float arc=6.2831853*(fract(a*12.+.5)-.5)/12.;
    vec2 delta=vec2(radius*cos(arc)-2.98,radius*sin(arc));
    float dist=length(delta);
    float incoming=cos(dist*33.-t*8.)/(1.+dist*dist*4.);
    float wave=sin(p.x*11.+t)*cos(p.y*8.-t*.52);
    vec2 ripple=.027*vec2(wave+incoming,cos(19.*radius-t*4.31)+incoming);
    vec2 tile=(p+ripple)*5.239;
    vec2 grout=min(fract(tile),1.-fract(tile));
    vec2 edge=smoothstep(.011-fwidth(tile)*.55,.032+fwidth(tile)*.55,grout);
    vec3 blue=mix(vec3(.076,.424,.631),vec3(.106,.701,.821),noise2(floor(tile)));
    blue*=1.-.18*edge.x*edge.y;
    vec3 v=normalize(eye),n=normalize(vec3(2.*ripple.x,1.,2.*ripple.y));
    float glance=1.-clamp(dot(n,v),0.,1.);
    float streak=abs(sin((p.x+p.y)*5.5+wave+t)*cos(8.*p.y+t*.81));
    float caustic=(1.-smoothstep(.02,.12+fwidth(streak),streak))*.227;
    float rim=1.-smoothstep(.01,.46,abs(radius-3.54));
    vec3 spot=vec3(.268,.565,.716)*(caustic+incoming*.25+rim*.43);
    float lamplight=1.-smoothstep(.21,.871,dist);
    float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.45,.6,-.692)))),49.);
    vec3 day=blue+spot+vec3(.72,.873,.932)*glint;
    vec3 dusk=blue*vec3(.316,.493,.685)+spot*.88+vec3(.168,.458,.603)*lamplight;
    vec3 haze=mix(vec3(.71,.886,.98),vec3(.128,.229,.456),night);
    return mix(mix(day,dusk,night),haze,.55*glance*glance);
  }
  void main(){
    vec3 col=pigment;
    if(layer==4.)col=fountain(local.xz);
    if(layer==6.){
      float k=atan(local.z,local.x)*7.639437;
      float radius=length(local.xz);
      float distanceToJoint=abs(fract(k+.5)-.5);
      float aa=min(.461,fwidth(k)*.649);
      float joint=1.-smoothstep(.009-aa,.011+aa,distanceToJoint);
      float chip=noise2(vec2(floor(k+.5),floor(radius*3.)));
      col*=.913+.118*chip-.52*joint;
      #ifndef ECO
        float flake=noise2(floor(local.xz*113.+local.y*97.));
        col+=vec3(.073,.068,.057)*(flake-.5)*(1.-smoothstep(5.,14.,length(eye)));
      #endif
    }
    #ifndef ECO
      if(layer==1.){
        float scratch=dot(local,vec3(127.,263.,198.));
        col+=.047*sin(scratch)*(1.-smoothstep(.46,2.1,fwidth(scratch)));
      }
    #endif
    float fog=smoothstep(29.,127.,length(eye));
    gl_FragColor=vec4(mix(col,mix(vec3(.69,.85,.98),vec3(.135,.163,.304),night),fog*.76),1.);
  }
`;

export function clockTower(scene,eco){
  const uniforms={t:{value:0},clock:{value:0},second:{value:0},night:{value:0},wet:{value:0}};
  const material=new T.ShaderMaterial({uniforms,defines:{ECO:eco},vertexShader:vertex,
    fragmentShader:fragment,toneMapped:false,side:T.DoubleSide});
  const base=workshop(eco),engraving=workshop(eco);
  casing(base);
  basin(base);
  detail(engraving);
  const monument=new T.Mesh(base.geometry(),material);
  const ornaments=new T.Mesh(engraving.geometry(),material);
  monument.name='Place de l’Horloge · mât et bassin';
  monument.castShadow=!eco;
  ornaments.name='Place de l’Horloge · cadrans et gravures';
  monument.position.set(x,0,z);
  monument.add(ornaments);
  scene.add(monument);
  return (range,t,night,weather,slot,sweep=false)=>{
    monument.visible=range<(eco?78:126);
    ornaments.visible=range<(eco?26:42);
    uniforms.t.value=t;
    uniforms.clock.value=clockTime(slot,t);
    // At 720× speed the second hand would spin twelve times per frame
    // on a one-Hertz refresh. Keep a natural sweep or hold a still pose.
    uniforms.second.value=sweep?t%60:uniforms.clock.value%60;
    uniforms.night.value=night;
    uniforms.wet.value=wetSurface(weather,.78);
  };
}
