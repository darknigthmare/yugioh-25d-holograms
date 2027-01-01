import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { valleys } from '../content/StarValley.js';
import { outposts,beaten } from '../content/StarCircuit.js';
import { windRose } from './StarWindRose.js';

const tau=Math.PI*2;
const sides=[-1,1];
const bronze=0x9c5e39,brass=0xdaa25f,flame=0xffc469,ivory=0xfff0cc;
const steel=0x52667a,silver=0xccd6d5,ice=0x64eddf,navy=0x162c42;
const circle=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];
export const instrumentHeight=4.425;

// Each graduated hoop has a rounded edge. Code the swivelling parts in
// the same fourth byte as the moving parts of the aqueduct valve.
function hoop(f,n,r,h,w,coat,id){
  for(const d of sides){
    f.ring(0,0,0,r,w*.241,coat,id+metal,d*h,n);
    f.ring(0,0,d*h,r-w*.241,w*.759,coat,id+metal,0,n);
    if(!f.eco)f.ring(0,0,d*(h+.002),r-w*.41,.017,ivory,id+metal,0,n);
  }
}

function tides(work,eco){
  const face=work.plane();
  for(let i=0;i<6;i++){
    const r=1.061+.15*i,id=8*(i+1),tint=valleys[i].hue;
    hoop(face,eco?24:48,r,.031,.078,i%2?silver:steel,id);
    face.ring(0,0,.034,r-.038,.036,tint,id+lamp);
    for(const dir of sides){
      face.cut(0,r*dir,0,.224,.266,.103,tint,id+crystal);
      face.cut(0,r*dir,0,.224,.266,-.103,tint,id+crystal);
      face.cut(r*dir,0,.028,.141,.129,.072,ice,id+lamp);
    }
    if(!eco)for(let k=0;k<12;k++){
      const a=tau*(k+.5)/12;
      face.strip(...circle(r-.078,a),...circle(r-.119,a),-.022,.022,silver,id+metal);
    }
  }
  profile(face,[[-.855,0,0,0,0],[-.314,0,0,.486,.486,0x128cbc,crystal],
    [.163,0,0,.556,.556,0x47d7dd,crystal],[.55,0,0,.347,.347,ice,crystal],
    [.864,0,0,0,0,0xddffff,crystal]],7);
  for(const s of sides)face.star(0,0,.553*s,.346,.166*s,ivory,lamp);
}

function sunset(work,eco){
  const face=work.plane();
  hoop(face,eco?40:72,1.835,.117,.117,brass,0);
  hoop(face,eco?32:60,1.234,.076,.087,bronze,0);
  // A pierced dial, readable from the pier and the train. Its stars
  // travel in the opposite direction to the pair of tapered hands.
  face.ring(0,0,0,1.723,.508,navy,0);
  for(const d of sides){
    face.ring(0,0,d*.124,1.752,.029,ivory,4*8+lamp);
    face.ring(0,0,d*.078,1.185,.043,flame,5*8+lamp);
    face.ring(0,0,d*.016,.34,.34,steel,metal);
    face.cut(0,0,.021*d,.562,.562,.236*d,flame,crystal);
  }
  for(let i=0;i<60;i++){
    const a=tau*i/60,major=i%5===0;
    for(const d of sides)face.strip(...circle(major?1.307:1.602,a),...circle(1.699,a),
      d*.017,major?.046:.022,major?ivory:brass,major?lamp:metal);
    if(major)face.cut(...circle(1.52,a),.034,.215,.132,.095,brass,metal);
  }
  for(let j=0;j<5;j++){
    const pos=circle(.889,tau*j/5),next=circle(.889,tau*(j+2)/5);
    face.strip(...pos,...next,0,.043,brass,8+metal);
    for(const d of sides)face.star(...pos,.058*d,.229,.115*d,ivory,8+lamp);
  }
  for(const i of [2,3]){
    const len=i===2?1.434:1.058;
    const hand=work.plane((x,y,z)=>[x,y,z+(i===2?.33:-.33)]);
    hand.strip(0,-.415,0,len-.158,0,.09,ivory,i*8+metal);
    for(const d of sides){
      hand.cut(0,len-.169,0,.146,.436,d*.09,flame,i*8+lamp);
      hand.cut(0,-.378,0,.242,.292,d*.139,brass,i*8+metal);
    }
  }
}
const vertex=`
  uniform float seconds,night;
  uniform vec2 wins;
  attribute vec4 finish;
  varying vec3 pigment;
  varying vec2 alloy;
  varying vec3 local;
  mat2 spin(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
  vec3 animate(vec3 p,float id){
    #ifdef TIDES
      if(id>0.){
        float offset=id*.731;
        p.xy=spin(offset+seconds*(.18-id*.017))*p.xy;
        p.yz=spin(offset*.73+seconds*(.142+id*.011))*p.yz;
        p.xz=spin(offset+seconds*.116)*p.xz;
      }else p.xz=spin(seconds*.364)*p.xz;
    #else
      float speed=id<.5||id>3.?0.:id==1.?.158:id==2.?-.638:-.114;
      p.xy=spin(seconds*speed+id*1.624)*p.xy;
    #endif
    return p;
  }
  void main(){
    float id=floor(finish.w*.125);
    float material=mod(finish.w,8.);
    float victory=mod(id,2.)==0.?wins.x:wins.y;
    float both=wins.x*wins.y;
    local=position;
    vec3 n=normalize(mat3(modelMatrix)*animate(normal,id));
    vec4 world=modelMatrix*vec4(animate(position,id),1.);
    vec3 v=normalize(cameraPosition-world.xyz);
    n=faceforward(n,-v,n);
    vec3 l=normalize(vec3(.48,.82,-.67));
    float diff=.59+.41*max(0.,dot(n,l));
    float edge=1.-abs(dot(n,v));
    float gloss=pow(max(0.,dot(n,normalize(l+v))),18.);
    float sky=reflect(-v,n).y;
    pigment=finish.rgb/255.;
    if(material==1.){
      // Polished edges pick up the sky, with a bright horizon line.
      float sheen=smoothstep(-.32,.16,sky);
      pigment*=.46*diff+.27+.38*sheen;
      pigment+=vec3(.23)*exp(-abs(sky+.073)*18.)+.31*gloss+.21*edge;
      pigment*=mix(vec3(1.),vec3(.61,.72,.84),night);
      if(id>0.)pigment=mix(pigment*.764,pigment+vec3(.136,.071,.016),victory);
    }else if(material==2.){
      pigment*=.74+.28*sin(sky*6.);
      pigment+=vec3(.54)*gloss+.319*edge+both*vec3(.21,.173,.11);
    }else if(material==5.){
      float pulse=.93+.18*cos(local.y*4.32-seconds*2.7);
      float lit=id==0.?both:victory;
      pigment=mix(pigment*.61,pigment*(1.+.42*pulse)+.18*night,lit);
    }else pigment*=diff;
    alloy=vec2(float(material==1.),float(material==2.));
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;
const fragment=`
  varying vec3 pigment;
  varying vec2 alloy;
  varying vec3 local;
  void main(){
    vec3 color=pigment;
    #ifndef ECO
      // Fixed in the metal. Fade the brushed grain below a pixel.
      float grain=dot(local,vec3(367.,103.,271.));
      float size=fwidth(grain);
      color+=alloy.x*.044*sin(grain)*(1.-smoothstep(.71,3.,size));
      color+=alloy.y*.114*smoothstep(.86,.95,cos(local.y*23.+local.x*9.));
    #endif
    gl_FragColor=vec4(color,1.);
  }`;

export function observatory(scene,site,eco,state){
  const east=site.x>0;
  const work=workshop(eco);
  (east?tides:sunset)(work,eco);
  const wins=new T.Vector2();
  const uniforms={seconds:{value:0},night:{value:0},wins:{value:wins}};
  const rose=windRose(scene,site,eco,uniforms);
  const rivals=outposts.filter(v=>v.district===site.district);
  let length=-1;
  const instrument=new T.Mesh(work.geometry(),new T.ShaderMaterial({
    uniforms,defines:{ECO:eco,TIDES:east},toneMapped:false,side:T.DoubleSide,
    vertexShader:vertex,fragmentShader:fragment
  }));
  instrument.name=site.title;
  instrument.position.set(site.x,instrumentHeight,site.z);
  instrument.geometry.boundingSphere=new T.Sphere(new T.Vector3(),2.104);
  scene.add(instrument);
  return (t,eye,night,weather)=>{
    instrument.position.y=instrumentHeight+.097*Math.sin(t*.73);
    const range=eye.distanceToSquared(instrument.position);
    rose(range,weather);
    instrument.visible=range<76**2&&range>2.59**2;
    if(range>=96**2)return;
    // The local ledger grows after a Duel. The two seals come from the
    // actual matches, independent of the order the two venues were played.
    if(state?.history&&state.history.length!==length){
      wins.set(+beaten(state,rivals[0]),+beaten(state,rivals[1]));
      length=state.history.length;
    }
    uniforms.seconds.value=t;
    uniforms.night.value=night;
    instrument.rotation.y=east?.36:.623*Math.sin(t*.271);
  };
}
