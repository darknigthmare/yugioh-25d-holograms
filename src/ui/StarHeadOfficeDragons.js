import * as T from 'three';
import { lamp,metal } from './StarRelief.js';
import { drakeTools } from './HologramDrakes.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';

// Statue footprints, heights and orientations are shared by the plinths
// and the three instances. The central dragon faces the open part of the bay.
export const plinths=[
  {x:25.43,y:19.48,z:-21.037,angle:-.614,scale:2.24},
  {x:32.73,y:20.63,z:-20.36,angle:.145,scale:2.453},
  {x:40.03,y:19.48,z:-21.037,angle:.817,scale:2.24}
];

// Sample whole ribs and cross sections of the existing model, never a
// spatial grid. Thin parts such as the opposed jaws must remain separate.
function detail(name,level){
  const high=level===2,mid=level===1;
  if(!high&&/collar|cuff|inner-gum|nostril|chiseled|recessed|socket|glint|hinged-knuckle|elbow/.test(name))return;
  if(!level&&/spine-|belly|flank|fang|pupil|swept-eye|long-ridged|armored-temple|ridge|clavicle|jaw-dragon|cheek-fin-.*-1|plated-knee/.test(name))return;
  if(name.startsWith('neck-collar')&&Number(name.at(-1))%2===1)return;
  if(name.includes('fang'))return [high?4:3,2];
  if(name.includes('membrane'))return [high?5:mid?4:3,high?7:mid?5:4];
  if(name.startsWith('wing'))return [high?4:3,high?6:mid?4:3];
  if(name.startsWith('belly'))return [high?4:3,high?4:2];
  if(/head-|jaw-0|continuous|fitted|haunch/.test(name))return [high?9:mid?6:5,high?10:mid?6:4];
  if(/foreclaw-|hook|blade|talon|spine-|crown|occipital|temple|swept|cheek|horn/.test(name))return [high?4:3,high?5:mid?3:2];
  return [high?5:mid?4:3,high?4:3];
}

function pigment(name,kind){
  if(name.includes('glint'))return 0xf2faff;
  if(kind==='eye')return 0x16bff3;
  if(name.includes('pupil'))return 0x071827;
  if(name.includes('membrane'))return 0x90b4d2;
  if(kind==='dark')return 0x40516c;
  if(kind==='accent')return 0xf4faff;
  return 0xdfedf9;
}

// The sweep and loft helpers start with an indexed strip across two
// rows (0,1,stride). A closed volume ends with two fan centres. Preserve
// the open borders of the belly scales and the wing membranes.
function resample(geo,output,vertex,[columns,rows]){
  if(geo.type==='SphereGeometry'||geo.type==='ConeGeometry'){
    for(const i of geo.index.array)output.push(vertex(i));
    return;
  }
  const {position,uv}=geo.attributes,ring=geo.type==='TorusGeometry';
  const stride=ring?geo.parameters.tubularSegments+1:geo.index.getX(2);
  const height=Math.floor(position.count/stride);
  const capped=position.count%stride===2;
  const wrap=capped||ring;
  const width=wrap&&!ring&&uv?.getX(stride-1)!==1?stride:stride-1;
  const nx=ring?8:Math.min(columns,width),ny=ring?3:Math.min(rows-1,height-1);
  function at(i,j){
    const u=wrap&&i===nx?0:Math.round(width*i/nx);
    const v=ring&&j===ny?0:Math.round((height-1)*j/ny);
    return vertex(v*stride+u);
  }
  for(let i=0;i<nx;i++){
    let a=at(i,0),b=at(i+1,0);
    if(capped)output.push(vertex(position.count-2),b,a);
    for(let j=1;j<=ny;j++){
      const c=at(i,j),d=at(i+1,j);
      output.push(a,b,c,b,d,c);
      a=c;b=d;
    }
    if(capped)output.push(vertex(position.count-1),a,b);
  }
}

// Bake the reference pose once. Each casting has a single vertex pool.
// Distance switches only the visible range of its index, with no second
// traversal of the sculpt, extra material or simultaneous LOD meshes.
function casting(eco){
  const pos=[],norm=[],finish=[],ranges=eco?[[],[]]:[[],[],[]];
  const mark=new T.Object3D();
  function part(name,geo,kind,center,size=[1,1,1],rotation=[0,0,0]){
    const {position,normal,color}=geo.attributes,ink=pigment(name,kind);
    const remap=new Uint16Array(position.count);
    function vertex(i){
      if(remap[i])return remap[i]-1;
      const id=pos.length/3,shade=color?.getZ(i);
      const occlusion=shade===undefined?1:Math.min(1.03,.51+.6*Math.sqrt(shade));
      remap[i]=id+1;
      pos.push(position.getX(i),position.getY(i),position.getZ(i));
      norm.push(Math.round(127*normal.getX(i)),Math.round(127*normal.getY(i)),Math.round(127*normal.getZ(i)));
      for(const shift of [16,8,0])finish.push(Math.min(255,Math.round(((ink>>shift)&255)*occlusion)));
      finish.push(kind==='eye'?lamp:metal);
      return id;
    }
    mark.position.set(...center);
    mark.scale.set(...size).multiplyScalar(.7);
    mark.position.multiplyScalar(.7);
    mark.rotation.set(...rotation);
    mark.updateMatrix();
    geo.applyMatrix4(mark.matrix);
    for(let i=ranges.length-1;i>=0;i--){
      const grid=detail(name,i);
      if(grid)resample(geo,ranges[i],vertex,grid);
    }
    geo.dispose();
  }
  function sphere(name,kind,center,size){
    const small=/glint|pupil|nostril/.test(name);
    part(name,new T.SphereGeometry(1,eco?5:6,small?2:eco?3:4),kind,center,size);
  }
  function cone(name,kind,center,size,rotation){
    part(name,new T.ConeGeometry(1,1,eco?3:4),kind,center,size,rotation);
  }
  const profile=resolveHologramMonsterProfile({id:89631139,attribute:'LIGHT'});
  drakeTools({part,sphere,cone}).armoredDrake(profile);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Int8BufferAttribute(norm,3,true));
  geo.setAttribute('finish',new T.Uint8BufferAttribute(finish,4));
  geo.setIndex(ranges.flat());
  geo.computeBoundingBox();
  geo.translate(0,-geo.boundingBox.min.y,0);
  geo.computeBoundingSphere();
  let start=0;
  geo.userData.ranges=ranges.map(indices=>{
    const range=[start,indices.length];
    start+=indices.length;
    return range;
  });
  geo.setDrawRange(...geo.userData.ranges.at(-1));
  return geo;
}

// A venue camera and a second canvas can coexist during a Duel. Share
// only immutable CPU arrays. Each renderer needs its own attributes,
// draw range, upload state and disposal callbacks. No strong cache
// entry keeps the arrays alive after the last stage closes.
const previous=[];
function localCasting(eco){
  const key=Number(!!eco),prior=previous[key]?.deref();
  const geo=prior?new T.BufferGeometry():casting(eco);
  if(prior){
    for(const [name,a] of Object.entries(prior.attributes))
      geo.setAttribute(name,new T.BufferAttribute(a.array,a.itemSize,a.normalized));
    geo.setIndex(new T.BufferAttribute(prior.index.array,1));
    geo.boundingBox=prior.boundingBox.clone();
    geo.boundingSphere=prior.boundingSphere.clone();
    geo.userData.ranges=prior.userData.ranges;
    geo.setDrawRange(...geo.userData.ranges.at(-1));
  }
  if(typeof WeakRef==='function')previous[key]=new WeakRef(geo);
  return geo;
}

export function chromeDragons(eco,material){
  const statues=new T.InstancedMesh(localCasting(eco),material,plinths.length);
  const mark=new T.Object3D();
  for(const [i,{x,y,z,angle,scale}] of plinths.entries()){
    mark.position.set(x,y,z);
    mark.rotation.y=angle;
    mark.scale.setScalar(scale);
    mark.updateMatrix();
    statues.setMatrixAt(i,mark.matrix);
  }
  statues.name='Siège · trois dragons de chrome';
  statues.computeBoundingSphere();
  return statues;
}
