import * as T from 'three';
import { workshop,profile,metal,stone,lamp } from './StarRelief.js';
import { glazing } from './StarGreenhouse.js';
import { museumStone } from '../content/StarMuseum.js';

const sides=[-1,1];
const bronze=0xac7141,gold=0xd7a159,lapis=0x1e424e,turquoise=0x459995;
const limestone=0xd7b07c,basalt=0x353034,pink=0xad6851,umber=0x57362f,ivory=0xffe6bd;
const hub=museumStone.x;

function pottery(w,x,s){
  // Lidded stone jar and a handled faience vessel. Only 17 cm of depth
  // are available in the wall so scale the sections to their niches.
  const n=w.eco?10:16,clay=s<0?limestone:turquoise;
  const jar=s<0?
    [[2.34,.138,umber],[2.378,.189,gold],[2.438,.176,umber],[2.68,.22,clay],
     [3.078,.257,clay],[3.14,.242,bronze],[3.171,.228,lapis],[3.227,.183,clay],
     [3.406,.156,clay],[3.432,.202,bronze],[3.472,.2,limestone],[3.489,.184,umber],
     [3.58,.13,clay],[3.602,.072,bronze],[3.644,.031,gold],[3.672,0,gold]]:
    [[2.34,.158,umber],[2.39,.192,gold],[2.439,.144,lapis],[2.581,.199,clay],
     [2.623,.218,bronze],[2.664,.237,lapis],[2.914,.286,clay],[2.99,.28,lapis],
     [3.043,.263,gold],[3.147,.221,clay],[3.236,.118,clay],[3.429,.118,clay],
     [3.488,.152,lapis],[3.532,.159,gold],[3.568,.146,clay],[3.564,0,lapis]];
  profile(w,jar.map(([y,r,c])=>[y,x,.102,r,r*.244,c,c===gold?metal:stone]),n);
  for(const d of sides){
    if(s>0){
      const pts=[[.222,3.122],[.302,3.19],[.31,3.29],[.245,3.387],[.114,3.36]];
      for(let i=1;i<pts.length;i++){
        const [u,y]=pts[i-1],[v,h]=pts[i];
        w.strip(x+u*d,y,x+v*d,h,.103,.057,bronze);
      }
    }
    w.strip(x+.184*d,2.797,x,2.934,.177,.025,s<0?lapis:gold);
    w.strip(x+.184*d,2.797,x,2.77,.177,.019,s<0?lapis:gold);
  }
  w.cut(x,2.815,.178,.168,.247,.006,s<0?bronze:lapis,stone);
  w.cut(x,2.827,.185,.092,.156,.003,gold,metal);
  w.plaque(x,2.212,.049,.747,.261,.124,basalt,stone,.026);
  for(const y of [2.283,2.142])w.panel(x,y,.176,.706,.019,bronze,metal);
  for(const y of [1.71,4.384]){
    w.panel(x,y,.036,.47,.036,gold,metal);
    for(const d of sides){
      w.strip(x+.28*d,y,x+.195*d,y+.097,.037,.026,bronze);
      w.strip(x+.28*d,y,x+.195*d,y-.097,.037,.026,bronze);
    }
  }
  w.panel(x,4.728,.046,.701,.06,ivory,lamp);
}

function obelisk(w){
  const {face,panel,plaque,cut,strip,ring}=w;
  const low=.307,high=.166,base=1.96,crown=4.245;
  for(const [y,b,h,c] of [[1.483,1.34,.128,limestone],[1.705,1.12,.323,pink],
    [1.873,.918,.089,limestone],[1.956,.857,.102,umber]]){
    plaque(0,y,.045,b,h,.11,c,stone,.019);
  }
  panel(0,1.72,.158,.857,.047,bronze,metal);
  for(const s of sides){
    const a=[s*low,base,.116],b=[s*high,crown,.116];
    face(a,b,[0,crown,.16],[0,base,.16],s>0?0x9b6244:limestone,stone);
    face(b,[0,4.674,.117],[0,crown,.16],null,s>0?bronze:gold,metal);
    strip(s*.246,base+.095,s*.11,crown-.016,.163,.012,umber,stone);
    for(const y of [2.174,3.053,3.141,4.174]){
      const r=.291-(y-base)*.062;
      strip(0,y,s*r,y,.166,.024,bronze);
    }
    strip(0,3.376,s*.086,3.454,.17,.026,lapis,stone);
    strip(s*.086,3.454,s*.123,3.57,.17,.026,lapis,stone);
    strip(s*.123,3.57,0,3.524,.17,.021,lapis,stone);
    for(let i=0;i<3;i++){
      const y=2.308+i*.086;
      strip(0,y+.021,s*.085,y-.014,.174,.017,umber,stone);
      strip(s*.085,y-.014,s*.167,y+.021,.174,.017,umber,stone);
    }
  }
  ring(0,3.868,.17,.116,.116,0x96402b,stone,.002,w.eco?12:24);
  cut(0,3.868,.173,.086,.129,.006,gold,metal);
  ring(0,2.848,.17,.094,.035,lapis,stone,.002,w.eco?12:24);
  strip(0,2.759,0,2.56,.171,.038,lapis,stone);
  panel(0,2.709,.172,.252,.038,lapis);
  panel(0,3.291,.173,.238,.027,lapis);
}

function casework(work){
  const w=work.plane();
  const {plaque,panel,rim,frame,strip,cut}=w;
  plaque(0,2.813,.015,5.519,5.417,.014,umber);
  frame(0,2.821,.034,5.351,5.314,.038,bronze);
  plaque(0,.961,.038,5.334,1.68,.104,basalt);
  for(const y of [.244,.926,1.748])panel(0,y,.147,5.266,.035,bronze,metal);
  for(const s of sides){
    const u=s*1.827;
    panel(u,3.03,.036,1.787,2.797,lapis);
    panel(u,3.027,.058,1.58,2.272,basalt);
    rim(u,3.027,.063,1.79,2.539,.073,.047,bronze);
    frame(u,3.027,.11,1.652,2.399,.032,limestone,stone);
    frame(u,3.027,.119,1.597,2.348,.016,bronze);
    for(const v of sides){
      const col=u+v*.913;
      plaque(col,2.956,.069,.096,2.977,.099,bronze,metal,.013);
      plaque(col,4.459,.081,.217,.092,.083,bronze,metal,.011);
      strip(col,2.039,col,4.256,.17,.017,limestone,stone);
    }
    plaque(u,4.381,.031,1.732,.143,.133,basalt,stone,.018);
    panel(u,4.361,.166,1.558,.038,ivory,lamp);
    plaque(u,4.752,.039,1.594,.341,.074,lapis);
    for(let j=-2;j<=2;j++){
      const x=u+j*.254;
      cut(x,4.763,.121,.189,.217,.037,j%2?turquoise:gold,metal);
    }
    panel(u,.562,.15,1.497,.218,umber);
    frame(u,.562,.153,1.375,.138,.027,bronze);
    pottery(w,s*3.764,s);
  }
  panel(0,3.109,.035,1.657,3.618,lapis);
  panel(0,3.137,.041,1.498,3.428,0x192331);
  panel(0,4.981,.087,1.82,.183,bronze,metal);
  panel(0,4.912,.094,1.642,.057,ivory,lamp);
  for(const s of sides){
    const x=s*.682;
    for(const y of [2.1,2.462,2.824,3.186,3.548,3.91,4.272,4.634])
      cut(x,y,.058,.081,.137,.016,gold,metal);
  }
  obelisk(w);
  panel(0,5.27,.086,4.163,.495,basalt);
  frame(0,5.27,.092,4.143,.477,.02,bronze);
}

// Brushed edges and warm spots on the sandstone. The cool upper
// highlights on the front glass use the same material as the conservatory.
function lighting(){
  return new T.ShaderMaterial({
    uniforms:{night:{value:0}},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      varying vec3 pigment;
      varying vec2 uvLocal;
      varying float emissive;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        uvLocal=position.xy;
        vec3 n=normal.z<0.?-normal:normal;
        float diffuse=.57+.61*max(0.,dot(n,vec3(-.57,.518,.631)));
        float glint=pow(max(0.,dot(n,vec3(-.37,.412,.83))),5.);
        emissive=step(4.5,finish.w);
        vec3 dry=finish.rgb/255.;
        pigment=dry*diffuse+vec3(.39,.331,.24)*glint*step(.5,finish.w);
      }`,
    fragmentShader:`
      varying vec3 pigment;
      varying vec2 uvLocal;
      varying float emissive;
      uniform float night;
      void main(){
        float x=abs(uvLocal.x),y=uvLocal.y;
        float dx=min(min(x,abs(x-1.827)),abs(x-3.764));
        float light=1.-smoothstep(.0,1.26,dx)*(1.-.18*max(0.,4.-y));
        float pool=.754+light*.43+.16*cos(y*2.8);
        float diffuse=pool*(1.-night*.167);
        gl_FragColor=vec4(pigment*mix(diffuse,1.49,emissive),1.);
      }`
  });
}

export function cabinetSigns(addLabel){
  const caption=(u,y,width,height,title)=>addLabel(hub-u,y,6.428,width,height,title,ivory,Math.PI);
  caption(0,5.27,3.652,.427,'GALERIE ÉGYPTIENNE');
  caption(0,1.132,1.428,.297,'OBÉLISQUE');
  caption(-1.827,1.334,1.674,.284,'GARDIEN CELTIQUE');
  caption(1.827,1.334,1.674,.284,'SOLDAT DE PIERRE GÉANT');
}

export function museumCabinets({scene,eco}){
  const work=workshop(eco),surface=lighting();
  casework(work);
  const mesh=new T.Mesh(work.geometry(),surface);
  mesh.name='Musée · vitrines et obélisque';
  mesh.position.set(hub,0,6.61);
  mesh.rotation.y=Math.PI;
  scene.add(mesh);
  const glass=glazing(scene,eco,'Musée · verre de protection');
  for(const [x,y,w,h] of [[0,3.153,1.692,3.493],[-1.827,3.027,1.701,2.455],[1.827,3.027,1.701,2.455]]){
    const corner=(s,d)=>[hub-x+s*w*.5,y+d*h*.5,6.42];
    glass.pane(corner(1,-1),corner(-1,-1),corner(1,1),corner(-1,1),0xb9c7ce);
  }
  const glaze=glass.finish();
  return (t,night,near)=>{
    mesh.visible=near;
    if(near)surface.uniforms.night.value=night;
    glaze(t,night,near?0:Infinity,0);
  };
}
