import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { arenaPlace,arenaBounds,arenaStations,arenaWalkable } from '../content/StarDuelArena.js';

const pi=Math.PI,tau=2*pi,sides=[-1,1];
const cream=0xe6e1d3,steel=0x9caab5,red=0xa82643,dark=0x202c3b,blue=0x33536c;
const masks=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
const segments=[[0,.068,.075,.011],[.04,.034,.011,.056],[.04,-.034,.011,.056],
  [0,-.068,.075,.011],[-.04,-.034,.011,.056],[-.04,.034,.011,.056],[0,0,.075,.011]];
const v=new T.Vector3(),frame=new T.Object3D(),color=new T.Color();

// Every console has a Deck well, five monster trays and five rear trays.
// The large holographic playing surface uses its own twenty markers.
function structure(eco){
  const chunks=[];
  function part(geometry,x,y,z,sx,sy,sz,tint,angle=0,pitch=0){
    frame.position.set(x,y,z);frame.rotation.set(pitch,angle,0,'YXZ');frame.scale.set(sx,sy,sz);frame.updateMatrix();
    geometry.applyMatrix4(frame.matrix);
    color.setHex(tint);
    const data=new Float32Array(geometry.getAttribute('position').count*3);
    for(let i=0;i<data.length;i+=3){data[i]=color.r;data[i+1]=color.g;data[i+2]=color.b;}
    geometry.setAttribute('color',new T.BufferAttribute(data,3));
    chunks.push(geometry);
  }
  const box=(x,y,z,w,h,d,c,angle=0,pitch=0)=>part(new T.BoxGeometry(1,1,1),x,y,z,w,h,d,c,angle,pitch);
  const cylinder=(x,y,z,r,h,c)=>part(new T.CylinderGeometry(1,1,1,eco?12:24),x,y,z,r,h,r,c);
  box(0,.067,0,10.43,.134,9.82,dark);
  box(0,.146,0,7.36,.158,5.23,cream);
  box(0,.234,0,7.12,.031,4.99,0x476853);
  // An inset grid remains visible before the projectors are powered.
  for(const s of sides){
    box(s*3.48,.255,0,.031,.009,4.98,steel);
    box(0,.255,s*2.39,7.12,.009,.031,steel);
    box(s*4.82,.146,0,.037,.023,7.39,0xd1b87c);
    for(let i=0;i<8;i++)box(s*4.51,.139,-3.14+i*.89,.33,.013,.024,0x78838d);
    for(let j=0;j<7;j++)box((j-3)*.51,.253,0,.2,.009,.027,cream);
  }
  for(const s of sides){
    const z=s*4.08;
    cylinder(0,.22,z,1.26,.17,dark);
    cylinder(0,.347,z,1.161,.11,steel);
    cylinder(0,.426,z,1.068,.055,red);
    // The operator stands inside the U-shaped shell, facing the field.
    for(let j=0;j<(eco?12:24);j++){
      const n=eco?12:24,a=j/(n-1)*pi,xc=Math.cos(a),zc=Math.sin(a)*s;
      box(xc*.979,.705,z+zc*.652,.205,.57,.203,red,-a*s);
      box(xc*1.011,1.009,z+zc*.691,.182,.047,.171,cream,-a*s);
      if(!eco)box(xc*1.035,.506,z+zc*.699,.105,.038,.115,steel,-a*s);
    }
    for(const d of sides){
      box(d*.978,.68,z-.37*s,.231,.513,.7,red);
      box(d*.979,.957,z-.371*s,.251,.066,.747,cream);
      box(d*.977,.879,z-.61*s,.173,.041,.19,blue);
    }
    box(0,.819,z-.698*s,1.81,.558,.256,cream);
    box(0,.873,z-.841*s,1.635,.363,.04,dark);
    box(0,.903,z-.866*s,1.248,.215,.014,0x0c1721);
    box(0,1.123,z-.605*s,1.903,.073,.58,cream,0,-.17*s);
    box(0,1.168,z-.625*s,1.76,.013,.478,0x243b4c,0,-.17*s);
    for(let j=0;j<5;j++)for(let row=0;row<2;row++){
      const x=(j-2)*.223,at=z-s*(.771-row*.237);
      box(x,1.179-row*.037,at,.182,.009,.192,steel,0,-.17*s);
      box(x,1.185-row*.037,at,.162,.007,.172,0x192a38,0,-.17*s);
    }
    // Recesses for physical Deck and Graveyard, away from card trays.
    for(const d of sides){
      box(d*.758,1.171,z-.625*s,.192,.036,.275,steel,0,-.17*s);
      box(d*.758,1.192,z-.625*s,.153,.009,.235,dark,0,-.17*s);
      if(!eco)for(let k=0;k<4;k++)box(d*.758,1.197+k*.004,z-.625*s,.127,.002,.205,0x8e998e,0,-.17*s);
    }
    // Three treads align with the eastern opening, clear of the field.
    for(let j=0;j<3;j++){
      box(1.23+j*.198,.076+.054*(2-j),z,.205,.152+.108*(2-j),.842,steel);
      box(1.23+j*.198,.157+.108*(2-j),z,.199,.013,.835,0xcdb57b);
    }
    if(!eco)for(let j=0;j<10;j++){
      const x=(j-4.5)*.136;
      box(x,.567,z+.72*s,.066,.127,.029,dark);
    }
    for(const d of sides){
      const x=d*4.27,q=s*2.73;
      cylinder(x,.345,q,.362,.423,steel);
      cylinder(x,.567,q,.303,.065,dark);
      cylinder(x,.623,q,.274,.051,cream);
      cylinder(x,.656,q,.227,.026,blue);
      for(let j=0;j<4;j++){
        const a=tau*j/4;
        box(x+Math.cos(a)*.287,.367,q+Math.sin(a)*.287,.041,.223,.041,dark,a);
      }
    }
  }
  const geometry=mergeGeometries(chunks);
  for(const chunk of chunks)chunk.dispose();
  geometry.computeBoundingSphere();
  return geometry;
}

function markers(root){
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0xffffff,transparent:true,opacity:.66,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true
  }),80);
  mesh.name='Arène · vingt emplacements holographiques';
  mesh.frustumCulled=false;
  const anchors=[[],[]],spells=[[],[]];
  let n=0;
  for(const [role,s] of [1,-1].entries())for(let row=0;row<2;row++)for(let j=0;j<5;j++){
    const x=(j-2)*1.238,z=s*(row?1.963:.903);
    const anchor=new T.Object3D();anchor.position.set(x,.26,z);anchor.rotation.y=s<0?0:pi;
    anchor.name='Arène · '+(role?'adversaire':'joueur')+' · '+(row?'Magie/Piège':'monstre')+' '+(j+1);
    root.add(anchor);(row?spells:anchors)[role].push(anchor);
    for(const d of sides){
      for(const [u,w,a,b] of [[x+d*.497,z,.022,.741],[x,z+d*.371,.995,.022]]){
        frame.position.set(u,.262,w);frame.rotation.set(-pi/2,0,0);frame.scale.set(a,b,1);frame.updateMatrix();
        mesh.setMatrixAt(n,frame.matrix);
        mesh.setColorAt(n++,color.setHex(role?0x79dff2:0xff9a89));
      }
    }
  }
  root.add(mesh);
  return {mesh,anchors,spells};
}

function lifeDisplay(root){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({toneMapped:false}),84);
  mesh.name='Arène · points de vie publics';mesh.frustumCulled=false;
  const previous=[Symbol(),Symbol()];
  function update(lp){
    let dirty=false;
    for(let role=0;role<2;role++){
      const value=lp?.[role];
      const valid=Number.isSafeInteger(value)&&value>=0&&value<=999999;
      const shown=valid?value:null;
      if(previous[role]===shown)continue;
      previous[role]=shown;dirty=true;
      const text=valid?String(value).padStart(6,' '):'------';
      const s=role?-1:1;
      for(let j=0;j<6;j++){
        const code=text[j]==='-'?0x40:text[j]===' '?0:masks[Number(text[j])];
        for(let k=0;k<7;k++){
          const [x,y,w,h]=segments[k],index=role*42+j*7+k;
          frame.position.set(-s*((j-2.5)*.129+x),.903+y,s*3.205);
          frame.rotation.set(0,0,0);frame.scale.set(w,h,.006);frame.updateMatrix();
          mesh.setMatrixAt(index,frame.matrix);
          mesh.setColorAt(index,color.setHex(code&(1<<k)?valid?0xc1ff6b:0x78828a:0x14271c));
        }
      }
    }
    if(dirty){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
  }
  root.add(mesh);update(null);
  return {mesh,update,values:previous};
}

export function arenaCamera(shot,eye,aim,aspect=1.6){
  const narrow=T.MathUtils.clamp(1.1/aspect-1,0,1.5),{x,z}=arenaPlace;
  switch(shot){
    case 1:eye.set(x+.227,2.079,z+4.79);aim.set(x,1.079,z-.7);break;
    case 2:eye.set(x-.227,2.079,z-4.79);aim.set(x,1.079,z+.7);break;
    case 3:eye.set(x+5.643,1.781,z+3.89);aim.set(x+4.27,.665,z+2.73);break;
    default:eye.set(x+2.64-narrow*1.42,5.47,z+4.84);aim.set(x,.771,z-.87);
  }
}

export function arenaWalkingCamera(point,eye,aim,aspect=1.6){
  const {x,z}=arenaPlace,y=arenaBounds.y;
  const a=point.yaw||0,s=Math.sin(a),c=Math.cos(a),pitch=point.pitch||0;
  if(point.first){
    eye.set(x+point.x,y+1.723,z+point.z);
    aim.set(eye.x-3*s,eye.y-3*pitch,eye.z-3*c);
  }else{
    const side=aspect<.85?.37:.62;
    eye.set(x+T.MathUtils.clamp(point.x+2.52*s+side*c,-6.42,6.42),y+2.126,
      z+T.MathUtils.clamp(point.z+2.52*c-side*s,-4.62,4.62));
    aim.set(x+point.x-.297*s,y+1.187-.93*pitch,z+point.z-.297*c);
  }
}

export function createDuelArena(scene,eco=false,{reduced=false}={}){
  const root=new T.Group();root.name='Arène · projecteurs et cockpits';
  root.position.set(arenaPlace.x,0,arenaPlace.z);root.visible=false;scene.add(root);
  let built=false,disposed=false,surface,board,scores,glass,beams,cores,activation=0,previousT;
  const resources=new Set();
  function remember(mesh){
    resources.add(mesh.geometry);resources.add(mesh.material);root.add(mesh);return mesh;
  }
  function build(){
    built=true;
    surface=remember(new T.Mesh(structure(eco),eco?new T.MeshLambertMaterial({vertexColors:true}):
      new T.MeshStandardMaterial({vertexColors:true,metalness:.31,roughness:.43})));
    surface.name='Arène · plateforme, pupitres et projecteurs';surface.castShadow=surface.receiveShadow=true;
    board=markers(root);scores=lifeDisplay(root);
    for(const mesh of [board.mesh,scores.mesh]){resources.add(mesh.geometry);resources.add(mesh.material);}
    const canopy=new T.SphereGeometry(1,eco?18:32,eco?8:16,0,tau,0,pi*.49);
    const glassParams={color:0x8ed7e6,transparent:true,opacity:.145,side:T.DoubleSide,depthWrite:false,forceSinglePass:true};
    glass=remember(new T.InstancedMesh(canopy,eco?new T.MeshBasicMaterial(glassParams):
      new T.MeshPhysicalMaterial({...glassParams,roughness:.12,metalness:.06}),2));
    glass.name='Arène · verrières mobiles';glass.frustumCulled=false;
    cores=remember(new T.InstancedMesh(new T.CircleGeometry(.207,eco?12:24),new T.MeshBasicMaterial({
      color:0xa9f1fb,transparent:true,opacity:.3,toneMapped:false,side:T.DoubleSide,forceSinglePass:true
    }),4));
    cores.name='Arène · optiques holographiques';cores.frustumCulled=false;
    beams=remember(new T.InstancedMesh(new T.ConeGeometry(.261,2.48,eco?12:24,1,true),new T.MeshBasicMaterial({
      color:0x7cdbed,transparent:true,opacity:.057,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true
    }),4));
    beams.name='Arène · faisceaux de projection';beams.frustumCulled=false;
    let k=0;
    for(const s of sides)for(const d of sides){
      frame.position.set(d*4.27,.674,s*2.73);frame.rotation.set(-pi/2,0,0);frame.scale.setScalar(1);frame.updateMatrix();
      cores.setMatrixAt(k,frame.matrix);
      frame.position.y=1.91;frame.rotation.set(pi,0,0);frame.updateMatrix();beams.setMatrixAt(k++,frame.matrix);
    }
  }
  const hit=new T.Vector3();
  const floor=new T.Plane(new T.Vector3(0,1,0),-arenaBounds.y);
  return {
    root,
    get anchors(){return board?.anchors||[];},
    get spellAnchors(){return board?.spells||[];},
    get lifePoints(){return scores?.values.map(v=>typeof v==='number'?v:null)||[null,null];},
    camera:arenaCamera,
    walkCamera:arenaWalkingCamera,
    prepare(){if(!disposed&&!built)build();},
    draw(t,eye,{active=false,lp=null,occupied=[[],[]],visit=false,dt=.016}={}){
      if(disposed)return;
      const near=visit||active&&Math.hypot(eye.x-arenaPlace.x,eye.z-arenaPlace.z)<(eco?42:64)&&eye.y<24;
      root.visible=near;
      if(!near)return;
      if(!built)build();
      const step=reduced?1:1-Math.exp(-Math.max(0,Math.min(.1,dt))*7.5);
      const before=activation;
      activation+=((active?1:0)-activation)*step;
      if(activation<.0001)activation=0;
      if(activation>.9999)activation=1;
      const clock=reduced?0:Number.isFinite(t)?t:0;
      const moved=previousT!==clock;
      previousT=clock;
      scores.update(lp);
      board.mesh.material.opacity=.13+.63*activation;
      beams.visible=activation>.01;beams.material.opacity=activation*(.052+.005*Math.sin(clock*1.8));
      cores.material.opacity=.26+.65*activation;
      for(let role=0;role<2;role++){
        const s=role?-1:1;
        frame.position.set(0,1.015,s*(4.08+.424*activation));
        frame.rotation.set(-s*activation*.61,0,0);frame.scale.set(1.039,.763*(1-.41*activation),.781);
        frame.updateMatrix();glass.setMatrixAt(role,frame.matrix);
        const slots=occupied?.[role];
        for(let j=0;j<5;j++){
          const lit=Array.isArray(slots)&&slots.includes(j);
          for(let k=0;k<4;k++)board.mesh.setColorAt(role*40+j*4+k,color.setHex(lit?0xe5ffad:role?0x79dff2:0xff9a89));
        }
      }
      if(moved||before!==activation||reduced){glass.instanceMatrix.needsUpdate=true;board.mesh.instanceColor.needsUpdate=true;}
    },
    pick(ray,includeFloor=false){
      if(disposed||!root.visible)return null;
      let nearest=null,distance=Infinity;
      for(const station of arenaStations){
        const control=station.control||{...station,y:.9,r:.7};
        const p=new T.Vector3(arenaPlace.x+control.x,control.y,arenaPlace.z+control.z);
        const sphere=new T.Sphere(p,control.r);
        const result=ray.intersectSphere(sphere,hit);
        if(result){const d=ray.origin.distanceTo(result);if(d<distance){nearest=station;distance=d;}}
      }
      if(nearest||!includeFloor)return nearest;
      const p=ray.intersectPlane(floor,hit);
      if(!p)return null;
      const local={x:p.x-arenaPlace.x,z:p.z-arenaPlace.z};
      return arenaWalkable(local)?{...local,kind:'floor'}:null;
    },
    dispose(){
      if(disposed)return;
      disposed=true;root.removeFromParent();
      root.traverse(object=>{if(object.isInstancedMesh)object.dispose();});
      for(const resource of resources)resource.dispose();
      resources.clear();root.clear();
    }
  };
}
