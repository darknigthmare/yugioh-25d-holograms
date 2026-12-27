import * as T from 'three';

const tau=Math.PI*2, sides=[-1,1];
const ink=0x172b42,slate=0x365073,brass=0xb77941,sand=0xdfbd8b,wood=0x6a3730;
const bronze=0x88502e,coral=0xad352e,teal=0x16877c,deep=0x125657;
const sun=0xffcb70,cream=0xffe6a8,pearl=0x98ffe8;

// Align the local Y axis with the segment using the city's YXZ convention.
export function beam(add,a,b,width,color,light=false){
  const [x,y,z]=a,[u,v,w]=b,dx=u-x,dy=v-y,dz=w-z;
  add('box',(x+u)/2,(y+v)/2,(z+w)/2,width,Math.hypot(dx,dy,dz),width,color,
    Math.atan2(dx,dz),light,Math.atan2(Math.hypot(dx,dz),dy));
}

function deck(scene,x,eco){
  // The nail heads, seams and grain share a tile across the entire wharf.
  const n=eco?128:256,pixels=new Uint8Array(n*n*4);
  let seed=932;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<n;j++){
    const plank=Math.floor(8*j/n),v=(8*j/n)%1;
    const brush=rand()*.064;
    for(let i=0;i<n;i++){
      const u=(i/n+.37*plank)%1;
      const seam=Math.min(1,Math.min(v,1-v,u*8,(1-u)*8)*18);
      const knot=Math.hypot(u-.68,(v-.5)*.09);
      const grain=Math.sin(v*66+12*Math.sin(u*2.7)+Math.exp(-knot*21)*17);
      const pin=Math.hypot(8*(Math.min(u,1-u)-.022),Math.min(v,1-v)-.18);
      let value=(.83+brush+grain*.035+rand()*.07+Math.sin(plank*7.9)*.056)*(.4+.6*seam);
      if(pin<.047)value=.29;
      pixels.set([178*value,114*value,80*value,255],(j*n+i)*4);
    }
  }
  const map=new T.DataTexture(pixels,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(6,7);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=eco?1:4;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({map,roughness:.72});
  const boards=new T.Mesh(new T.PlaneGeometry(36,36),mat);
  boards.rotation.x=-Math.PI/2;
  boards.position.set(x,-.004,0);
  boards.receiveShadow=true;
  scene.add(boards);
}

function lantern(add,x,y,z,tint){
  add('leaf',x,y,z,.29,.45,.29,tint,0,true);
  for(const s of sides){
    add('column',x,y+.39*s,z,.17,.098,.17,wood);
    add('column',x,y+.31*s,z,.22,.025,.22,bronze);
  }
  add('trunk',x,y-.55,z,.049,.27,.049,coral);
}

function festoon(add,a,b,count,dip){
  let last=a;
  for(let i=1;i<=count;i++){
    const t=i/count;
    const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*t-(k===1?4*dip*t*(1-t):0));
    const point=[x,y,z];
    beam(add,last,point,.049,wood);
    if(i<count)lantern(add,x,y-.43,z,i%3===0?cream:i%3===1?0xff8448:0xff5461);
    last=point;
  }
}

function crane(add,x,z,s){
  const steel=0x2d3d53,ochre=0xd98a33;
  add('box',x,0,z,3.98,3.28,3.65,steel);
  for(const d of sides){
    for(const n of sides){
      beam(add,[x+d*1.72,.1,z+n*1.39],[x+d*.66,9.3,z+n*.58],.32,ochre);
    }
    for(let i=0;i<4;i++){
      const y=1+i*2,r=1.54-i*.23,b=i%2?1:-1;
      beam(add,[x+r*b,y,z+r*d*.88],[x-(r-.23)*b,y+2,z+(r-.23)*d*.88],.13,steel);
      add('box',x,y,z+d*r*.88,r*2,.13,.14,ochre);
    }
  }
  add('coin',x,9.16,z,1.76,.64,1.76,steel);
  add('box',x,10.14,z,2.4,1.75,2.2,ochre);
  add('box',x,10.29,z,2.48,.93,2.26,ink);
  for(let i=-1;i<=1;i++)add('box',x+i*.75,10.32,z-1.16,.65,.76,.05,i?0x64899a:cream,0,!i);
  add('box',x,11.02,z,2.87,.17,2.55,steel);
  add('box',x-s*2.37,10.11,z,2.26,1.48,1.94,steel);
  for(const d of sides){
    const zz=z+d*.59;
    for(let i=-3;i<9;i++){
      for(const row of [0,.83]){
        const y=11.4+i*.29+row;
        beam(add,[x+s*i,y,zz],[x+s*(i+1),y+.29,zz],.16,ochre);
      }
      const y=11.4+i*.29;
      beam(add,[x+s*i,y+(i%2?.83:0),zz],[x+s*(i+1),y+.29+(i%2?0:.83),zz],.104,steel);
    }
    beam(add,[x-s*2.7,11,zz],[x,15.46,zz],.094,ink);
    beam(add,[x,15.46,zz],[x+s*8.9,14.74,zz],.069,ink);
    beam(add,[x,11.87,zz],[x,15.46,zz],.14,ochre);
    const dx=x+s*7.4;
    beam(add,[dx,13.69,zz],[dx,6.43,zz],.058,ink);
    beam(add,[dx,6.52,zz],[dx+d*1.4,5.25,z],.085,ink);
  }
  const dx=x+s*7.4;
  add('box',dx,4.59,z,3.01,1.41,1.51,s>0?coral:teal);
  for(let i=-4;i<=4;i++)add('box',dx+.33*i,4.59,z-.78,.071,1.35,.052,wood);
  add('orb',x,15.53,z,.13,.18,.13,0xff6457,0,true);
}

function sailingBoat(add,x,z,s,scale){
  // A stepped hull, slatted mainsail, mast and stays.
  const put=(shape,u,v,w,l,h,d,tint,lit=false)=>add(shape,x+u*scale,-1.05+v*scale,z+w*scale,
    scale*l,scale*h,scale*d,tint,0,lit);
  for(let i=0;i<4;i++)
    put('leaf',0,.08+.27*i,0,1.9+i*.17,.57,4.4+i*.51,[ink,coral,wood,sand][i]);
  put('box',0,1.49,2.48,2.38,1.05,2.31,wood);
  put('box',0,1.76,2.48,2.45,.31,2.35,cream,true);
  put('box',0,2.03,2.48,2.8,.29,2.57,ink);
  put('column',0,6,-.6,.111,10.9,.111,wood);
  put('column',0,4.3,1.72,.088,7.79,.088,wood);
  for(let i=0;i<9;i++){
    const h=2.21+i*.96,d=7.32-i*.39,u=.22+.41*Math.sin(i*.44);
    put('box',s*u,h,-1.46,.13,.93,d,i%2?0xbf4042:0xdf5c49);
    put('column',s*u,h+.46,-1.46,.056,.084,.056,wood);
    put('box',s*u,h+.46,-1.46,.17,.058,d+.25,brass);
  }
  for(const dir of sides){
    beam(add,[x,-1.05+11*scale,z-.6*scale],[x+s*scale,-1.05+1.06*scale,z+dir*5*scale],.05,wood);
  }
  put('box',0,11.11,-1.57,.097,.48,1.79,cream);
}

export function harbour({scene,add,x,champion,eco,label}){
  add('box',x,-.89,0,36,1.68,36,0x522f37);
  deck(scene,x,eco);
  for(const s of sides){
    for(const z of [-17,3.8]) add('box',x+s*3,.01,z+7.03,.22,.025,14.01,wood);
    for(let i=0;i<16;i++){
      const z=2*i-13;
      add('box',x+s*2.85,.017,z,.056,.03,1.44,sun,0,true);
      if(z<0)add('box',x+z-2,.017,2+1.8*s,1.44,.03,.056,sun,0,true);
    }
    if(s<0)for(const z of [8.14,13.86])add('box',x+10.39,.013,z,15.16,.026,.076,sun,0,true);
    for(const k of [8.8,11,13.2,15.4,17.6]){
      const px=x+s*k;
      add('box',px,.37,18.64,2.16,2.13,1.42,wood);
      add('box',px,1.41,18.64,2.17,.145,1.52,brass);
      for(const q of sides)add('box',px+q*.81,.82,17.92,.17,.91,.073,bronze);
      if(!eco)for(let i=0;i<3;i++)add('box',px,.58+i*.31,17.91,2.05,.049,.06,bronze);
    }
    crane(add,x+s*12,23+s*1.7,s);
    sailingBoat(add,x+s*24.74,28,s,.98);
    add('column',x+s*16.62,4.36,18.39,.129,9.35,.129,ink);
    festoon(add,[x+s*5.73,7.18,18.12],[x+s*16.62,8.7,18.39],7,1.26);
  }
  sailingBoat(add,x-27,2,-1,1.04);
  sailingBoat(add,x-33,11,1,.72);
  for(const z of [-15.6,-11.8,-7.8,-3.9,0,3.9,7.33,14.73,17.5]){
    if(champion&&z===0)continue;
    add('column',x+18.28,.96,z,.22,5.25,.22,wood);
    add('column',x+18.28,3.43,z,.246,.13,.246,brass);
    lantern(add,x+18.28,3.86,z,z>0?cream:0xff7252);
  }
  // An overhead lantern walk is clear of the track, bridge and sight lines.
  for(const z of [2,15.3]){
    for(const s of sides)add('column',x+s*18.31,3.8,z===2?z+s*3.1:z,.097,9.22,.097,wood);
    const gap=z===2?3.1:0;
    festoon(add,[x-18.31,8.33,z-gap],[x+18.31,8.33,z+gap],eco?16:22,z===2?1.62:.71);
  }
  add('box',x-18.71,2.32,2,.56,4.89,5.68,ink);
  for(const h of [.46,3.22,4.81])add('box',x-18.71,h,2,.68,.155,6.22,brass);
  label(x-18.41,4.03,2,5.06,.96,'JETÉE DES LANTERNES',cream,Math.PI/2);
  for(let i=0;i<10;i++){
    add('star',x-18.36,1.22+(i%2)*1.12,-.14+Math.floor(i/2)*1.07,.33,.33,.32,sun,Math.PI/2,true);
  }
}

function tree(add,x,z,h,bloom,eco){
  const bark=bloom?0x633854:0x423742;
  const colors=bloom?[0xae537e,0xe27598,0xffabac,0xe88dba]:[0x175e58,0x327955,0x52a974,0x268677];
  add('trunk',x,h*.26-.11,z,.067*h,.56*h,.067*h,bark);
  for(let i=0;i<5;i++){
    const a=tau*i/5+x;
    const c=Math.cos(a),s=Math.sin(a),r=(.19+.03*Math.sin(x*z))*h;
    const px=x+r*c,pz=z+r*s,py=h*(.51+.067*(i%3));
    beam(add,[x,.28*h,z],[px,py,pz],.041*h,bark);
    add('leaf',px,py,pz,.235*h,.18*h,.236*h,colors[i%4],a);
    if(!eco)for(let k=0;k<4;k++){
      const b=a+Math.sin(k*21)*1.3;
      add('rock',px+h*.163*Math.cos(b),py+h*.088*Math.cos(4*k+i),pz+h*.163*Math.sin(b),
        .119*h,.107*h,.116*h,colors[(i+k)%4],b);
    }
  }
  add('leaf',x,.81*h,z,.298*h,.218*h,.276*h,colors[2]);
  if(!eco)for(let i=0;i<5;i++)
    add('rock',x+h*.222*Math.cos(i*1.25),.87*h,z+h*.23*Math.sin(i*1.25),.17*h,.13*h,.14*h,colors[(i+2)%4],i);
}

function blossoms(add,x,z,h,tint,eco){
  add('trunk',x,h*.5,z,.042,h,.042,deep);
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    add('leaf',x+.139*Math.sin(a),h,z+.139*Math.cos(a),.099,.071,.15,tint,a,false,-.31);
    if(!eco&&i%2===0)add('leaf',x+.17*Math.sin(a),h*.49,z+.17*Math.cos(a),.13,.061,.266,teal,a,false,-.59);
  }
  add('rock',x,h+.046,z,.102,.107,.099,sun,1,true);
}

function fireflies(scene,x,eco){
  const count=eco?52:109, data=new Float32Array(count*3);
  const g=new T.BufferGeometry();
  const positions=new T.BufferAttribute(data,3);
  positions.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',positions);
  g.boundingSphere=new T.Sphere(new T.Vector3(),9);
  const swarm=new T.Points(g,new T.PointsMaterial({color:0xfdff88,size:.105,transparent:true,
    opacity:.86,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}));
  swarm.position.set(x,1.56,2);
  scene.add(swarm);
  return t=>{
    for(let i=0;i<count;i++){
      const group=i%6, a=tau*group/6+.73*Math.sin(i*13.72+t*.76),r=.95+5.23*(i/count);
      const h=.55+1.44*Math.cos(t*1.12+r*1.8+group);
      positions.setXYZ(i,r*Math.sin(a),h+.35*Math.sin(2.45*t+i),.81*r*Math.cos(a));
    }
    positions.needsUpdate=true;
  };
}

export function gardens({scene,add,x,eco,label}){
  // Keep the entire bridge mouth and the approach to both duels clear.
  add('box',x,-1.23,1.5,53,1.91,46,0x284747);
  for(let i=-17;i<=17;i+=2)for(let j=-17;j<=17;j+=2){
    const path=Math.abs(i)<3||(i>0&&Math.abs(j-2)<2)||(i<0&&Math.abs(j-11)<=2);
    const color=path?0x8eabb0:(i+j)%4===0?0x388169:0x38766e;
    add('tile',x+i,-.21,j,1.986,.41,1.986,color);
  }
  for(const s of sides){
    for(let i=0;i<16;i++){
      const z=2*i-13;
      const theta=.25*Math.sin(i*1.6);
      if(z<9||z>13||s>0){
        add('box',x+s*2.03,.01,z,.06,.02,1.64,pearl,0,true);
        add('box',x+s*2.31,.01,z,.26,.02,.38,brass,Math.PI*.25+theta);
      }
      if(z>2&&z<12)add('box',x+z,.01,2+s*2,1.64,.02,.06,pearl,0,true);
      if(z>2)add('box',x-z,.01,11+s*2.86,1.65,.02,.08,pearl,0,true);
    }
    // Azaleas and lilies border the conservatory steps.
    add('box',x+12.65*s,.01,19.41,10.22,.91,2.34,deep);
    add('box',x+12.65*s,.48,18.43,10.32,.19,.53,sand);
    for(let i=0;i<11;i++){
      const px=x+s*(8.23+i*.9);
      add('leaf',px,.74,19,.78,.62,.72,i%2?0x47835b:0x46aa76);
      blossoms(add,px,18.66,1.22+.27*Math.sin(i*8),[0xe97a92,0xff96c2,0xfbe9d8][i%3],eco);
      if(!eco)blossoms(add,px+.33,18.89,1.3+.29*Math.sin(i*13.1),0xffcf7f,false);
    }
    for(const i of [9.47,14.58]){
      const px=x+i*s;
      tree(add,px,21.36,8.36+1.1*Math.sin(px),i>10,eco);
    }
  }
  for(let i=0;i<17;i++){
    const a=tau*i/17,dx=Math.cos(a),dz=Math.sin(a);
    const px=x+dx*(23+i%4),pz=dz*(20+i%3);
    if(pz>14||Math.abs(pz+16)<6||(dx<0&&pz>5)||(dx>0&&Math.abs(pz)>1.3))continue;
    tree(add,px,pz,6.8+1.35*Math.cos(i*2.79),i%3!==0,eco);
  }
  for(let i=0;i<5;i++){
    const px=x-18.56,z=-12.3+i*2.09;
    add('box',px,.446,z,1.34,1.36,2.02,deep);
    add('box',px,1.12,z,1.41,.148,2.08,sand);
    if(i>0)tree(add,px-.51,z,7.6+i%2,i%2===0,eco);
    for(const side of sides)blossoms(add,px+.33,z+side*.51,1.65,0xee90b9,eco);
    // Suspended pearl garlands and roof beams mark the edge above the promenade.
    beam(add,[px,4.37,z],[px+3.46,6.84,z],.19,deep);
    add('box',px+2.17,6.83,z,5.6,.21,.21,sand);
    for(let k=0;k<4;k++){
      const ax=px+.89+k*1.27;
      for(let f=0;f<3;f++)add('rock',ax,6.53-f*.27,z,.31-.051*f,.261,.29,[0xaf5fc1,0xec99cc,0xffbc8c][f]);
    }
  }
  for(const s of sides){
    for(let i=0;i<4;i++){
      const px=x+s*(6+i*3.3);
      add('box',px,.28,-18.68,3.27,1.04,1.39,deep);
      add('box',px,.83,-18.68,3.27,.13,1.41,sand);
      for(const q of sides){
        add('leaf',px+q*.72,1.1,-18.62,.93,.68,.72,(i+q)%2?0x3e885c:0x468972);
        blossoms(add,px+q*.68,-18.4,1.69,0xf6a3b8,eco);
      }
    }
  }
  // Twin pools of foliage; the bridge passes south of the west pool.
  for(const s of sides){
    const px=x+s*18.75;
    for(let i=0;i<9;i++){
      const z=2.28+(i-4)*.69;
      add('rock',px,.29,z,.77,.73,.69,teal,i);
      blossoms(add,px,z,1.13+.47*Math.cos(i*5.45),i%2?0xff94ad:0xe7d8ff,eco);
    }
    for(const z of [-1.47,6.13]){
      add('column',px,1.9,z,.227,4.53,.227,deep);
      for(const h of [.22,3.98])add('coin',px,h,z,.398,.25,.398,brass);
      add('cone',px,4.67,z,.43,1.38,.43,pearl,0,true);
    }
    add('box',px,3.8,2.33,.34,.93,7.88,deep);
    label(px-.19*s,3.8,2.33,7.17,.82,s>0?'BELVÉDÈRE DES LUCIOLES':'JARDINS DE VERRE',pearl,-s*Math.PI/2);
  }
  return fireflies(scene,x+12,eco);
}

export function stands(add,label,x,eco){
  const s=Math.sign(x),accent=s<0?sun:pearl,paint=s<0?coral:teal;
  for(const [index,z] of [-7,11].entries()){
    const px=x+s*18.35;
    for(let tier=0;tier<4;tier++){
      const dx=px+s*(.8+tier*1.14),y=.56+tier*.56;
      add('box',dx,y*.5-.71,z,1.2,y+1.43,9.79,ink);
      add('box',dx-s*.56,y-.04,z,.13,.19,9.81,tier%2?brass:slate);
      for(let j=0;j<10;j++){
        const zz=z+(j-4.5)*.907;
        if(j===4||j===5)continue;
        add('box',dx,y+.086,zz,.71,.18,.76,(tier+j)%3?paint:sand);
        if(!eco)add('box',dx+s*.31,y+.3,zz,.14,.53,.76,(tier+j)%3?paint:sand);
        if((tier*3+j+index)%5===0||(eco&&j%3===0))continue;
        // Spectators use the same district instance buffers as the seating.
        const n=j+13*tier+index,shirt=[slate,0x596687,paint,0xaa6057,0x2c8a93,sand,0x9071b2][n%7];
        const py=y+.49+Math.sin(n)*.055;
        const skin=[0xb67758,0xffcb9e,0x834c3a,0xe79d76][n%4];
        add('trunk',dx,py,zz,.242,.53,.23,shirt,Math.PI/2,false,-s*.13);
        add('rock',dx-s*.048,py+.429,zz,.171,.221,.173,skin);
        add('rock',dx-s*.036,py+.525,zz,.202,.167,.196,[wood,ink,brass][n%3]);
        add('box',dx-s*.224,y+.241,zz,.4,.177,.34,slate);
        if(!eco)for(const hand of sides){
          const wave=(n%4===0&&hand>0);
          const joint=[dx-s*.313,py+(wave?.57:-.14),zz+hand*(wave?.33:.182)];
          beam(add,[dx,py+.121,zz+hand*.19],joint,.128,shirt);
          add('rock',...joint,.073,.08,.063,skin);
          add('box',dx-s*.387,y+.076,zz+hand*.11,.128,.3,.139,slate);
        }
      }
    }
    for(const dir of sides){
      const zz=z+4.75*dir;
      add('box',px+s*4.29,3.78,zz,.36,9.33,.32,slate);
      beam(add,[px+s*4.29,4.17,zz],[px+s*.35,7.49,zz],.21,brass);
      add('box',px+s*4.29,9.06,zz,.128,3.35,.116,ink);
      add('box',px+s*4.29,10.19,zz-dir*.81,.096,1.03,1.66,paint);
      add('star',px+s*4.19,10.23,zz-dir*.81,.39,.39,.34,accent,Math.PI/2,true);
      for(const k of [0,1,2])add('box',px+.17*s,7.11,zz-dir*(.36+k*.44),.21,.26,.36,cream,0,true);
    }
    // Trapezoidal awning striped with the champion's colours.
    for(let i=-5;i<=5;i++){
      const w=5.1-.044*i*i;
      add('box',px+s*(5.2-w*.5),7.83,z+i*.92,.93,.21,w,i%2?paint:sand,Math.PI/2,false,-s*.121);
    }
    add('box',px+4*s,5.23,z,.332,4.23,9.74,slate);
    add('box',px+3.75*s,5.34,z,.169,2.98,7.46,brass);
    label(px+3.65*s,5.34,z,7.16,2.7,'ARÈNE 0'+(index+1),accent,-s*Math.PI/2);
    for(const h of [3.42,7.04])add('box',px+3.75*s,h,z,.142,.073,9.62,accent,0,true);
  }
}
