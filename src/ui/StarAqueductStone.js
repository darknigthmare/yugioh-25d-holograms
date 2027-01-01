import * as T from 'three';
import { workshop,metal,lamp } from './StarRelief.js';
import { grain } from './StarValleyMaterial.js';
import { visibleBatches } from './StarArchitecture.js';

const sides=[-1,1],w=4.32,h=4.11,r=3.184,d=1.085;
const cap=7.83,slate=0x465969,stone=0xafafa9,pale=0xd4cdb9,bronze=0xad8254,iron=0x233d52,ice=0x9de9ed;

// The two jambs in one bay reach the centre of each pier. Their edges
// meet the next instance exactly. A second, slightly proud ring makes
// the vault readable in profile as well as from across the court.
function vault(eco){
  const piece=workshop(eco),f=piece.plane(),n=eco?13:19;
  const front=(x,y)=>([x,y,d]),back=(x,y)=>([x,y,-d]);
  const arc=(a,k=0,z=d)=>[Math.cos(a)*(r+k),h+Math.sin(a)*(r+k),z];
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,b=(i+1)*Math.PI/n;
    const A=arc(a),B=arc(b),C=arc(a,0,-d),D=arc(b,0,-d);
    f.face(A,B,front(B[0],cap),front(A[0],cap),stone);
    f.face(C,D,back(D[0],cap),back(C[0],cap),slate);
    f.face(A,B,D,C,0x928e84,3);
    const key=i===(n-1)/2;
    const k=key?.512:.464,z=d+(key?.162:.102);
    const u=arc(a,k,z),v=arc(b,k,z);
    f.face(arc(a,0,z),arc(b,0,z),v,u,key?0xe4c993:pale,4);
    f.face(arc(a,0,z),arc(b,0,z),B,A,slate);
    f.face(u,v,arc(b,k),arc(a,k),slate);
    if(key)for(const angle of [a,b])f.face(arc(angle,0,z),arc(angle,k,z),arc(angle,k),arc(angle),slate);
    if(!eco)f.face(arc(a,k*.82,z+.008),arc(b,k*.82,z+.008),
      arc(b,k*.907,z+.008),arc(a,k*.907,z+.008),bronze,metal);
  }
  for(const s of sides){
    const x=(r+w)*s*.5,span=w-r;
    f.panel(x,(cap-1.92)*.5,d,span,cap+1.92,stone);
    f.panel(x,(cap-1.92)*.5,-d,span,cap+1.92,slate);
    const side=piece.plane((u,v,z)=>[s*(r-z),v,u]);
    side.panel(0,(h-1.92)*.5,0,2*d,h+1.92,0x848582);
    // Coursed granite foot and drip moulding below the spring.
    for(const [y,height,depth,tint] of [[-.49,2.48,.152,slate],[.83,.168,.229,pale],[3.91,.37,.185,pale]]){
      const offset=depth*.62;
      f.panel(x-s*offset*.5,y,d+depth,span+offset,height,tint);
      side.panel(0,y,offset,2*(d+depth),height,tint);
      f.face([s*w,y+height*.5,d],[s*w,y+height*.5,d+depth],
        [s*(r-offset),y+height*.5,d+depth],[s*r,y+height*.5,d],pale);
      f.face([s*r,y+height*.5,-d-depth],[s*(r-offset),y+height*.5,-d-depth],
        [s*(r-offset),y+height*.5,d+depth],[s*r,y+height*.5,d],pale);
    }
    const u=s*3.397;
    f.plaque(u,3.713,d+.01,.245,4.931,.079,iron,metal);
    f.panel(u,3.713,d+.094,.067,4.687,ice,lamp);
    f.panel(s*(w-.229),1.566,d+.005,.458,.101,bronze,metal);
    if(!eco){
      f.cut(u,1.306,d+.112,.163,.325,.075,pale,metal);
      f.cut(u,6.178,d+.112,.163,.325,.075,pale,metal);
      f.panel(s*3.125,7.004,d+.017,.713,.129,bronze,metal);
    }
  }
  // Ceramic triangle and metal escutcheon on the keystone.
  f.cut(0,7.537,d+.168,.194,.302,.119,iron,metal);
  f.cut(0,7.531,d+.243,.139,.24,.097,ice,lamp);
  return piece.geometry();
}

const vertex=`
  attribute vec4 finish;
  varying vec4 paint;
  varying vec3 vSurface,local,viewer;
  void main(){
    vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
    paint=vec4(finish.rgb/255.,finish.w);
    vSurface=normal;
    local=position;
    viewer=cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

const fragment=`
  uniform float seconds,night;
  varying vec3 local,vSurface;
  varying vec4 paint;
  ${grain}
  void main(){
    vec3 n=normalize(vSurface);
    vec3 eye=normalize(viewer);
    n=faceforward(n,-eye,n);
    float h=local.y;
    float rim=1.-clamp(dot(n,eye),0.,1.);
    float d=length(viewer);
    vec3 light=normalize(vec3(.47,.81,.39));
    float face=.669+.344*max(0.,dot(n,light));
    float spec=pow(max(0.,dot(n,normalize(light+eye))),28.);
    vec3 tone=paint.rgb;
    vec2 p=vec2(local.x+local.z,h);
    float layer=floor(paint.a+.5);
    if(layer==1.){
      tone=tone*(.76+.25*rim)+spec*vec3(.617,.614,.519);
    }else if(layer==5.){
      tone+=vec3(.213,.247,.251)+.09*sin(1.34*seconds+h);
    }else {
      // Running bond on the piers, radial joints on the vault and
      // runoff streaks under the coping. Keep mortar subpixel at range.
      vec2 course=p*vec2(1./1.08,1./.44);
      float joint=0.;
      if(layer>=3.){
        float arc=atan(h-4.11,local.x)/3.14159265;
        float wedge=arc*COUNT;
        float course=local.z*1.382;
        joint=crease(fract(wedge+.5)-.5,.018);
        if(layer==3.)joint=max(joint,crease(fract(course)-.5,.013));
        tone*=.882+.212*hash(vec2(floor(wedge),0.));
      }else{
        course.x+=.5*mod(floor(course.y),2.);
        vec2 mortar=fract(course+.5)-.5;
        joint=max(crease(mortar.x,.013),crease(mortar.y,.019));
        tone*=.855+.247*hash(floor(course));
      }
      float damp=grain(vec2(5.43*p.x,.32*h));
      float soak=1.-smoothstep(-1.36,1.76,h-damp*.719);
      float seep=smoothstep(.72,1.29,damp+.54*smoothstep(4.09,7.87,h));
      tone*=1.-.45*joint-.29*seep;
      tone=mix(tone,vec3(.132,.297,.292),soak*.76);
      if(d<53.){
        float close=1.-smoothstep(27.,53.,d);
        float grit=grain(p*19.31)-.5;
        tone*=1.+close*.159*grit;
      }
      tone*=1.-wet*(.169+damp*.072);
      tone+=spec*(.056+.206*wet);
      // Fixed light on the promenade and a reflected band at the
      // waterline. The falloff stays local to one span.
      vec2 offset=vec2(abs(local.x)-3.397,(h-3.71)*.252);
      float glow=max(.0,n.z)/(1.+dot(offset,offset)*14.);
      tone+=vec3(.067,.277,.323)*glow*night;
      float bounce=.7+.3*sin(1.288*seconds+local.x*2.519+local.z*6.834);
      tone+=soak*bounce*vec3(.071,.147,.194);
    }
    if(layer!=5.){
      tone*=face;
      tone=mix(tone,tone*vec3(.355,.492,.65),night);
    }
    vec3 haze=mix(vec3(.684,.764,.848),vec3(.129,.166,.273),night);
    gl_FragColor=vec4(mix(tone,haze,.76*smoothstep(51.,191.,d)),1.);
  }
`;

export function arcadeStone(scene,eco){
  const u={night:{value:0},wet:{value:0},seconds:{value:0}};
  const material=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,uniforms:u,defines:{COUNT:eco?'13.0':'19.0'},
    side:T.DoubleSide,toneMapped:false
  });
  const geometry=vault(eco),list=[],z=-95.48;
  const {center,radius}=geometry.boundingSphere;
  for(let i=0;i<24;i++){
    const x=(2*i-23)*w;
    list.push({x:x+center.x,y:center.y,z:z+center.z,radius,range:181,
      matrix:new T.Matrix4().makeTranslation(x,0,z),color:new T.Color()});
  }
  return {
    cull:visibleBatches(scene,[{geometry,material,list,name:'Aqueduc · les vingt-quatre arches'}]),
    draw(t,night,wet){
      u.night.value=night;
      u.wet.value=wet;
      u.seconds.value=t;
    }
  };
}
