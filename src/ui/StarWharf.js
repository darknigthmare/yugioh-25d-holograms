import * as T from 'three';
import { workshop,metal,lamp } from './StarRelief.js';

const sides=[-1,1];
const iron=0x304152,steel=0x718493,alloy=0xc9d2cd;
const black=0x172233,red=0xa22d32,white=0xe7e0cc,ochre=0xe8982b;
const paint=0,wood=3,reflector=4,cable=6;

// Distances to the small daises and the hoist drums from the press axis.
export const cranes=s=>({x:s*12,z:23+s*1.7,trolley:s>0?17.71:-19.4});

// The rail faces the player. Keep the deck and the entire rail behind
// the pedestrian boundary at 17.60 m, including the lowest row of studs.
function rail(work,s){
  const front=work.plane((x,y,h)=>[s*x,y,18.212-h]);
  const top=work.plane((x,z,y)=>[s*x,y,z]);
  front.panel(14.578,-.618,0,8.205,1.916,iron);
  front.panel(14.578,.349,.091,8.205,.108,alloy,metal);
  front.panel(14.578,.127,.067,8.205,.15,black);
  top.panel(14.578,19.354,.35,8.205,2.52,steel);
  for(const [y,h,color] of [[.478,.086,steel],[.758,.054,alloy],[1.046,.128,iron]]){
    front.panel(14.578,y,.21,8.205,h,color,metal);
    top.panel(14.578,18.115,y+h*.5,8.205,.226,y>1?0x854531:alloy,y>1?wood:metal);
  }
  front.panel(14.578,.964,.203,8.205,.033,0xffd98f,lamp);
  for(let i=0;i<6;i++){
    const x=10.559+1.605*i;
    front.plaque(x,.631,.191,.179,1.026,.061,steel,metal,.033);
    front.plaque(x,.346,.269,.263,.372,.088,iron,metal,.041);
    front.cut(x,.34,.36,.069,.069,.026,alloy,metal);
    if(i===5)continue;
    if(i%2===0){
      const dx=x+.807;
      front.plaque(dx,.733,.287,1.063,.521,.048,black,paint,.031);
      front.frame(dx,.734,.346,.953,.419,.016,white,reflector);
      for(const d of sides)for(let k=0;k<2;k++){
        front.strip(dx+d*(.256+.104*k),.635,dx+d*(.165+.104*k),.839,.36,.063,ochre,reflector);
      }
      front.star(dx,.734,.365,.124,.046,white,reflector);
    }
    if(!front.eco)for(let j=1;j<=6;j++){
      front.panel(x+j*.229,.716,.179,.037,.411,alloy,metal);
      front.panel(x+j*.229,.144,.082,.14,.132,j%2?ochre:black,paint);
    }
  }
}

function payload(work,s){
  const {trolley:x,z}=cranes(s),id=s<0?8:16;
  const shade=s<0?0x008482:red;
  const deck=work.plane((u,v,h)=>[x+u,h,z+v]);
  // The spreader sits on the four corner castings and has its own lights.
  deck.panel(0,0,3.8,3.219,1.703,iron,id);
  deck.panel(0,0,5.354,3.314,1.792,ochre,id);
  for(const d of sides){
    const side=work.plane((u,y,h)=>[x+u,y,z+d*(.794+h)]);
    side.panel(0,4.528,0,3.12,1.467,shade,id);
    side.plaque(0,5.314,.022,3.247,.169,.069,iron,id+metal);
    side.plaque(0,3.831,.019,3.211,.117,.059,steel,id+metal);
    for(let i=-6;i<=6;i++)side.plaque(.226*i,4.542,.016,.143,1.271,.054,shade,id+paint,.035);
    side.plaque(0,4.658,.084,1.201,.711,.069,white,id);
    for(const k of sides)side.strip(k*.28,4.399,k*.447,4.92,.17,.073,shade,id);
    side.star(0,4.662,.191,.238,.082,s<0?iron:red,id+reflector);
    const end=work.plane((u,y,h)=>[x+d*(1.553+h),y,z+u]);
    end.panel(0,4.551,.004,1.617,1.482,iron,id);
    end.plaque(0,5.314,.016,1.787,.168,.093,ochre,id+metal);
    for(const k of sides){
      end.plaque(.391*k,4.532,.024,.733,1.31,.055,shade,id);
      for(const off of [-.187,.187])end.panel(.391*k+off,4.536,.096,.037,1.222,alloy,id+metal);
      end.panel(.391*k,4.326,.115,.297,.061,steel,id+metal);
      end.cut(.673*k,5.31,.103,.155,.086,.049,0xffbd4e,id+lamp);
      side.panel(1.539*k,4.554,.065,.123,1.558,steel,id+metal);
      for(const y of [3.884,5.303])side.panel(k*1.534,y,.071,.176,.169,ochre,id+reflector);
      // A pair of slings to each end of the spreader. Every moving
      // vertex is in the same animation channel, including shell rivets.
      const sling=work.plane((u,y,h)=>[x+u,y,z+k*(.616+h)]);
      sling.strip(d*1.454,5.357,0,6.607,0,.043,black,id+metal);
    }
    side.panel(0,6.619,-.178,.391,.321,ochre,id+metal);
    side.ring(0,6.619,-.141,.135,.077,steel,id+metal,0,10);
    // Each line hangs from a fixed sheave. The vertex shader changes
    // only its lower end, at the same rate as the load.
    for(const q of sides){
      side.panel(.123*q,10.17,-.2,.043,7.127,black,id+cable);
      end.panel(.594*q,10.17,-1.43,.044,7.127,black,id+cable);
    }
  }
}

export function cargoWharf(scene,x,eco){
  const work=workshop(eco);
  for(const s of sides){
    rail(work,s);
    payload(work,s);
  }
  const uniforms={seconds:{value:0},night:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,toneMapped:false,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds,night;
      attribute vec4 finish;
      varying vec3 dye,local;
      flat varying float layer;
      void main(){
        layer=mod(finish.w,8.);
        float id=floor(finish.w*.125);
        vec3 p=position;
        if(id>0.){
          float phase=id==1.?seconds*.411+.124:seconds*.383+1.846;
          float y=-2.673+5.623*smoothstep(-.81,.81,sin(phase));
          if(layer!=6.||p.y<7.)p.y+=y;
        }
        local=position;
        vec4 world=modelMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*viewMatrix*world;
        vec3 eye=normalize(cameraPosition-world.xyz);
        vec3 n=faceforward(normal,-eye,normal);
        float diffuse=.782+.264*dot(n,vec3(.345,.683,-.617));
        dye=finish.rgb/255.;
        dye*=mix(vec3(.997,.973,.959),vec3(.48,.58,.72),night)*diffuse;
        if(layer==1.){
          vec3 sky=reflect(-eye,n);
          dye+=.184*smoothstep(-.164,.594,sky.y);
          dye+=.261*exp(-abs(.072-sky.y)*17.);
        }else if(layer==4.){
          dye+=.173*night;
        }else if(layer==5.){
          float blink=id==0.?1.:.77+.34*sin(seconds*6.341+id);
          dye=finish.rgb/255.*(1.13+.296*night)*blink;
        }
      }`,
    fragmentShader:`
      varying vec3 dye,local;
      flat varying float layer;
      void main(){
        vec3 c=dye;
        if(layer==3.){
          float grain=153.*local.z+2.01*sin(local.x*3.732);
          c*=.81+.174*sin(grain);
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  const mesh=new T.Mesh(work.geometry(),material);
  mesh.name='Jetée · garde-corps et palans';
  mesh.position.x=x;
  scene.add(mesh);
  return (t,night,eye)=>{
    mesh.visible=Math.abs(eye.x-x)<74&&Math.abs(eye.z-22)<74;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
  };
}
