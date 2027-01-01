import * as T from 'three';
import { museumStone } from '../content/StarMuseum.js';
import { workshop } from './StarRelief.js';
import { carvedStele } from './StarMuseumRelief.js';
import { cabinetSigns,museumCabinets } from './StarMuseumCabinets.js';
import { roomClip } from './StarRoomClip.js';

const {x,z}=museumStone;
const panel=new T.Box3(new T.Vector3(x-2.565,.169,z-.094),new T.Vector3(x+2.565,5.392,z+.136));
// Centre X, centre Y and the visible rectangle for each inspection. Leave the
// opposite side of the screen free for the catalogue on wide and tall displays.
const overview=[0,2.911,5.536,5.326];
const details=[[-1.056,3.407,2.141,2.127],[0,3.114,3.883,4.114],[1.038,3.399,2.146,2.155]];
export function museumCamera(eye,aim,mobile,focus,aspect=mobile?.5:1.75){
  const [offset,y,w,h]=focus.detail&&details[focus.panel]||overview;
  const span=Math.max(w/(aspect*(mobile?.94:.593)),h/(mobile?.586:.934));
  const dist=span/(2*Math.tan((aspect<.84?65:57)*Math.PI/360));
  aim.set(x+offset,y,z+.05);
  eye.set(aim.x,y,aim.z+Math.min(dist,12.715));
}

// From the pavement one side of the room can be hidden behind its pier
// while the opposite display is still visible. Project each wall edge
// through the doorway separately before submitting the meshes.
function visibleWall(eye,side){
  if(eye.x<=-18.28)return true;
  const u=eye.x+18.28;
  const left=u/(eye.x+28.02),right=u/(eye.x+19.432);
  const a=eye.z*side;
  return a+(6.398-a)*left<3.939&&a+(6.66-a)*right> -3.939;
}

// Project the farthest corner of the museum onto the camera axis. The
// portal must be completely offscreen. Photos and Duels keep their lens.
function galleryClip(eco){
  const aperture=new T.Box3(new T.Vector3(-19.1,-.12,-3.96),new T.Vector3(-17.7,6.32,3.96));
  const axis=new T.Vector3(),span=new T.Vector3();
  const inside=({position:p},view)=>(view==='museum'||eco&&view==='walk')&&
    p.x>=-28.38&&p.x<=-19.28&&Math.abs(p.z)<6.319&&p.y>.32&&p.y<6.071;
  return roomClip(aperture,inside,camera=>{
    camera.getWorldDirection(axis);
    span.set(axis.x<0?-29.588:-17.51,axis.y<0?-.395:7.11,axis.z<0?-7.23:7.23);
    return span.sub(camera.position).dot(axis);
  });
}

// Rasterise the actual raised surfaces once. A depth map of this small
// slab also gives shadows to the cuts when dynamic shadows are disabled.
function reliefDepth(g,eco){
  const n=eco?256:512,bytes=new Uint8Array(n*n);
  const p=g.attributes.position.array,id=g.index.array;
  const unit=n/5.6,ox=n*.5-.5,oy=unit*.1-.5;
  for(let i=0;i<id.length;i+=3){
    const a=3*id[i],b=3*id[i+1],c=3*id[i+2];
    const x0=p[a]*unit+ox,x1=p[b]*unit+ox,x2=p[c]*unit+ox;
    const y0=p[a+1]*unit+oy,y1=p[b+1]*unit+oy,y2=p[c+1]*unit+oy;
    const z0=p[a+2],z1=p[b+2],z2=p[c+2];
    const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(n-1,Math.max(x0,x1,x2));
    const bottom=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),top=Math.min(n-1,Math.max(y0,y1,y2));
    const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
    if(Math.abs(det)<.001)continue;
    for(let y=bottom;y<=top;y++)for(let x=left;x<=right;x++){
      const u=((x-x0)*(y2-y0)-(y-y0)*(x2-x0))/det;
      const v=((y-y0)*(x1-x0)-(x-x0)*(y1-y0))/det;
      if(u<0||v<0||u+v>1)continue;
      const depth=z0+(z1-z0)*u+(z2-z0)*v;
      const k=x+n*y;
      bytes[k]=Math.max(bytes[k],Math.round(depth*1275));
    }
  }
  const map=new T.DataTexture(bytes,n,n,T.RedFormat);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.name='Musée · profondeur du relief';
  map.needsUpdate=true;
  return map;
}

// Reuse the sky's four independent fields as coarse mineral stains,
// cross-beds and fine surface pitting. The relief provides real normals.
function stoneLight(eco,noise){
  return new T.ShaderMaterial({
    uniforms:{night:{value:0},minerals:{value:noise},carving:{value:null}},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 finish;
      varying vec3 local;
      varying vec3 pigment;
      varying float alloy;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        local=position;
        vec3 n=normal.z<0.?-normal:normal;
        float lambert=max(0.,dot(n,vec3(-.57,.733,.365)));
        float fill=.48+.42*n.z+.41*lambert;
        float glint=pow(max(0.,dot(n,vec3(-.335,.434,.835))),6.);
        alloy=step(.5,finish.w);
        vec3 dry=finish.rgb/255.;
        pigment=dry*fill+vec3(.39,.331,.24)*glint*alloy;
      }`,
    fragmentShader:`
      varying vec3 local;
      varying vec3 pigment;
      varying float alloy;
      uniform sampler2D minerals;
      uniform sampler2D carving;
      uniform float night;
      float rise(vec2 metres){
        return texture2D(carving,(local.xy+vec2(2.8,.1)+metres)/5.6).r*.2-local.z;
      }
      void main(){
        vec2 p=local.xy;
        vec4 vein=texture2D(minerals,p*.21);
        vec4 pits=texture2D(minerals,p*.962+vein.b*.008);
        vec3 grain=texture2D(minerals,p*vec2(.7,3.45)+vein.g*.069).rgb;
        float wear=smoothstep(.57,.848,.56*vein.g+.27*pits.g+.17*grain.b);
        float grit=dot(pits.gba-.5,vec3(.166,.128,.169));
        float bed=(grain.g-.5)*.117+(vein.r-.5)*.145;
        ${eco?'':`vec4 flecks=texture2D(minerals,p*2.694);
        grit+=(flecks.b-.5)*.19;
        grit-=.22*smoothstep(.87,.968,flecks.a);
        bed+=.028*sin(78.1*p.y+5.*p.x+19.*vein.g+pits.b);`}
        vec3 stone=vec3(.767,.575,.367);
        vec3 painted=mix(pigment,stone,wear*.65);
        vec2 ray=vec2(-.713,.897);
        float shade=.42*smoothstep(.002,.016,rise(ray*.018))+
                    .27*smoothstep(.012,.036,rise(ray*.044))+
                    .19*smoothstep(.037,.069,rise(ray*.084));
        float contour=smoothstep(.002,.019,rise(-ray*.016));
        ${eco?'':`shade+=.15*smoothstep(.002,.013,rise(ray*.009));
        contour+=.53*smoothstep(.002,.016,rise(vec2(.012,.004)));`}
        painted*=1.-min(.61,.53*shade+.153*contour);
        float alcove=smoothstep(.008,.086,local.z);
        vec2 u=(p-vec2(0.,3.018))*vec2(.286,.238);
        float flood=.88+.239*(1.-dot(u,u))-.091*night;
        float shine=.5+.5*cos(p.x*3.1-p.y*1.6+vein.r*.6);
        float band=alloy*(.14*shine-.114);
        vec3 color=painted*(.868+.132*alcove+grit+bed+band)*flood;
        gl_FragColor=vec4(color,1.);
      }`
  });
}

function stone(scene,eco,noise){
  const relief=workshop(eco);
  carvedStele(relief);
  const surface=stoneLight(eco,noise);
  const mesh=new T.Mesh(relief.geometry(),surface);
  mesh.name='Musée · stèle des deux duellistes';
  mesh.position.set(x,0,-6.61);
  scene.add(mesh);
  return (visible,night)=>{
    mesh.visible=visible;
    if(!visible)return;
    surface.carving??=reliefDepth(mesh.geometry,eco);
    surface.uniforms.carving.value=surface.carving;
    surface.uniforms.night.value=night;
  };
}

export function museumGallery({scene,eco,noise,addLabel,stream}){
  addLabel(x,.385,-6.441,3.334,.418,'STÈLE DES DEUX DUELLISTES',0xffe6c6);
  cabinetSigns(addLabel);
  const showStone=stream?.area(scene,'stele',root=>stone(root,eco,noise),
    {center:[x,2.77,-6.61],radius:4.71,range:41});
  const showCases=stream?.area(scene,'vitrines',root=>museumCabinets({scene:root,eco}),
    {center:[x,2.73,6.61],radius:5.21,range:41});
  const localStone=!stream&&stone(scene,eco,noise);
  const localCases=!stream&&museumCabinets({scene,eco});
  return {
    clip:galleryClip(eco),
    draw(t,eye,night,view){
      // The short range ends on the opposite side of the avenue. Keep
      // the cabinets visible through the portal before entering the room.
      const near=Math.abs(eye.z)<9.71&&eye.y<7.4&&eye.x> -29.8&&eye.x<0;
      const south=view==='museum'||near&&visibleWall(eye,-1);
      const north=near&&view!=='museum'&&visibleWall(eye,1);
      (stream?showStone(south,eye):localStone)?.(south,night);
      (stream?showCases(north,eye):localCases)?.(t,night,north);
    },
    pick(ray,p){
      if(p.x< -28.5||p.x> -19||Math.abs(p.z)>6.4||ray.direction.z>=0)return;
      if(ray.intersectsBox(panel))return museumStone;
    }
  };
}
