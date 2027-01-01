import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau=Math.PI*2;
// The two chassis use separate outlines. Wheel axles remain independent
// of the shell so the tyre can turn without rotating the cockpit.
export function duelRunner(machine='yusei-go',{eco=false}={}){
  const white=machine==='wheel-of-fortune',root=new T.Group();
  root.name=white?'D-Wheel · Wheel of Fortune':'D-Wheel · Yusei Go';
  const materials={
    shell:new T.MeshStandardMaterial({color:white?0xf0f0eb:0xb91d32,metalness:.48,roughness:.27}),
    dark:new T.MeshStandardMaterial({color:0x151b29,metalness:.38,roughness:.46}),
    alloy:new T.MeshStandardMaterial({color:0xaebed0,metalness:.82,roughness:.29}),
    tyre:new T.MeshStandardMaterial({color:0x10131a,roughness:.94}),
    trim:new T.MeshStandardMaterial({color:white?0xe8c05e:0xe9a33b,metalness:.63,roughness:.31}),
    light:new T.MeshStandardMaterial({color:0x9bd5ed,emissive:0x72d9f4,emissiveIntensity:1.55,roughness:.26}),
    glass:new T.MeshPhysicalMaterial({color:white?0x9265ab:0xe3aa49,metalness:.26,roughness:.2,transparent:true,opacity:.76,side:T.DoubleSide})
  };
  const batches=new Map(),parts=[],wheels=[];
  const add=(g,key,parent=root)=>{
    if(!batches.has(parent))batches.set(parent,new Map());
    const bucket=batches.get(parent);if(!bucket.has(key))bucket.set(key,[]);bucket.get(key).push(g);
  };
  const box=(key,x,y,z,w,h,d,rx=0)=>{
    const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.translate(x,y,z);add(g,key);
  };
  const tube=(key,points,r=.025)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),eco?8:16,r,eco?5:8,false),key);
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
  function wheel(z,r,y=r+.02,body=false){
    const group=new T.Group();group.position.set(0,y,z);group.name='Rolling tyre';root.add(group);wheels.push(group);
    add(new T.TorusGeometry(r-.09,.09,eco?6:10,eco?24:48).rotateY(Math.PI/2),'tyre',group);
    for(const s of [-1,1]){
      add(new T.TorusGeometry(r-.16,body?.105:.027,eco?5:8,eco?24:48).rotateY(Math.PI/2).translate(s*.071,0,0),body?'shell':'alloy',group);
      add(new T.TorusGeometry(r-.195,.013,4,eco?24:48).rotateY(Math.PI/2).translate(s*.117,0,0),'trim',group);
      if(!body){
        add(new T.CylinderGeometry(.13,.13,.024,eco?10:20).rotateZ(Math.PI/2).translate(s*.11,0,0),'dark',group);
        add(new T.CylinderGeometry(.056,.056,.038,eco?8:14).rotateZ(Math.PI/2).translate(s*.13,0,0),'alloy',group);
        for(let i=0;i<5;i++){
          const a=tau*i/5,g=new T.BoxGeometry(.035,r-.23,.036);g.translate(s*.079,(r-.23)*.5,0);g.rotateX(a);add(g,'alloy',group);
        }
      }
    }
    return group;
  }
  if(white){
    wheel(.06,1.05,1.07,true);
    // The cockpit remains inside the enclosing white wheel.
    loft('shell',[[-1.42,.58,.035,.035],[-1.14,.68,.23,.11],[-.65,.83,.3,.2],[-.1,.69,.31,.14],[.67,.67,.23,.12],[1.16,.5,.035,.035]]);
    for(const s of [-1,1]){
      box('shell',s*.34,.91,-.28,.1,.18,1.37,.11);
      box('trim',s*.396,.95,-.22,.012,.022,1.16,.11);
      tube('alloy',[[s*.31,.58,.63],[s*.38,.86,.27],[s*.38,1.12,-.08]],.035);
      box('light',s*.242,.743,-1.035,.13,.06,.025);
    }
    loft('glass',[[-.98,1.11,.05,.015],[-.75,1.19,.25,.1],[-.5,1.08,.27,.15],[-.4,1.02,.21,.08]]);
  }else{
    wheel(-1.01,.44);wheel(.98,.47);
    loft('dark',[[-1.23,.52,.085,.075],[-.66,.61,.22,.23],[.08,.52,.24,.21],[.88,.5,.19,.15],[1.25,.48,.06,.075]]);
    loft('shell',[[-1.48,.61,.018,.025],[-1.27,.77,.13,.1],[-.83,.92,.3,.2],[-.42,.92,.28,.19],[.04,.7,.21,.16],[.73,.69,.25,.17],[1.33,.79,.06,.08]]);
    loft('glass',[[-.91,1.11,.035,.015],[-.71,1.24,.23,.055],[-.45,1.15,.25,.105],[-.35,1.04,.2,.08]]);
    for(const s of [-1,1]){
      tube('alloy',[[s*.15,.48,-1.01],[s*.16,.73,-.95],[s*.16,1.05,-.66]],.032);
      tube('alloy',[[s*.17,.5,.97],[s*.21,.48,.48],[s*.22,.68,.08]],.025);
      box('dark',s*.29,.41,.42,.13,.17,.62,-.13);
      box('alloy',s*.293,.42,.69,.095,.102,.41,-.13);
      box('shell',s*.3,.86,-.38,.13,.06,.52,.08);
      box('trim',s*.315,.902,-.4,.15,.014,.39,.08);
      box('light',s*.145,.81,-1.19,.085,.054,.03);
      box('shell',s*.277,.73,.92,.08,.17,.58,-.16);
      for(let j=0;j<3;j++)box('alloy',s*.342,.72+j*.04,.82,.014,.012,.27,-.16);
    }
  }
  box('dark',0,.86,.24,.35,.075,.49,.035);
  box('dark',0,1.025,.47,.23,.27,.055,.18);
  for(const s of [-1,1]){
    tube('alloy',[[0,1.03,-.35],[s*.18,1.09,-.43],[s*.35,1.06,-.32]],.019);
    box('dark',s*.329,1.066,-.331,.13,.028,.03);
    box('alloy',s*.28,.36,.19,.14,.024,.15);
  }
  box('light',0,1.06,-.42,.17,.012,.11,.21);
  box('dark',0,1.238,-.565,.245,.036,.17,-.1);
  box('light',0,1.263,-.565,.198,.009,.12,-.1);
  for(const s of [-1,1])box('trim',s*.113,1.264,-.565,.011,.01,.11,-.1);
  // A real five-card tray is visible to the rider on the left fairing.
  for(let i=0;i<5;i++){
    box('shell',-.42,1.026,-.44+i*.1,.18,.018,.094,-.1);
    box('dark',-.42,1.037,-.44+i*.1,.13,.007,.077,-.1);
    box('light',-.42,1.042,-.478+i*.1,.105,.004,.006,-.1);
  }
  for(const [parent,bucket] of batches)for(const [key,geometries] of bucket){
    const prepared=geometries.map(g=>{g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;});
    const g=mergeGeometries(prepared,false);
    for(const entry of prepared)if(!geometries.includes(entry))entry.dispose();
    for(const old of geometries)old.dispose();
    const mesh=new T.Mesh(g,materials[key]);mesh.name=key+' chassis';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);parts.push(mesh);
  }
  const cockpit=new T.Group();cockpit.name='Rider seat';cockpit.position.set(0,-.12,.31);root.add(cockpit);
  let disposed=false;
  return {root,cockpit,wheels,materials,
    animate(distance,lean=0){for(const wheel of wheels)wheel.rotation.x=distance/(white?1.05:wheel.position.z<0?.44:.47);root.rotation.z=lean;},
    dispose(){if(disposed)return;disposed=true;const owned=new Set();root.traverse(o=>{if(o.geometry)owned.add(o.geometry);});for(const g of owned)g.dispose();for(const m of Object.values(materials))m.dispose();root.removeFromParent();}
  };
}
