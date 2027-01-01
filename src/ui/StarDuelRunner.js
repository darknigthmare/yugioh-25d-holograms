import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { runnerProfile } from '../content/StarRidingCatalogue.js';
import { runnerChassis } from './RunnerChassis.js';

const tau=Math.PI*2;
// The two chassis use separate outlines. Wheel axles remain independent
// of the shell so the tyre can turn without rotating the cockpit.
export function duelRunner(machine='yusei-go',{eco=false}={}){
  const p=runnerProfile(machine),white=p.kind==='monowheel',root=new T.Group();
  root.name='D-Wheel · '+p.name;root.userData.machine=p.id;
  const axialScale=p.family==='yusei'?.9:1,dy=p.seat-.86;
  const controlZ=white?-.47:0;
  const cockpitLift=['horse','unicorn','norse','knight'].includes(p.kind)?.4:
    ['beast','cerberus','paradox','chariot','sergey','ancient','van'].includes(p.kind)?.65:0;
  const trim=p.id==='monoceros-andre'?0x3c9adc:p.id==='monoceros-breo'?0x62b76a:p.id==='monoceros-jean'?0xc64948:
    p.id==='deep-fissure-gamma'?0xf59a4c:p.series==='ARC-V'?0xf0cd69:white?0xe8c05e:0xe9a33b;
  const materials={
    shell:new T.MeshStandardMaterial({color:p.color,metalness:.48,roughness:.27}),
    dark:new T.MeshStandardMaterial({color:0x151b29,metalness:.38,roughness:.46}),
    alloy:new T.MeshStandardMaterial({color:0xaebed0,metalness:.82,roughness:.29}),
    tyre:new T.MeshStandardMaterial({color:0x10131a,roughness:.94}),
    trim:new T.MeshStandardMaterial({color:trim,metalness:.63,roughness:.31}),
    light:new T.MeshStandardMaterial({color:0x9bd5ed,emissive:0x72d9f4,emissiveIntensity:1.55,roughness:.26}),
    glass:new T.MeshPhysicalMaterial({color:white?0x9265ab:0xe3aa49,metalness:.26,roughness:.2,transparent:true,opacity:.34,side:T.DoubleSide})
  };
  if(p.family==='yusei')materials.pearl=new T.MeshStandardMaterial({color:0xe8e8dc,metalness:.18,roughness:.33});
  if(p.id==='blackbird-arcv'){materials.trim.emissive.set(trim);materials.trim.emissiveIntensity=.58;}
  if(p.kind==='eagle')materials.glass.color.set(0x81b3c2);
  if(p.id.startsWith('bloody-kiss'))materials.glass.color.set(0xbb6d98);
  if(p.monochrome){
    for(const [key,grey] of Object.entries({dark:0x171717,alloy:0xbcbcbc,tyre:0x111111,trim:0x888888,light:0xdddddd,glass:0xbcbcbc}))materials[key].color.set(grey);
    materials.light.emissive.set(0xaaaaaa);
  }
  const batches=new Map(),parts=[],wheels=[];
  const add=(g,key,parent=root)=>{
    if(parent===root){g.scale(1,1,axialScale);g.translate(0,dy,0);}
    if(!batches.has(parent))batches.set(parent,new Map());
    const bucket=batches.get(parent);if(!bucket.has(key))bucket.set(key,[]);bucket.get(key).push(g);
  };
  const box=(key,x,y,z,w,h,d,rx=0)=>{
    const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.translate(x,y,z);add(g,key);
  };
  const tube=(key,points,r=.025,parent=root)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),eco?8:16,r,eco?5:8,false),key,parent);
  function loft(key,stations,n=eco?6:10){
    const positions=[],indices=[];
    for(const [z,y,w,h] of stations)for(let i=0;i<n;i++){
      const a=i*tau/n;positions.push(w*Math.cos(a),y+h*Math.sin(a),z);
    }
    for(let j=0;j<stations.length-1;j++)for(let i=0;i<n;i++){
      const a=j*n+i,b=j*n+(i+1)%n,c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;indices.push(a,b,c,b,d,c);
    }
    const first=positions.length/3;positions.push(0,stations[0][1],stations[0][0]);
    const last=positions.length/3;positions.push(0,stations.at(-1)[1],stations.at(-1)[0]);
    for(let i=0;i<n;i++){indices.push(first,(i+1)%n,i);const start=(stations.length-1)*n;indices.push(last,start+i,start+(i+1)%n);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();add(g,key);
  }
  function wheel(z,r,y=r,body=false,x=0){
    const group=new T.Group();group.position.set(x,y,z);group.name='Rolling tyre';group.userData.radius=r;root.add(group);wheels.push(group);
    const rubber=Math.min(.09,.24*r),rim=Math.max(.045,r-1.8*rubber);
    add(new T.TorusGeometry(r-rubber,rubber,eco?6:10,eco?24:48).rotateY(Math.PI/2),'tyre',group);
    for(const s of [-1,1]){
      add(new T.TorusGeometry(rim,body?.105:Math.min(.027,r*.06),eco?5:8,eco?24:48).rotateY(Math.PI/2).translate(s*.071,0,0),body?'shell':'alloy',group);
      add(new T.TorusGeometry(rim*.88,.013,4,eco?24:48).rotateY(Math.PI/2).translate(s*.117,0,0),'trim',group);
      if(!body){
        add(new T.CylinderGeometry(r*.29,r*.29,.024,eco?10:20).rotateZ(Math.PI/2).translate(s*.11,0,0),'dark',group);
        add(new T.CylinderGeometry(r*.13,r*.13,.038,eco?8:14).rotateZ(Math.PI/2).translate(s*.13,0,0),'alloy',group);
        for(let i=0;i<5;i++){
          const a=tau*i/5,g=new T.BoxGeometry(.035,r*.49,.036);g.translate(s*.079,r*.245,0);g.rotateX(a);add(g,'alloy',group);
        }
      }
    }
    return group;
  }
  if(white){
    wheel(1.02,1.05,1.05,true);
    // The cockpit remains inside the enclosing white wheel.
    loft('shell',[[-1.42,.77,.13,.07],[-1.1,.95,.36,.15],[-.57,.96,.4,.21],[-.17,.82,.39,.17],[.24,.76,.25,.13]]);
    for(const s of [-1,1]){
      box('shell',s*.34,.91,-.28,.1,.18,1.37,.11);
      box('trim',s*.396,.95,-.22,.012,.022,1.16,.11);
      tube('alloy',[[s*.31,.58,.63],[s*.38,.86,.27],[s*.38,1.12,-.08]],.035);
      box('light',s*.242,.743,-1.035,.13,.06,.025);
    }
    loft('glass',[[-.98,1.11,.05,.015],[-.75,1.19,.25,.1],[-.5,1.08,.27,.15],[-.4,1.02,.21,.08]]);
  }else if(p.family==='yusei'){
    wheel(-1.025,.31);wheel(1.025,.34);
    loft('dark',[[-1.23,.52,.085,.075],[-.66,.61,.22,.23],[.08,.52,.24,.21],[.88,.5,.19,.15],[1.25,.48,.06,.075]]);
    loft('shell',[[-1.48,.61,.018,.025],[-1.27,.77,.13,.1],[-.83,.92,.3,.2],[-.42,.92,.28,.19],[.04,.7,.21,.16],[.73,.69,.25,.17],[1.33,.79,.06,.08]]);
    loft('glass',[[-.91,1.11,.035,.015],[-.71,1.24,.23,.055],[-.45,1.15,.25,.105],[-.35,1.04,.2,.08]]);
    for(const s of [-1,1]){
      tube('alloy',[[s*.15,.31,-1.025/axialScale],[s*.16,.73,-.95],[s*.16,1.05,-.66]],.032);
      tube('alloy',[[s*.17,.34,1.025/axialScale],[s*.21,.48,.48],[s*.22,.68,.08]],.025);
      box('dark',s*.29,.41,.42,.13,.17,.62,-.13);
      box('alloy',s*.293,.42,.69,.095,.102,.41,-.13);
      box('shell',s*.3,.86,-.38,.13,.06,.52,.08);
      box('trim',s*.315,.902,-.4,.15,.014,.39,.08);
      box('light',s*.145,.81,-1.19,.085,.054,.03);
      box('shell',s*.277,.73,.92,.08,.17,.58,-.16);
      for(let j=0;j<3;j++)box('alloy',s*.342,.72+j*.04,.82,.014,.012,.27,-.16);
    }
  }else runnerChassis({p,box,tube,loft,wheel,add,root,eco});
  if(p.family==='yusei'){
    const arch=new T.TorusGeometry(.7,.09,eco?6:10,eco?52:104,Math.PI*1.3);
    arch.rotateY(Math.PI/2);arch.scale(1,1,.8);arch.translate(0,1.16,.88);add(arch,'shell');
    for(const s of [-1,1])tube('alloy',[[s*.072,1.14,.2],[s*.072,1.61,.48],[s*.072,1.84,.95],[s*.072,1.55,1.3]],.018);
    for(const s of [-1,1]){
      const shape=new T.Shape(),outline=[[-1.29,.35],[-1.24,.58],[-.92,.91],[-.64,.75],[-.71,.56],[-1.03,.47]];
      outline.forEach(([z,y],i)=>shape[i?'lineTo':'moveTo'](-z/axialScale,y));shape.closePath();
      const panel=new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false});panel.rotateY(Math.PI/2);panel.translate(s<0?-.2:.175,0,0);add(panel,'pearl');
    }
  }
  if(p.id==='yusei-wing'||p.id==='fortune-arcv')for(const s of [-1,1]){
    tube('alloy',[[s*.21,.92,.3],[s*.57,1.2,.73],[s*.92,1.37,.93]],.035);
    for(let i=0;i<4;i++)box('shell',s*(.5+i*.12),1.04+i*.07,.81,.14,.035,.61-i*.07,-.15);
  }
  if(p.id==='yusei-zone'){box('dark',.42,.84,-.25,.13,.13,.64);tube('alloy',[[.42,.84,-.55],[.42,.84,-.81]],.048);}
  if(p.id==='goodwin-manga')for(const s of [-1,1]){box('dark',s*.36,.82,.79,.25,.25,.51);box('alloy',s*.36,.82,1.05,.19,.19,.09);}
  const control=(key,x,y,z,w,h,d,rx=0)=>box(key,x,y+cockpitLift,z+controlZ,w,h,d,rx);
  control('dark',0,.86,.24,.35,.075,.49,.035);
  control('dark',0,1.025,.47,.23,.27,.055,.18);
  for(const s of [-1,1]){
    tube('alloy',[[0,1.03+cockpitLift,-.35+controlZ],[s*.18,1.09+cockpitLift,-.43+controlZ],[s*.35,1.06+cockpitLift,-.32+controlZ]],.019);
    control('dark',s*.329,1.066,-.331,.13,.028,.03);
    control('alloy',s*.28,.36,.19,.14,.024,.15);
  }
  control('light',0,1.06,-.42,.17,.012,.11,.21);
  control('dark',0,1.238,-.565,.245,.036,.17,-.1);
  control('light',0,1.263,-.565,.198,.009,.12,-.1);
  for(const s of [-1,1])control('trim',s*.113,1.264,-.565,.011,.01,.11,-.1);
  // A real five-card tray is visible to the rider on the left fairing.
  for(let i=0;i<5;i++){
    control('shell',-.42,1.026,-.44+i*.1,.18,.018,.094,-.1);
    control('dark',-.42,1.037,-.44+i*.1,.13,.007,.077,-.1);
    control('light',-.42,1.042,-.478+i*.1,.105,.004,.006,-.1);
  }
  for(const [parent,bucket] of batches)for(const [key,geometries] of bucket){
    const prepared=geometries.map(g=>{g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;});
    const g=mergeGeometries(prepared,false);
    for(const entry of prepared)if(!geometries.includes(entry))entry.dispose();
    for(const old of geometries)old.dispose();
    const mesh=new T.Mesh(g,materials[key]);mesh.name=key+' chassis';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);parts.push(mesh);
  }
  const cockpit=new T.Group();cockpit.name='Rider seat';cockpit.position.set(0,p.seat-.98+cockpitLift,(.31+controlZ)*axialScale);root.add(cockpit);
  const fit={seat:new T.Vector3(0,p.seat+cockpitLift,(.24+controlZ)*axialScale),
    grips:[-1,1].map(s=>new T.Vector3(s*.329,1.066+dy+cockpitLift,(-.331+controlZ)*axialScale)),
    pegs:[-1,1].map(s=>new T.Vector3(s*.28,.36+dy+cockpitLift,(.19+controlZ)*axialScale))};
  root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),centre=bounds.getCenter(new T.Vector3());
  const dimensions=Object.freeze({width:size.x,height:size.y,length:size.z,centre:centre.toArray()});
  let disposed=false;
  return {root,cockpit,wheels,materials,profile:p,fit,dimensions,
    animate(distance,lean=0){for(const wheel of wheels)wheel.rotation.x=distance/wheel.userData.radius;root.rotation.z=lean;},
    dispose(){if(disposed)return;disposed=true;const owned=new Set();root.traverse(o=>{if(o.geometry)owned.add(o.geometry);});for(const g of owned)g.dispose();for(const m of Object.values(materials))m.dispose();root.removeFromParent();}
  };
}
