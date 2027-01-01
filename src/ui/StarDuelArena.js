import * as T from 'three';
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { arenaPlace,arenaBounds,arenaStations,arenaWalkable,arenaOperators,arenaVisitStations } from '../content/StarDuelArena.js';

const pi=Math.PI,tau=2*pi,sides=[-1,1];
const cream=0xe6e1d3,steel=0x9caab5,red=0xa82643,dark=0x202c3b,blue=0x33536c;
const masks=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
const segments=[[0,.068,.075,.011],[.04,.034,.011,.056],[.04,-.034,.011,.056],
  [0,-.068,.075,.011],[-.04,-.034,.011,.056],[-.04,.034,.011,.056],[0,0,.075,.011]];
const v=new T.Vector3(),frame=new T.Object3D(),color=new T.Color();

// Every console has a Deck well, five monster trays and five rear trays.
// The large holographic playing surface uses its own twenty markers.
function structure(eco,variant='classic',deviceScale=1){
  const chunks=[];
  let consoleOrigin=null;
  function part(geometry,x,y,z,sx,sy,sz,tint,angle=0,pitch=0){
    if(consoleOrigin&&deviceScale!==1){x*=deviceScale;y=consoleOrigin.y+(y-consoleOrigin.y)*deviceScale;z=consoleOrigin.z+(z-consoleOrigin.z)*deviceScale;sx*=deviceScale;sy*=deviceScale;sz*=deviceScale;}
    frame.position.set(x,y,z);frame.rotation.set(pitch,angle,0,'YXZ');frame.scale.set(sx,sy,sz);frame.updateMatrix();
    geometry.applyMatrix4(frame.matrix);color.setHex(tint);
    const data=new Float32Array(geometry.getAttribute('position').count*3);
    for(let i=0;i<data.length;i+=3){data[i]=color.r;data[i+1]=color.g;data[i+2]=color.b;}
    geometry.setAttribute('color',new T.BufferAttribute(data,3));chunks.push(geometry);
  }
  const box=(x,y,z,w,h,d,c,angle=0,pitch=0)=>part(new T.BoxGeometry(1,1,1),x,y,z,w,h,d,c,angle,pitch);
  function rounded(w,d,h,r,y,c){
    const shape=new T.Shape(),x=w/2,z=d/2;
    shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
    shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);
    shape.quadraticCurveTo(-x,z,-x,z-r);shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
    const raw=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:eco?3:6}).rotateX(-pi/2);
    const g=mergeVertices(raw);raw.dispose();part(g,0,y,0,1,1,1,c);
  }
  const Y=arenaBounds.y,blueTeam=0x5c6eab,redTeam=0x8e303e;
  rounded(10.43,9.82,1.04,.72,0,0x79303f);
  rounded(10.45,9.84,.086,.72,1.014,0xada7a4);
  box(0,Y+.008,0,9.94,.014,9.32,0x7d838a);
  for(const s of sides){
    box(s*5.15,.571,0,.135,.96,8.2,redTeam);
    box(0,.571,s*4.85,8.7,.96,.135,redTeam);
    const n=eco?24:48;
    for(let i=0;i<n;i++){
      box(s*5.222,.565,(i/(n-1)-.5)*8.11,.026,.81,.031,0xa54a58);
      box((i/(n-1)-.5)*8.71,.565,s*4.922,.031,.81,.026,0xa54a58);
    }
  }
  // The source shows a grey tiled plane, not a coloured card mat.
  for(let i=-6;i<=6;i++)box(i*.59,Y+.019,0,.012,.008,6.17,0x555f6a);
  for(let i=-5;i<=5;i++)box(0,Y+.019,i*.615,7.19,.008,.012,0x555f6a);
  if(variant==='classic'){
    for(const s of sides){
      const z=s*3.73;
      consoleOrigin={y:Y,z};
      part(new T.CylinderGeometry(1,.7,1,4,1,false,pi/4),0,Y+.43,z,1.19,.86,.49,0x8f2837);
      box(0,Y+.89,z,1.79,.075,.74,0x9f3143);
      box(0,Y+.94,z-.15*s,1.55,.026,.41,0x373a43,0,-s*.2);
      for(let j=0;j<5;j++)box((j-2)*.225,Y+.96,z-.15*s,.183,.008,.29,0xabb0b7,0,-s*.2);
      box(0,Y+.62,z-.361*s,1.4,.285,.027,0x271f2d);
      consoleOrigin=null;
      for(const d of sides){
        const x=d*4.27,q=s*3.45;
        box(x,Y+.09,q,.57,.18,.52,0x6f2939);
        box(x,Y+.977,q,.165,1.86,.194,0x8e2e42);
        box(x,Y+1.93,q,.344,.442,.244,0x8f273e);
        box(x,Y+2.167,q,.394,.071,.276,0xb14b5b);
        box(x,Y+1.92,q-s*.132,.225,.268,.025,0x302a39);
      }
    }
  }else{
    // Two adjacent red sides and two adjacent blue sides match the
    // four corner posts. Maze turns are a bounded reconstruction.
    for(const s of sides){
      box(s*4.11,Y+.38,0,.49,.76,7.88,s>0?blueTeam:redTeam);
      box(0,Y+.38,s*3.73,8.52,.76,.49,s>0?blueTeam:redTeam);
    }
    for(const op of arenaOperators('double')){
      const dye=op.team==='blue'?blueTeam:redTeam;
      const x=op.x+Math.sin(op.angle)*.83,z=op.z+Math.cos(op.angle)*.83;
      part(new T.CylinderGeometry(1,.76,1,4,1,false,pi/4),x,Y+.46,z,1.03,.92,.72,dye,op.angle);
      box(x,Y+1.01,z,.88,.13,.69,0x313d4e,op.angle,-.19);
      box(x+Math.sin(op.angle)*.38,Y+.78,z+Math.cos(op.angle)*.38,.79,.24,.028,0x172535,op.angle);
    }
    const paths=[[-4,-3,3,-3],[-4,-2,-1,-2],[1,-2,4,-2],[-3,-1,2,-1],[-4,0,-1,0],[1,0,4,0],[-3,1,0,1],[2,1,4,1],[-4,2,2,2],[-2,3,4,3],
      [-4,-3,-4,-1],[-3,-2,-3,1],[-2,0,-2,3],[-1,-3,-1,-1],[0,-2,0,1],[1,-3,1,-1],[2,-1,2,2],[3,0,3,3],[4,-2,4,0]];
    for(const [a,b,c,d] of paths){
      const x=(a+c)*.35,z=(b+d)*.35,dx=(c-a)*.7,dz=(d-b)*.7;
      box(x,Y+.39,z,Math.abs(dx)||.128,.78,Math.abs(dz)||.128,0x9ea663);
      box(x,Y+.79,z,(Math.abs(dx)||.128)+.014,.02,(Math.abs(dz)||.128)+.014,0xc0c281);
    }
  }
  const geometry=mergeGeometries(chunks);for(const chunk of chunks)chunk.dispose();geometry.computeBoundingSphere();return geometry;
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
    const anchor=new T.Object3D();anchor.position.set(x,arenaBounds.y+.026,z);anchor.rotation.y=s<0?0:pi;
    anchor.name='Arène · '+(role?'adversaire':'joueur')+' · '+(row?'Magie/Piège':'monstre')+' '+(j+1);
    root.add(anchor);(row?spells:anchors)[role].push(anchor);
    for(const d of sides){
      for(const [u,w,a,b] of [[x+d*.497,z,.022,.741],[x,z+d*.371,.995,.022]]){
        frame.position.set(u,arenaBounds.y+.028,w);frame.rotation.set(-pi/2,0,0);frame.scale.set(a,b,1);frame.updateMatrix();
        mesh.setMatrixAt(n,frame.matrix);
        mesh.setColorAt(n++,color.setHex(role?0x79dff2:0xff9a89));
      }
    }
  }
  root.add(mesh);
  return {mesh,anchors,spells};
}

function lifeDisplay(root,variant,deviceScale=1){
  const operators=arenaOperators(variant),count=operators.length;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({toneMapped:false}),42*count);
  mesh.name='Arène · points de vie publics';mesh.frustumCulled=false;
  const previous=Array.from({length:count},()=>Symbol());
  function update(lp){
    let dirty=false;
    for(let role=0;role<count;role++){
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
          if(variant==='double'){
            const op=operators[role],u=(j-2.5)*.129+x,a=op.angle;
            frame.position.set(op.x+Math.cos(a)*u+Math.sin(a)*1.226,arenaBounds.y+.78+y,op.z-Math.sin(a)*u+Math.cos(a)*1.226);
            frame.rotation.set(0,a,0);
          }else{
            frame.position.set(-s*((j-2.5)*.129+x),arenaBounds.y+.62+y,s*3.348);
            if(deviceScale!==1){frame.position.x*=deviceScale;frame.position.y=arenaBounds.y+(frame.position.y-arenaBounds.y)*deviceScale;frame.position.z=s*3.73+(frame.position.z-s*3.73)*deviceScale;}
            frame.rotation.set(0,0,0);
          }
          frame.scale.set(w,h,.006);if(variant==='classic')frame.scale.multiplyScalar(deviceScale);frame.updateMatrix();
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

export function arenaCamera(shot,eye,aim,aspect=1.6,variant='classic'){
  const narrow=T.MathUtils.clamp(1.1/aspect-1,0,1.5),{x,z}=arenaPlace,Y=arenaBounds.y;
  if(variant==='double'&&shot>=4){
    const op=arenaOperators('double')[Math.min(3,shot-4)];
    const d=new T.Vector3(-op.x,0,-op.z).normalize();
    eye.set(x+op.x+d.x*.35,Y+1.72,z+op.z+d.z*.35);
    aim.set(x+op.x+d.x*5,Y+.6,z+op.z+d.z*5);return;
  }
  switch(shot){
    case 1:eye.set(x+.227,Y+1.723,z+4.65);aim.set(x,Y+1.5,z-4.35);break;
    case 2:eye.set(x-.227,Y+1.723,z-4.65);aim.set(x,Y+1.5,z+4.35);break;
    case 3:eye.set(x+5.643,Y+2.02,z+3.89);aim.set(x+4.27,Y+1.94,z+3.45);break;
    default:eye.set(x+2.64-narrow*1.42,5.47,z+4.84);aim.set(x,Y+.271,z-.87);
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

export function createDuelArena(scene,eco=false,{reduced=false,variant='classic',deviceScale=1}={}){
  const root=new T.Group();root.name='Arène · projecteurs et cockpits';
  root.position.set(arenaPlace.x,0,arenaPlace.z);root.visible=false;scene.add(root);
  let built=false,disposed=false,surface,board,scores,beams,cores,activation=0;
  let currentVariant=variant==='double'?'double':'classic';
  const resources=new Set();
  const actorOrigins=new Map();
  function restoreActors(){
    for(const [object,pose] of actorOrigins){
      object.position.copy(pose.position);object.quaternion.copy(pose.quaternion);object.scale.copy(pose.scale);object.visible=pose.visible;
    }
    actorOrigins.clear();
  }
  function clear(){
    root.traverse(object=>{if(object.isInstancedMesh)object.dispose();});
    for(const resource of resources)resource.dispose();
    resources.clear();root.clear();built=false;board=scores=beams=cores=null;
  }
  function remember(mesh){resources.add(mesh.geometry);resources.add(mesh.material);root.add(mesh);return mesh;}
  function build(){
    built=true;
    surface=remember(new T.Mesh(structure(eco,currentVariant,deviceScale),eco?new T.MeshLambertMaterial({vertexColors:true}):
      new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.48})));
    surface.name='Arène · plateforme, pupitres et projecteurs';surface.castShadow=surface.receiveShadow=true;
    board=markers(root);scores=lifeDisplay(root,currentVariant,deviceScale);
    board.mesh.visible=currentVariant==='classic';
    for(const mesh of [board.mesh,scores.mesh]){resources.add(mesh.geometry);resources.add(mesh.material);}
    if(currentVariant==='double')return;
    cores=remember(new T.InstancedMesh(new T.CircleGeometry(.107,eco?12:24),new T.MeshBasicMaterial({
      color:0xbad7d8,transparent:true,opacity:.3,toneMapped:false,side:T.DoubleSide,forceSinglePass:true
    }),4));
    cores.name='Arène · optiques holographiques';cores.frustumCulled=false;
    beams=remember(new T.InstancedMesh(new T.ConeGeometry(.261,2.48,eco?12:24,1,true),new T.MeshBasicMaterial({
      color:0x9cc8d8,transparent:true,opacity:.057,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true
    }),4));
    beams.name='Arène · faisceaux de projection';beams.frustumCulled=false;
    const up=new T.Vector3(0,1,0),normal=new T.Vector3(0,0,1),delta=new T.Vector3();
    let k=0;
    for(const s of sides)for(const d of sides){
      const head=new T.Vector3(d*4.27,arenaBounds.y+1.94,s*3.45-.147*s);
      delta.set(-head.x,-1.7,-head.z).normalize();
      frame.position.copy(head);frame.quaternion.setFromUnitVectors(normal,delta);frame.scale.setScalar(1);frame.updateMatrix();
      cores.setMatrixAt(k,frame.matrix);
      const target=new T.Vector3(d*1.1,arenaBounds.y+.05,s*.5);
      delta.subVectors(head,target);frame.position.copy(head).add(target).multiplyScalar(.5);
      frame.quaternion.setFromUnitVectors(up,delta.clone().normalize());frame.scale.set(1.5,delta.length()/2.48,1.5);frame.updateMatrix();
      beams.setMatrixAt(k++,frame.matrix);
    }
  }
  const hit=new T.Vector3(),floor=new T.Plane(new T.Vector3(0,1,0),-arenaBounds.y);
  function setVariant(id){
    const next=id==='double'?'double':'classic';
    if(next===currentVariant||disposed)return;
    currentVariant=next;clear();activation=0;
  }
  return {
    root,setVariant,restoreActors,
    get variant(){return currentVariant;},
    get operators(){return arenaOperators(currentVariant);},
    get anchors(){return board?.anchors||[];},
    get spellAnchors(){return board?.spells||[];},
    get lifePoints(){return scores?.values.map(v=>typeof v==='number'?v:null)||arenaOperators(currentVariant).map(()=>null);},
    camera:(shot,eye,aim,aspect)=>arenaCamera(shot,eye,aim,aspect,currentVariant),
    walkCamera:arenaWalkingCamera,
    prepare(){if(!disposed&&!built)build();},
    placeActors(actors,t,{active=false,lp=[],visitor=false,eye=null}={}){
      const operators=arenaOperators(currentVariant);
      for(let i=0;i<Math.min(operators.length,actors.length);i++){
        const actor=actors[i],op=operators[i];if(!actor?.root)continue;
        if(!actorOrigins.has(actor.root))actorOrigins.set(actor.root,{position:actor.root.position.clone(),quaternion:actor.root.quaternion.clone(),scale:actor.root.scale.clone(),visible:actor.root.visible});
        if(visitor&&i===0)continue;
        actor.root.visible=true;
        actor.root.position.set(arenaPlace.x+op.x,op.y,arenaPlace.z+op.z);actor.root.rotation.y=op.angle;actor.root.scale.setScalar(1);
        if(eye&&Math.hypot(actor.root.position.x-eye.x,actor.root.position.z-eye.z)<.72){actor.root.visible=false;continue;}
        if(actor.equipment==='legacy')actor.setEquipment?.('battle-city');
        actor.update(t+i*.37);actor.duelPose?.(active?1:0,{lp:Number.isSafeInteger(lp[i])?lp[i]:null,occupied:[]});
      }
    },
    draw(t,eye,{active=false,lp=null,occupied=[[],[]],visit=false,dt=.016,variant=currentVariant}={}){
      if(disposed)return;setVariant(variant);
      root.visible=visit||active&&Math.hypot(eye.x-arenaPlace.x,eye.z-arenaPlace.z)<(eco?42:64)&&eye.y<24;
      if(!root.visible)return;if(!built)build();
      const step=reduced?1:1-Math.exp(-Math.max(0,Math.min(.1,dt))*7.5);
      activation+=((active?1:0)-activation)*step;
      const clock=reduced?0:Number.isFinite(t)?t:0;scores.update(lp);
      board.mesh.material.opacity=.13+.63*activation;
      if(beams){beams.visible=activation>.01;beams.material.opacity=activation*(.052+.005*Math.sin(clock*1.8));}
      if(cores)cores.material.opacity=.26+.65*activation;
      for(let role=0;role<2;role++)for(let j=0;j<5;j++){
        const lit=Array.isArray(occupied?.[role])&&occupied[role].includes(j);
        for(let k=0;k<4;k++)board.mesh.setColorAt(role*40+j*4+k,color.setHex(lit?0xe5ffad:role?0x79dff2:0xff9a89));
      }
      board.mesh.instanceColor.needsUpdate=true;
    },
    pick(ray,includeFloor=false){
      if(disposed||!root.visible)return null;
      let nearest=null,distance=Infinity;
      for(const station of arenaVisitStations(currentVariant)){
        const control=station.control||{...station,y:arenaBounds.y+.9,r:.7};
        const p=new T.Vector3(arenaPlace.x+control.x,control.y,arenaPlace.z+control.z);
        const result=ray.intersectSphere(new T.Sphere(p,control.r),hit);
        if(result){const d=ray.origin.distanceTo(result);if(d<distance){nearest=station;distance=d;}}
      }
      if(nearest||!includeFloor)return nearest;
      const p=ray.intersectPlane(floor,hit);if(!p)return null;
      const local={x:p.x-arenaPlace.x,z:p.z-arenaPlace.z};
      return arenaWalkable(local,currentVariant)?{...local,kind:'floor'}:null;
    },
    dispose(){if(disposed)return;disposed=true;restoreActors();root.removeFromParent();clear();}
  };
}
