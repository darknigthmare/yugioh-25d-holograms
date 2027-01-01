import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {millenniumItems} from '../content/MillenniumTrials.js';

// Meshes are authored from the seven known silhouettes. The Key is an
// ankh and intentionally has no Eye of Wdjat.
export function createMillenniumRelic(id,{eco=false}={}){
 if(!millenniumItems.some(v=>v.id===id))throw new RangeError('Unknown Millennium Item');
 const root=new T.Group();root.name=millenniumItems.find(v=>v.id===id).label;
 const gold=new T.MeshStandardMaterial({color:0xd19b32,metalness:.68,roughness:.34});
 const dark=new T.MeshStandardMaterial({color:0x372514,metalness:.7,roughness:.38});
 const light=new T.MeshStandardMaterial({color:0xffe6a1,emissive:0xffbf50,emissiveIntensity:.13,metalness:.45,roughness:.22});
 const segments=eco?10:24,parts=[];
 const add=(g,m=gold,x=0,y=0,z=0,owner=root)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;owner.add(mesh);parts.push(mesh);return mesh;};
 const box=(x,y,z,w,h,d,m=gold,owner=root)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,owner);
 const orb=(x,y,z,r,m=gold,owner=root)=>add(new T.SphereGeometry(r,segments,eco?7:16),m,x,y,z,owner);
 const rod=(a,b,r=.012,m=gold,owner=root)=>{
  const p=new T.Vector3(...a),q=new T.Vector3(...b),delta=q.clone().sub(p);
  const mesh=add(new T.CylinderGeometry(r,r,delta.length(),eco?6:10),m,...p.add(q).multiplyScalar(.5).toArray(),owner);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return mesh;
 };
 const wire=(points,r=.009,m=gold,owner=root,closed=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed),eco?10:28,r,eco?4:6,closed),m,0,0,0,owner);
 const ring=(x,y,z,r,t=.022,owner=root)=>add(new T.TorusGeometry(r,t,eco?5:9,segments),gold,x,y,z,owner);
 function eye(x,y,z,size=.24,owner=root){
  const upper=[[-1,0,0],[-.52,.38,0],[.18,.42,0],[.96,.03,0]];
  const lower=[[-1,0,0],[-.4,-.23,0],[.43,-.2,0],[.96,.03,0]];
  for(const path of [upper,lower])wire(path.map(([a,b,c])=>[x+a*size,y+b*size,z+c]),.012,dark,owner);
  orb(x,y+.032*size,z+.003,size*.19,dark,owner).scale.set(1,1,.28);
  wire([[x+size*.66,y,z],[x+size*.4,y-size*.47,z],[x+size*.15,y-size*.58,z]],.012,dark,owner);
  rod([x-size*.18,y-size*.15,z],[x-size*.18,y-size*.51,z],.011,dark,owner);
 }
 let beam=null;
 if(id==='puzzle'){
  const pyramid=add(new T.ConeGeometry(.45,.66,4,1,false),gold,0,-.045,0);
  pyramid.rotation.z=Math.PI;pyramid.rotation.y=Math.PI/4;
  ring(0,.35,0,.063,.013);
  // Raised jigsaw seams follow the sloping front face.
  for(const s of [-1,1]){
   const front=points=>points.map(([x,y])=>[x,y,(y+.375)*.482+.007]);
   wire(front([[s*.287,.23],[s*.158,.08],[s*.22,-.015],[s*.075,-.13]]),.007,dark);
   wire(front([[s*.1,.232],[s*.02,.155],[s*.116,.11]]),.006,dark);
  }
  const face=new T.Group();face.position.set(0,.12,.247);face.rotation.x=Math.atan(.482);root.add(face);
  eye(0,0,.005,.15,face);
 }else if(id==='eye'){
  orb(0,0,0,.246).scale.set(1,.86,.54);
  eye(0,0,.134,.21);
 }else if(id==='ring'){
  ring(0,.015,0,.29,.024);
  wire([[-.185,.173,.005],[.185,.173,.005],[0,-.155,.005],[-.185,.173,.005]],.018);
  eye(0,.04,.027,.145);
  for(let i=0;i<5;i++){
   const a=Math.PI*.94+i*Math.PI*.265,x=.29*Math.cos(a),y=.015+.29*Math.sin(a);
   const tip=add(new T.ConeGeometry(.03,.24,eco?6:12),gold,x,y-.119,0);
   tip.rotation.z=Math.PI+(i-2)*.12;
   ring(x,y-.025,.002,.025,.007);
  }
  ring(0,.34,0,.047,.01);
 }else if(id==='key'){
  const loop=ring(0,.23,0,.143,.032);loop.scale.set(.74,1.19,1);
  box(0,-.05,0,.41,.068,.074);
  box(0,-.29,0,.071,.51,.077);
  box(0,-.545,0,.091,.044,.085);
 }else if(id==='scale'){
  rod([0,-.49,0],[0,.32,0],.033);
  box(0,-.48,0,.22,.07,.17);
  beam=new T.Group();beam.position.y=.24;root.add(beam);
  rod([-.35,0,0],[.35,0,0],.028,gold,beam);
  orb(0,.25,0,.083);eye(0,.25,.082,.062);
  for(const s of [-1,1]){
   for(const z of [-.095,.095])rod([s*.32,-.01,0],[s*.32,-.33,z],.006,gold,beam);
   rod([s*.32,-.01,0],[s*.42,-.33,0],.006,gold,beam);
   const bowl=add(new T.SphereGeometry(.129,segments,eco?5:10,0,Math.PI*2,Math.PI*.5,Math.PI*.43),gold,s*.32,-.33,0,beam);
   bowl.scale.set(1,.44,1);
   const rim=ring(s*.32,-.33,0,.129,.009,beam);rim.rotation.x=Math.PI/2;
  }
 }else if(id==='rod'){
  rod([0,-.57,0],[0,.15,0],.034);
  for(let i=0;i<4;i++){const collar=ring(0,-.17-i*.094,0,.038,.007);collar.rotation.x=Math.PI/2;}
  orb(0,.24,0,.18).scale.set(1,1,.42);eye(0,.24,.082,.154);
  for(const s of [-1,1]){
   wire([[s*.105,.12,0],[s*.24,.215,0],[s*.28,.365,0]],.035);
   for(let j=0;j<3;j++)rod([s*(.17+.035*j),.18+.045*j,0],[s*(.24+.022*j),.17+.056*j,0],.014);
  }
 }else if(id==='necklace'){
  wire([[-.36,.2,-.08],[-.28,.27,-.17],[0,.3,-.24],[.28,.27,-.17],[.36,.2,-.08]],.025);
  wire([[-.36,.2,-.08],[-.27,-.06,.08],[0,-.21,.13],[.27,-.06,.08],[.36,.2,-.08]],.033);
  for(let i=-3;i<=3;i++){
   const x=i*.084,y=-.062+.024*Math.abs(i);
   const plate=box(x,y,.066,.077,.3-.033*Math.abs(i),.047);plate.rotation.z=-i*.16;
  }
  eye(0,-.04,.103,.155);
 }
 if(id==='puzzle'||id==='ring')wire([[-.22,.84,-.03],[-.26,.63,.03],[0,.35,0],[.26,.63,.03],[.22,.84,-.03]],.009);
 function combine(owner){
  for(const child of [...owner.children])if(!child.isMesh)combine(child);
  const children=owner.children.filter(o=>o.isMesh);
  for(const material of [gold,dark,light]){
   const list=children.filter(o=>o.material===material);if(list.length<2)continue;
   const geometries=list.map(mesh=>{mesh.updateMatrix();const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();return g.applyMatrix4(mesh.matrix);});
   const merged=mergeGeometries(geometries);
   if(merged){const mesh=new T.Mesh(merged,material);mesh.castShadow=true;owner.add(mesh);for(const original of list){original.removeFromParent();original.geometry.dispose();}}
   for(const g of geometries)g.dispose();
  }
 }
 combine(root);
 const glow=add(new T.TorusGeometry(.026,.008,5,segments),light,0,id==='puzzle'?.15:id==='key'?-.29:0,id==='puzzle'?.333:.15);
 if(id==='key')glow.visible=false;
 return {id,root,
  update(t,power=0){gold.emissive.setHex(0x9c5e17);gold.emissiveIntensity=.018+.12*power;light.emissiveIntensity=.13+power*.85;glow.scale.setScalar(1+power*.15*(1+Math.sin(t*5)));if(beam)beam.rotation.z=(1-power)*.18*Math.sin(t*.72);},
  dispose(){const geos=new Set();root.traverse(o=>{if(o.geometry)geos.add(o.geometry);});for(const g of geos)g.dispose();for(const m of [gold,dark,light])m.dispose();root.removeFromParent();}
 };
}
export function attachMillenniumRelic(actor,id,{eco=false}={}){
 const relic=createMillenniumRelic(id,{eco}),head=actor.body.getObjectByName('head'),torso=actor.body.getObjectByName('Torso');
 if(id==='puzzle'||id==='ring'||id==='necklace'){
  relic.root.scale.setScalar(id==='necklace'?.58:id==='puzzle'?.33:.31);
  relic.root.position.set(0,id==='necklace'?.29:.20,.18);relic.root.rotation.x=id==='puzzle'?-.4:id==='ring'?-.13:0;torso.add(relic.root);
 }else if(id==='eye'){
  relic.root.scale.setScalar(.115);relic.root.position.set(-.043,.08,.113);head.add(relic.root);
 }else{
  relic.root.scale.setScalar(id==='rod'?.59:.42);relic.root.position.set(0,-.11,.04);actor.freeHand.add(relic.root);
 }
 relic.root.name='Equipped '+relic.root.name;return relic;
}
