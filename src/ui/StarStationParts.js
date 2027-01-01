import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';

export const ink=0x14283c,graphite=0x243546,blue=0x1265a0,cerulean=0x0e83ac,milk=0xe6e9e3;
export const steel=0x5c748a,alloy=0x9aaebb,chrome=0xc6d4df,tint=0x4288ac;
export const led=0xd9fcff,amber=0xffbd49,red=0xe24446,green=0x71ffd6;
export const sides=[-1,1],half=Math.PI/2;

// One buffer per finish and shape. Keep positions in local metres until
// the station is attached to the city, away from the street geometry.
export function fittingRoom(root,eco){
  const groups=new Map(),sample=new T.Object3D();
  const finishes={
    satin:eco?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.43,metalness:.18}),
    steel:new T.MeshStandardMaterial({roughness:.28,metalness:.36}),
    leds:new T.MeshBasicMaterial({toneMapped:false}),
    glass:new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide,
      toneMapped:false,forceSinglePass:true})
  };
  const shapes={block:new T.BoxGeometry(),tube:new T.CylinderGeometry(1,1,1,eco?10:16),
    round:new RoundedBoxGeometry(1,1,1,1,.09),pane:new T.PlaneGeometry()};
  function add(shape,finish,matrix,color){
    const id=shape+' · '+finish;
    if(!groups.has(id))groups.set(id,{geo:shapes[shape],mat:finishes[finish],poses:[]});
    groups.get(id).poses.push([matrix,new T.Color(color)]);
  }
  function part(shape,finish,x,y,z,w,h,d,color,yaw=0,tilt=0,roll=0){
    sample.position.set(x,y,z);
    sample.rotation.set(tilt,yaw,roll,'YXZ');
    sample.scale.set(w,h,d);
    sample.updateMatrix();
    add(shape,finish,sample.matrix.clone(),color);
  }
  function box(x,y,z,w,h,d,c,lit=false,yaw=0,tilt=0,roll=0){
    part('block',lit?'leds':'satin',x,y,z,w,h,d,c,yaw,tilt,roll);
  }
  function metal(x,y,z,w,h,d,c=chrome,yaw=0,tilt=0,roll=0){
    part('round','steel',x,y,z,w,h,d,c,yaw,tilt,roll);
  }
  function rod(x,y,z,r,h,c=chrome,yaw=0,tilt=0,roll=0){
    part('tube','steel',x,y,z,r,h,r,c,yaw,tilt,roll);
  }
  function glass(x,y,z,w,h,c=tint,yaw=0,tilt=0,roll=0){
    part('pane','glass',x,y,z,w,h,1,c,yaw,tilt,roll);
  }
  // The barrel vault curves across the hall and climbs over the two
  // flights. A pane spans four exact corners, including the pitched ones.
  function skylight(x,y,z,dx,dy,dz,rise){
    const matrix=new T.Matrix4().set(dx,0,0,x, dy,rise,1,y, 0,-dz,0,z, 0,0,0,1);
    add('pane','glass',matrix,0x85d4e5);
  }
  function finish(){
    for(const [id,{geo,mat,poses}] of groups){
      const mesh=new T.InstancedMesh(geo,mat,poses.length);
      mesh.name='Gare · '+id;
      for(const [i,[matrix,c]] of poses.entries()){
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,c);
      }
      mesh.castShadow=!eco&&mat===finishes.satin;
      mesh.receiveShadow=mat===finishes.satin||mat===finishes.steel;
      root.add(mesh);
    }
    groups.clear();
  }
  return {box,metal,rod,glass,skylight,finish};
}

// The venue exhibits already decoded the public card illustrations. Reuse
// the same GPU texture in the station with a second set of UVs.
export function stationPanels(root,eco,city=root.parent){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return {panel(){},poster(){},finish(){}};
  const scale=eco?.5:1;
  canvas.width=2048*scale;canvas.height=1536*scale;
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  texture.name='Ligne M · panneaux bilingues';
  const signs={name:[0,0,1240,260],exit:[1248,0,800,230],line:[0,268,1400,240],ticket:[1410,272,624,213],
    depart:[0,520,1120,408],tournament:[1130,510,914,382],
    west:[0,940,1020,174],east:[1024,940,1020,174],
    staff:[0,1124,690,177],info:[700,1124,640,177],logo:[1350,1124,670,177],
    stairs:[0,1310,1130,214],kiosk:[1140,1310,868,214]};
  const navy='#0c2036',white='#eff7f5',gold='#ffc648',azure='#0073ad',signal='#ca1f36';
  function paint(jp){
    function rect(x,y,w,h,color){
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    function text(t,x,y,size,color=white,width=680){
      ctx.fillStyle=color;
      ctx.font='700 '+size+'px '+(jp?'CityJP, ':'')+'Inter, sans-serif';
      ctx.textBaseline='middle';
      ctx.textAlign='center';
      ctx.fillText(t,x,y,width);
    }
    function mark(x,y,size,key='M03',color=azure){
      ctx.lineWidth=size*.087;
      ctx.strokeStyle=color;
      ctx.fillStyle=white;
      ctx.beginPath();ctx.arc(x,y,size*.45,0,2*Math.PI);
      ctx.fill();ctx.stroke();
      text(key,x,y,size*.32,navy,size*.61);
    }
    function arrow(x,y,r,rot=0,color=white){
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);
      ctx.lineWidth=r*.21;ctx.strokeStyle=color;
      ctx.beginPath();ctx.moveTo(0,r*.7);ctx.lineTo(0,-r*.68);
      ctx.moveTo(-r*.54,-r*.15);ctx.lineTo(0,-r*.68);ctx.lineTo(r*.54,-r*.15);
      ctx.stroke();ctx.restore();
    }
    rect(0,0,2048,1536,navy);
    rect(...signs.name,white);
    rect(0,228,1240,32,azure);
    mark(139,113,171);
    text(jp?'中央駅':'GARE',462,106,108,navy,382);
    rect(699,34,4,162,azure);
    text('CENTRE',971,91,92,navy,420);
    text('MONORAIL',971,174,42,azure,418);
    rect(...signs.exit,gold);
    arrow(1368,116,94,0,navy);
    text(jp?'南口':'SUD',1560,113,102,navy,200);
    text('SORTIE',1832,113,80,navy,320);
    rect(...signs.line,white);
    rect(89,364,1224,12,azure);
    ['PORT','VALLÉE OUEST','CENTRE','VALLÉE EST','JARDINS'].forEach((label,i)=>{
      const x=124+288*i;
      mark(x,370,104,'M0'+(i+1),i===2?signal:azure);
      text(label,x,463,30,navy,247);
    });
    rect(...signs.ticket,azure);
    text(jp?'切符売場':'BILLETS',1720,346,75);
    text('BILLETS  /  TICKETS',1720,436,35);
    rect(...signs.depart,'#070e1c');
    rect(0,520,1120,92,azure);
    text(jp?'列車案内':'LIGNE M',200,564,57,white,350);
    text('DÉPARTS     /     DEPARTURES',728,565,43,white,718);
    for(const [i,label] of ['Port des lanternes','Vallée ouest','Vallée est','Jardins de verre'].entries()){
      const y=658+i*76;
      rect(19,y+36,1080,2,'#445069');
      arrow(72,y,26,i<2?-half:half,gold);
      text(label,413,y,47,gold,569);
      text(i<2?'OUEST':'EST',840,y,32,white,166);
      text('M0'+[1,2,4,5][i],1004,y,39,'#9bffd7',105);
    }
    rect(...signs.tournament,signal);
    rect(1130,804,914,88,'#0b172b');
    text(jp?'決闘者大会':'TOURNOI',1580,615,108,white,818);
    text('DUEL  /  ARENA',1580,742,68,gold,768);
    text('C I T É    D E S    D I X    É T O I L E S',1587,850,33,white,826);
    for(const [i,sign] of ['west','east'].entries()){
      rect(...signs[sign],azure);
      const x=i?1024:0;
      arrow(x+(i?937:83),1023,64,i?half:-half);
      text(i?'VALLÉE EST   ·   JARDINS':'PORT   ·   VALLÉE OUEST',x+(i?446:574),1023,62,white,794);
    }
    for(const [key,a,b,color] of [['staff','受付','GUICHET',azure],['info','案内','INFORMATIONS',navy],
      ['logo','デュエル','DUEL',signal],['kiosk','カードショップ','CARTES',signal]]){
      const [x,y,w,h]=signs[key];rect(x,y,w,h,color);
      text(jp?a:b,x+w*.5,y+h*.38,h*.46,white,w*.9);
      text(jp?b:'CENTRE',x+w*.5,y+h*.8,h*.223,white,w*.86);
    }
    rect(...signs.stairs,navy);rect(0,1500,1130,24,azure);
    arrow(108,1400,74,0,gold);
    text(jp?'乗車口':'ACCÈS',417,1397,90,white,354);
    text('QUAI  /  M03',872,1397,64,gold,439);
    texture.needsUpdate=true;
  }
  paint(false);
  let live=true;
  onExhibitClose(texture,()=>{live=false;});
  cityLetters().then(ok=>{if(live&&ok)paint(true);});
  function sheet(material,w,h,name){
    const points=[],indices=[],uv=[];
    function panel(area,x,y,z,width,height,angle=0){
      const [a,b,l,d]=area,c=Math.cos(angle),s=Math.sin(angle);
      const n=points.length/3;
      for(const j of sides)for(const i of sides){
        points.push(x+i*width*.5*c,y+j*height*.5,z-i*width*.5*s);
        uv.push((a+l*.5+i*(l*.5-2))/w,1-(b+d*.5-j*(d*.5-2))/h);
      }
      indices.push(n,n+1,n+2,n+2,n+1,n+3);
    }
    function finish(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);
      const mesh=new T.Mesh(g,material);
      mesh.name=name;
      root.add(mesh);
    }
    return {panel,finish};
  }
  const screens=sheet(new T.MeshBasicMaterial({map:texture,toneMapped:false}),2048,1536,'Gare · signalétique');
  const app=city.getObjectByName('Tournament Deck exhibits');
  if(app)app.material.userData.sharedCampaignResource=true;
  const art=app&&sheet(app.material,1024,768,'Gare · affiches de tournoi');
  function poster(i,...args){art?.panel([i%4*256,Math.floor(i/4)*256,256,256],...args);}
  return {panel:(name,...args)=>screens.panel(signs[name],...args),poster,finish(){screens.finish();art?.finish();}};
}
