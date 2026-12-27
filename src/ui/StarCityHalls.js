import * as T from 'three';
import { beam } from './StarCityPromenades.js';

const tau=Math.PI*2,sides=[-1,1];
const copper=0xd88c51,brass=0xb77941,iron=0x20364c,ink=0x112237,oak=0x633336;
const gold=0xffc460,ivory=0xffdf9a,mint=0x74ffe0,glass=0x277c7a;
const facets=[0xff8c78,gold,0xaff770,mint,0x70b6ff,0xd18dff];

function gear(scene,x,y,z,r,teeth,tint){
  const gear=new T.Group();
  scene.add(gear);
  gear.position.set(x,y,z);
  gear.scale.setScalar(r);
  const rim=new T.MeshStandardMaterial({color:tint,metalness:.48,roughness:.36});
  const outer=new T.Mesh(new T.TorusGeometry(.92,.081,8,teeth*2),rim);
  const bars=new T.InstancedMesh(new T.BoxGeometry(),rim,teeth+4);
  const m=new T.Matrix4(),scale=new T.Vector3();
  for(let i=0;i<teeth;i++){
    const a=i*tau/teeth;
    m.makeRotationZ(a).scale(scale.set(2.87/teeth,.169,.145));
    m.setPosition(-1.021*Math.sin(a),1.021*Math.cos(a),0);
    bars.setMatrixAt(i,m);
  }
  for(let i=0;i<4;i++){
    m.makeRotationZ(i*tau/8).scale(scale.set(.083,1.81,.071));
    bars.setMatrixAt(teeth+i,m);
  }
  gear.add(outer,bars);
  return gear;
}

// The visitor can move from the street into the full depth of both halls.
function entrance(add,label,x,sign,tint,frame){
  const slab=(...args)=>add('box',...args);
  for(const z of [18.5,29.3]){
    slab(x,6.12,z,14.67,1.4,.85,iron);
    for(const dy of [-1,1])slab(x,6.12+dy*.68,z,14.71,.12,1.08,brass);
  }
  label(x,6.12,18.05,8.08,1.21,sign.toUpperCase(),tint,Math.PI);
  for(const s of sides){
    slab(x+s*3.59,2.77,18.5,.51,5.55,.91,frame);
    slab(x+s*3.5,2.77,18.03,.095,5.46,.08,tint,0,true);
    for(const h of [.46,5.1])slab(x+s*3.59,h,18.5,.74,.46,.98,brass);
    slab(x+s*3.15,.016,23,.06,.02,10,tint,0,true);
    add('star',x+5.25*s,6.17,17.92,.43,.43,.45,tint,0,true);
    for(const q of sides){
      add('column',x+s*6.79,3.1,24+q*5.45,.31,6.21,.31,iron);
      add('column',x+s*6.79,.51,24+q*5.45,.384,.91,.384,brass);
    }
    for(let i=0;i<5;i++){
      const radius=1.47;
      const a=i*Math.PI/10,b=a+Math.PI/10;
      const p=a=>[x+s*(1.85+radius*Math.cos(a)),3.94+radius*Math.sin(a),18.11];
      beam(add,p(a),p(b),.14,brass);
    }
  }
  for(let i=-3;i<=3;i++)for(let j=0;j<6;j++){
    const base=frame===oak?0x704443:0x427981;
    add('tile',x+i*2,-.214,19+j*2,1.983,.42,1.983,(i+j)%2===0?base:frame===oak?0x704d43:0x366572);
  }
  for(const s of sides){
    for(let i=0;i<6;i++)add('box',x+s*3,.019,19+i*2,.24,.029,.24,brass,.785);
  }
  slab(x,-.86,24,14,.91,12,iron);
}

function workshop({scene,add,x}){
  const slab=(...args)=>add('box',...args);
  const gears=[[x,3.39,2.09,24],[x+3.99,2.52,1.81,21],[x-3.74,2.14,1.65,19]];
  const rotors=gears.map(([px,h,r,n],i)=>{
    add('coin',px,h,28.83,.33*r,.18,.33*r,iron,0,false,Math.PI/2);
    add('coin',px,h,28.72,.27*r,.08,.27*r,brass,0,false,Math.PI/2);
    add('star',px,h,28.65,.186*r,.186*r,.259*r,gold,0,true);
    return gear(scene,px,h,28.81,r,n,i?brass:copper);
  });
  slab(x,3.11,29.4,14,6.22,.72,ink);
  for(const s of sides){
    const dx=x+s*5.25;
    slab(dx,2.77,18.5,3.17,5.54,.71,oak);
    slab(x+s*6.92,3.18,24,.44,6.4,11.86,oak);
    for(const y of [1.73,3.93]){
      slab(dx,y,18.08,2.39,1.74,.3,iron);
      for(const q of sides)for(const h of sides)
        slab(dx+q*.5,y+h*.37,17.91,.891,.61,.082,h<0?gold:copper,0,true);
      for(const h of sides)slab(dx,y+h*.93,18.03,2.57,.14,.62,brass);
    }
    for(const z of [20,22.64,25.28,27.92]){
      slab(x+s*6.64,3.15,z,.17,4.65,2.31,iron);
      for(const q of sides){
        // Steam pipes and brass pressure dials.
        add('column',x+s*6.55,3.12,z+q*.73,.087,4.53,.087,copper);
        for(const y of [1.36,3.67])add('column',x+s*6.55,y,z+q*.73,.135,.16,.135,iron);
      }
      add('coin',x+s*6.5,3.37,z,.56,.088,.56,brass,Math.PI/2,false,Math.PI/2);
      add('coin',x+s*6.434,3.37,z,.42,.051,.42,ivory,Math.PI/2,true,Math.PI/2);
      beam(add,[x+s*6.39,3.37,z],[x+s*6.39,3.6,z+.21],.046,ink);
      slab(x+s*6.51,3.2,z-1.28,.19,6.4,.18,copper);
    }
    const slope=.393;
    slab(x+s*3.61,8.11,24,12.85,.29,8.32,oak,Math.PI/2,false,s*slope);
    for(let i=0;i<7;i++)
      slab(x+s*3.61,8.11,18+i*2,.19,.53,8.33,brass,Math.PI/2,false,s*slope);
    slab(x+s*3.61,8.06,17.81,.22,.11,8.33,gold,Math.PI/2,true,s*slope);
    for(let i=0;i<8;i++){
      const h=(8-i)*.343;
      slab(x+s*(i+.5)*.873,6.71+h*.5,18.5,.86,h,.12,iron);
    }
    const height=11.2+s*1.41;
    add('trunk',dx,(height+6.85)*.5,26.8,1.11,height-6.85,1.11,oak);
    for(let i=0;i<3;i++){
      const y=height-i*.94;
      add('column',dx,y,26.8,.872,.33,.872,i%2?iron:brass);
    }
    add('column',dx,height+.173,26.8,.72,.034,.72,ink);
    for(const y of [.23,1.07,5.39]){
      slab(x+s*4.9,y,28.91,3.61,.3,.2,copper);
      slab(x+s*4.9,y,28.8,3.67,.04,.063,gold,0,true);
    }
  }
  add('coin',x,8.03,18.11,1.13,.37,1.13,brass,0,false,Math.PI/2);
  add('coin',x,8.03,17.89,.94,.18,.94,iron,0,false,Math.PI/2);
  add('star',x,8.03,17.77,.68,.68,.57,gold,0,true);
  return t=>rotors.forEach((g,i)=>{g.rotation.z=(i?-.34:.34)*t*24/gears[i][3]+(i?.11:0);});
}

function greenhouse({scene,add,x}){
  // One thin shell for all the glass instead of drawing each pane separately.
  const positions=[],indices=[],colors=[];
  function pane(a,b,c,d,shade){
    const n=positions.length/3,color=new T.Color(shade);
    positions.push(...a,...b,...c,...d);
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
    for(let i=0;i<4;i++)colors.push(color.r,color.g,color.b);
  }
  const point=(i,z)=>[x+7.13*Math.cos(i*Math.PI/16),6.62+4.16*Math.sin(i*Math.PI/16),z];
  for(let i=0;i<16;i++){
    for(let j=0;j<7;j++){
      const z=17.88+j*1.66;
      const a=point(i,z),b=point(i+1,z),c=point(i,z+1.66),d=point(i+1,z+1.66);
      pane(a,b,c,d,i%2?0x8beeec:0x77bbcd);
      beam(add,a,b,.124,glass);
      if(!j)beam(add,a,b,.153,mint,true);
      if(!j&&i%2===0)beam(add,a,point(i,29.5),.133,brass);
    }
    const a=point(i,18.5),b=point(i+1,18.5);
    pane(a,b,[a[0],6.62,a[2]],[b[0],6.62,b[2]],facets[i%6]);
    beam(add,a,[x,6.85,18.5],.083,brass);
    beam(add,point(i,29.5),point(i+1,29.5),.12,glass);
  }
  for(const s of sides){
    const dx=x+s*6.86;
    const left=x+s*3.81,right=dx;
    pane([left,0,18.5],[right,0,18.5],[left,5.42,18.5],[right,5.42,18.5],0x64afa7);
    pane([dx,0,18.5],[dx,0,29.5],[dx,6.62,18.5],[dx,6.62,29.5],0x75bbc9);
    for(const h of [.57,5.34,6.42]){
      add('box',dx,h,24,.26,.26,11.36,glass);
      if(h<6)add('box',x+s*5.25,h,18.5,3.18,.27,.39,glass);
    }
    for(const z of [19,21.6,24,26.44,29]){
      add('column',dx,3.24,z,.163,6.61,.163,glass);
      for(const h of [.51,3.8,6.37])add('column',dx,h,z,.29,.26,.29,brass);
      for(let i=0;i<7;i++){
        const a=tau*i/7,bx=dx+s*(1.09+.58*Math.sin(a)),bz=z+.54*Math.cos(a);
        add('leaf',bx,1.36+.84*Math.cos(a),bz,.43,1.01,.31,i%2?0x46a276:0x15776a,a,false,.56);
        add('rock',bx,2.34+.84*Math.cos(a),bz,.21,.23,.21,facets[i%6]);
      }
    }
    for(let i=0;i<3;i++){
      const px=x+s*(4.4+i*.882);
      add('column',px,2.88,18.37,.076,4.96,.076,brass);
      const tint=facets[i+(s<0?3:0)];
      add('rock',px,3.12,18.22,.47,1.56-.18*i,.39,tint,0,true);
      add('rock',px,1.14,18.24,.31,.42,.27,tint);
    }
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({transparent:true,opacity:.37,roughness:.1,metalness:.18,
    vertexColors:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
  const roof=new T.Mesh(shell,mat);
  scene.add(roof);
  add('box',x,3.41,29.47,13.81,6.83,.56,ink);
  for(const s of sides){
    for(let j=0;j<5;j++){
      const dx=x+s*(3.28+j*.69),h=1.9+3.1*Math.sin(.63*(j+1));
      add('column',dx,h*.5+.66,29,.26,h,.26,glass);
      add('cone',dx,h+.89,29,.25,.58,.25,facets[j],0,true);
    }
  }
  const disc=new T.Group();
  disc.position.set(x,3.19,28.9);
  scene.add(disc);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.19,metalness:.18}),30);
  const dummy=new T.Object3D();
  for(let i=0;i<30;i++){
    const a=i*tau/30,axis=i%5===0;
    dummy.scale.set(.21,axis?1.54:1.04,.28);
    dummy.rotation.z=a;
    dummy.position.set(-1.55*Math.sin(a),1.55*Math.cos(a),0);
    dummy.updateMatrix();
    shards.setMatrixAt(i,dummy.matrix);
    shards.setColorAt(i,new T.Color(facets[Math.floor(i/5)]));
  }
  disc.add(shards);
  add('star',x,3.19,28.46,.68,.68,.53,ivory,0,true);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    beam(add,[x,1.8,24],[x+2.55*Math.cos(a),3.19+2.55*Math.sin(a),28.83],.04,facets[i],true);
  }
  return t=>{disc.rotation.z=t*.22;};
}

export function buildHall({scene,add,d,label}){
  const {x,index}=d;
  const green=index===2;
  entrance(add,label,x,d.sites[1].title,green?mint:gold,green?glass:oak);
  return green?greenhouse({scene,add,x}):workshop({scene,add,x});
}
