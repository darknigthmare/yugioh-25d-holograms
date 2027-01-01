import {
  BoxGeometry, BufferGeometry, Color, DynamicDrawUsage, Euler, Float32BufferAttribute,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3
} from 'three';

const bronze=0xde9d56, gold=0xffd48d, midnight=0x08172b,
  cobalt=0x214062, iron=0x687d98, pearl=0xfff0cf, lamp=0x8bfaf4;
const signs=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
const sides=[-1,1];

// Bake the trim and the seven-segment lamps once. The existing shells
// already mask them in the quarter-resolution depth pass for combat.
function panel(){
  const data=[],normals=[],tints=[],indices=[];
  const point=new Vector3(),q=new Quaternion(),m=new Matrix4(),spin=new Euler(),tint=new Color();
  const shape=new BoxGeometry(1,1,1),{position,normal}=shape.attributes;
  function box(x,y,z,w,h,d,color,roll=0,tilt=0,az=0){
    const from=data.length/3;
    q.setFromEuler(spin.set(tilt,az,roll,'YXZ'));
    m.makeRotationFromQuaternion(q);
    m.scale(point.set(w,h,d)).setPosition(x,y,z);
    tint.setHex(color);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(m);
      data.push(point.x,point.y,point.z);
      point.fromBufferAttribute(normal,i).applyQuaternion(q);
      normals.push(point.x,point.y,point.z);
      tints.push(tint.r,tint.g,tint.b);
    }
    for(const i of shape.index.array)indices.push(from+i);
    return from;
  }
  function finish(group,name,lit=false){
    shape.dispose();
    const g=new BufferGeometry();
    g.userData.trim=true;
    g.setIndex(indices);
    g.setAttribute('position',new Float32BufferAttribute(data,3));
    g.setAttribute('normal',new Float32BufferAttribute(normals,3));
    const colors=new Float32BufferAttribute(tints,3);
    if(lit)colors.setUsage(DynamicDrawUsage);
    g.setAttribute('color',colors);
    const mat=lit?new MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false}):
      new MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.36});
    const mesh=new Mesh(g,mat);
    mesh.name=name;
    group.add(mesh);
    return colors;
  }
  return {box,finish};
}

function rivalFrame(group,eco){
  const {box,finish}=panel();
  box(0,2.39,.077,3.8,1.56,.55,midnight);
  box(0,3.22,.11,4.14,.19,.68,bronze);
  box(0,3.38,.08,4.42,.13,.69,iron);
  for(const s of sides){
    box(0,4.45+s*.869,.397,5.27,.109,.42,gold,0,-.08);
    box(s*2.554,4.45,.446,.113,1.78,.44,bronze);
    box(s*2.745,4.35,.61,.276,1.48,.65,midnight);
    box(s*2.95,4.35,.69,.147,1.07,.72,bronze);
    box(s*2.17,2.41,.7,.35,2.34,.66,cobalt,s*.39);
    box(s*2.31,2.41,.32,.11,1.89,.18,bronze,s*.39);
    box(s*3.59,1.52,-.08,1.92,.47,2.13,midnight);
    box(s*4.62,1.57,.24,.14,.63,2.35,iron);
    box(s*4.78,1.48,.18,.09,.43,1.99,bronze);
    for(const dir of sides)box(s*3.58,1.78,dir*.94-.09,1.86,.11,.11,bronze);
    for(let i=0;i<(eco?4:8);i++){
      const u=eco?i*2:i;
      box(s*(2.91+u*.19),1.81,-.18,.093,.092,1.37,u%2?cobalt:iron,0,0,s*.14);
    }
    for(let i=0;i<3;i++){
      box(s*(1.09+.13*i),2.18+.26*i,-.232,.784,.105,.093,i===2?gold:iron,s*.26);
    }
  }
  box(0,2.521,-.277,1.02,1.02,.16,bronze,Math.PI*.25);
  box(0,2.521,-.37,.853,.853,.07,midnight,Math.PI*.25);
  finish(group,'remote-stand');
}

export function lifeDisplay(group,eco){
  rivalFrame(group,eco);
  const {box,finish}=panel();
  // Local -X is screen right on the opposite side of the table.
  box(0,4.45,.137,4.57,1.24,.131,midnight,0,-.08);
  const cells=[];
  for(let i=0;i<8;i++){
    const x=(3.5-i)*.54;
    cells.push([[0,.355],[.181,.175],[.181,-.175],[0,-.355],[-.181,-.175],[-.181,.175],[0,0]]
      .map(([dx,dy])=>box(x-dx,4.48+dy,.047-dy*.08,dx?.083:.311,dx?.271:.073,.046,midnight,0,-.08)));
  }
  const bolts=[],turn=[];
  for(const s of sides){
    for(let k=0;k<4;k++)bolts.push(box(s*2.735,4.07+k*.205,.226,.139,.109,.047,k===3?gold:cobalt));
    // Keep even the dark chevrons outside the digit faces. They still
    // write depth, so overlapping cells would mask long LP totals.
    for(const dir of sides)turn.push(box(s*2.293,4.48+dir*.16,.024,.41,.091,.043,midnight,s*dir*1.02,-.08));
  }
  box(0,2.52,-.416,.45,.45,.086,lamp,Math.PI*.25);
  box(0,4.45,.794,4.43,.34,.06,cobalt);
  const colors=finish(group,'public-life-lamps',true);
  const tint=new Color();
  function paint(id,c){
    tint.setHex(c);
    for(let i=id;i<id+24;i++)colors.setXYZ(i,tint.r,tint.g,tint.b);
  }
  let previousLP,previousTurn;
  return (lp,active)=>{
    const value=Number.isFinite(lp)&&lp>=0?Math.trunc(lp):null;
    if(previousLP===value&&previousTurn===active)return false;
    previousLP=value;
    previousTurn=active;
    const overflow=value>99999999;
    const lit=value===null||overflow?'':String(value);
    const on=value<=1000?0xff7357:value<=2500?gold:0x9ffff6;
    const offset=Math.floor((8-lit.length)/2);
    for(let i=0;i<8;i++){
      const digit=lit[i-offset];
      const mask=overflow?0x40:signs[digit]||0;
      for(let j=0;j<7;j++)paint(cells[i][j],mask&(1<<j)?on:0x0d1d32);
    }
    bolts.forEach((start,k)=>paint(start,active?0xff72ce:k%4===3?pearl:cobalt));
    turn.forEach(start=>paint(start,lit.length&&lit.length<=4?(active?0xff72ce:lamp):midnight));
    colors.needsUpdate=true;
    return true;
  };
}

export function tableTrim(arena,eco){
  const {box,finish}=panel();
  for(const s of sides){
    box(0,-.21,s*10.15,16.9,.7,.61,midnight);
    box(0,.35,s*10.23,16.91,.125,.46,bronze);
    box(0,.949,s*10.208,15.87,.091,.156,cobalt);
    box(s*8.21,.17,0,.61,1.36,20.52,midnight);
    box(s*8.45,.23,0,.125,.29,20.84,bronze);
    box(s*8.46,.63,0,.152,.19,20.66,iron);
    box(s*8.47,-.43,0,.083,.101,20.66,iron);
    box(s*7.902,.621,0,.073,.04,19.41,gold);
    for(let i=-5;i<=5;i++){
      const z=1.94*i;
      box(s*8.214,.817,z,.67,.349,.178,cobalt);
      box(s*8.214,.99,z,.58,.048,.067,gold);
      if(!eco)for(const d of sides)box(s*8.238,.948,z+d*.135,.442,.075,.045,iron);
    }
    for(const d of sides){
      box(s*8.168,.791,d*10.049,.896,.705,.896,midnight,0,0,Math.PI*.25);
      box(s*8.168,1.121,d*10.049,.782,.116,.782,bronze,0,0,Math.PI*.25);
      box(s*8.168,1.202,d*10.049,.452,.143,.452,lamp,0,0,Math.PI*.25);
      for(let i=0;i<5;i++){
        box(s*(6.37+i*.26),1.005,d*10.16,.111,.094,.34,i===0?lamp:bronze,0,0,s*.41);
      }
    }
  }
  finish(arena,'inlaid-rails');
}

export function consoleEdge(group,eco){
  const {box,finish}=panel();
  for(const s of sides){
    box(s*5.856,1.5,-.2,.136,.091,3.83,bronze,0,.3);
    box(s*6.28,1.165,.068,.675,.522,3.385,midnight,0,.3);
    box(s*6.71,1.072,.667,.14,.419,2.216,iron,0,.3);
    box(s*6.24,1.47,.012,.51,.133,2.79,cobalt,0,.3);
    box(s*6.24,1.601,-.434,.31,.162,.713,lamp,0,.3);
    for(let i=0;i<4;i++)box(s*6.23,1.322-i*.082,.39+i*.26,.41,.126,.126,i?bronze:gold,0,.3);
    for(const y of [.09,.93]){
      if(s>0)box(0,y,2.075,14.57,.085,.076,bronze);
      box(s*6.26,y,2.123,1.29,.138,.134,gold);
    }
    for(let k=0;k<3;k++){
      box(s*(.19+k*.29),.53,2.18,.093,.661,.19,k===0?gold:cobalt,-s*.56);
      box(s*3.39,.312+k*.21,2.101,4.64,.046,.041,k===1?iron:midnight);
    }
    if(!eco)for(let k=0;k<8;k++)box(s*(5.937+.116*k),.55,2.091,.055,.59,.185,iron,-s*.34);
  }
  finish(group,'console-edging');
}
