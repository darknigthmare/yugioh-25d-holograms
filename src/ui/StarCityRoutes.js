import * as T from 'three';
import { summit, districts, districtOf, localStops, transitDuration } from '../content/StarTransit.js';

const night=0x192743, blue=0x72deff, copper=0xd58654, gold=0xffc460, mint=0x74ffe0;
const signs=[blue,gold,mint], sides=[-1,1];
const carriageCenter=5.13*1.5;

function monorail(add,train) {
  for(const s of sides){
    for(const z of [-16.7,-15.4]){
      add('box',s*95,7.6,z,100,.46,.32,night);
      add('box',s*95,7.62,z+.17,100,.07,.07,blue,0,true);
    }
    for(let i=48;i<145;i+=12){
      if(i===120) continue;
      add('box',s*i,.9,-16,.66,13,1.98,0x354660);
      add('box',s*i,6.97,-16,2.4,.85,2.42,night);
      add('box',s*i,6.85,-16,2.42,.09,2.44,blue,0,true);
    }
    // Beyond the promenade, rows of lit apartments go past the windows.
    for(let i=35;i<117;i+=6){
      const x=s*i, z=-33-(i%5)*2, h=4+(i*3)%17;
      add('box',x,h*.5-2,z,5.4,h+4,7,0x293d62);
      for(let y=1;y<h;y+=2) add('box',x,y,z+3.51,4.4,.35,.1,(i+y)%3?blue:gold,0,true);
    }
  }
  for(const {station:{x,z},index} of districts) {
    const color=signs[index];
    add('box',x,7.2,-16,19,.52,3.8,night);
    add('box',x,7.38,-14.11,19,.09,.08,color,0,true);
    for(const side of sides){
      add('box',x+side*2.15,3.6,z,.43,7.2,.65,0x475782);
      add('box',x+side*2.15,3.6,z+.35,.1,7,.04,color,0,true);
    }
    add('box',x,4.7,z,5.26,1,.68,night);
    for(const offset of [-1,0,1]) add('star',x+offset,4.69,z+.38,.29,.29,.3,color,0,true);
    add('tube',x,.025,z,1.83,.04,1.83,color,0,true);
    add('tube',x,.052,z,1.72,.03,1.72,night);
    for(const side of sides) add('box',x+side*.36,.08,z,.95,.018,.17,color,-side*.61,true);
  }
  // The train itself moves as one object. Keep all window dividers in one draw.
  const posts=new T.InstancedMesh(new T.BoxGeometry(.1,.65,1.515),
    new T.MeshStandardMaterial({color:night}),24);
  for(let i=0;i<24;i++)posts.setMatrixAt(i,new T.Matrix4().makeTranslation(
    Math.floor(i/6)*5.13+(i%6-2.5)*.88,.1,0));
  train.add(posts);
}

function port(add,x,champion){
  add('box',x,-.54,0,36,1,36,0x462e38);
  for(let j=0;j<48;j++)
    add('box',x,-.082,(j-23.5)*.75,36,.16,.731,[0x735052,0x715048,0x664344][j%3]);
  for(const s of sides){
    // Dock inlays guide the eye towards the workshop and the west pier.
    for(const z of [-17,3.8]) add('box',x+s*3,.01,z+7.03,.22,.025,14.01,0x483344);
    for(let i=0;i<16;i++){
      const z=2*i-13;
      add('box',x+s*2.85,.017,z,.056,.03,1.44,gold,0,true);
      if(z<0)add('box',x+z-2,.017,2+1.8*s,1.44,.03,.056,gold,0,true);
    }
    for(const k of [10,14,17]){
      add('box',x+s*k,.45,18.55,1.94,.97,.92,0x6a3645);
      add('box',x+s*k,1.03,18.55,1.97,.16,.96,copper);
      add('tube',x+s*k,2.1,18.5,.1,2.28,.1,night);
      add('orb',x+s*k,3.38,18.5,.38,.54,.38,gold,0,true);
    }
  }
  // Lantern strings, mooring posts and distant fishing boats.
  for(const side of sides){
    for(let i=-16;i<=16;i+=4){
      if(champion&&side===1&&i===0)continue;
      add('tube',x+18*side,2.2,i,.18,6,.18,0x673c43);
      add('box',x+18*side,5,i,.45,.06,4.02,copper);
      for(const z of [i-1,i+1]){
        add('tube',x+18*side,4.51,z,.13,.96,.13,night);
        add('orb',x+18*side,4.19,z,.37,.57,.37,z%3?0xff7858:gold,0,true);
        add('tube',x+18*side,3.69,z,.24,.14,.24,copper);
      }
    }
    for(const z of [-4,16,30]){
      const a=x+side*(23+z*.55+(champion&&side===1&&z<0?15:0));
      add('orb',a,-1,z,2.7,1.47,6.2,0x733945);
      add('orb',a,-.27,z,2.54,.9,5.6,copper);
      add('tube',a,4.42,z,.08,9,.08,night);
      for(let i=0;i<8;i++)add('box',a,1.48+i*.92,z, .52,.9,8-i*.66, i%2?0xb93853:0xcb5b55);
      add('orb',a,9.12,z,.2,.24,.2,gold,0,true);
    }
  }
  for(let i=0;i<190;i++){
    const dx=Math.cos(i*13.97)*(21+i%36),z=Math.sin(i*9.41)*45;
    add('box',x+dx,-.944,z,.5+i%6,.04,.14,i%4?0x4398b4:0xd9a795,0,true);
  }
}

// A beacon on a second pier appears once the city title is recorded.
function lookout(scene,add,x){
  add('box',x,-.55,0,12,1.08,14,0x462e38);
  add('tile',x,-.18,0,12,.36,14,0x895345);
  add('tile',x-6.5,-.21,0,1.99,.39,6.97,0xa9704b);
  for(const s of sides){
    add('box',x-6.5,.51,s*3.47,2,.19,.16,gold,0,true);
    add('box',x-6.5,.25,s*3.47,2,.5,.16,copper);
    add('box',x,.89,s*6.92,12,.09,.15,gold,0,true);
    for(let i=-5;i<=5;i+=2)add('tube',x+i,.34,s*6.92,.1,1.16,.1,copper);
    add('tube',x+s*1.52,4.92,-6.84,.26,10,.26,copper);
    add('tube',x+s*1.52,4.92,-6.54,.052,10,.052,gold,0,true);
  }
  for(const h of [6.4,9.3,12.16]){
    add('tube',x,h,-6.84,2.38,.55,2.38,night);
    add('tube',x,h+.29,-6.84,2.46,.11,2.46,gold,0,true);
  }
  add('orb',x,12.3,-6.84,2.32,1.62,2.32,copper);
  add('star',x,14.4,-6.84,.87,.87,.94,gold,0,true);
  add('orb',x,10.8,-6.84,1.14,1.14,1.14,0xffedb2,0,true);
  const lens=new T.Group();
  scene.add(lens);
  lens.position.set(x,10.8,-6.84);
  const mirror=new T.Mesh(new T.SphereGeometry(1.37,16,12,0,Math.PI),
    new T.MeshStandardMaterial({color:gold,metalness:.48,roughness:.17,side:T.DoubleSide}));
  const beam=new T.Mesh(new T.ConeGeometry(3.2,25,24,1,true),
    new T.MeshBasicMaterial({color:gold,opacity:.18,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  beam.rotation.x=Math.PI/2;
  beam.position.z=-12.5;
  lens.add(mirror,beam);
  const fivePoints=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.14:.28;
    fivePoints[i?'lineTo':'moveTo'](-Math.sin(a)*r,Math.cos(a)*r);
  }
  fivePoints.closePath();
  const lights=new T.InstancedMesh(new T.ShapeGeometry(fivePoints),
    new T.MeshBasicMaterial({color:gold,toneMapped:false,side:T.DoubleSide}),10);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    lights.setMatrixAt(i,new T.Matrix4().makeTranslation(x+2.84*Math.sin(a),6+2.84*Math.cos(a),-4.1));
  }
  scene.add(lights);
  return {lens,lights};
}

function gardens(add,x){
  add('box',x,-1.07,0,87,1.67,82,0x193e48);
  for(let i=-16;i<=16;i+=4)for(let j=-16;j<=16;j+=4){
    const path=i===0||Math.abs(j-2)===2;
    add('tile',x+i,-.21,j,3.97,.41,3.97,path?0x456281:(i+j)%8?0x21625c:0x266b5c);
  }
  for(let i=0;i<16;i++){
    const z=2*i-13;
    for(const s of sides){
      const theta=.25*Math.sin(i*1.6);
      add('box',x+s*2.03,.01,z,.06,.02,1.64,mint,0,true);
      add('box',x+s*2.31,.01,z,.26,.02,.38,mint,Math.PI*.25+theta,true);
      if(z>0)add('box',x+z,.01,2+s*2,1.64,.02,.06,mint,0,true);
    }
  }
  for(let i=0;i<38;i++){
    const a=2*Math.PI*i/38,dx=Math.cos(a),dz=Math.sin(a);
    if((dz>0&&Math.abs(dx)<.32)||Math.abs(22*dz+16)<3)continue;
    const px=x+dx*(22+i%5),pz=dz*(22+i%5),h=3+.38*(i%6);
    add('tube',px,h*.5-.3,pz,.34,h,.34,0x483058);
    for(const s of [-1,0,1]){
      add('orb',px+s*1.5,h-(s?0:1.55),pz,2.56,2,2.56,i%3?0x237981:0xa75a9c);
      add('orb',px+s*1.5,h-2.3,pz,.17,.41,.17,mint,0,true);
    }
  }
  for(let i=0;i<6;i++)for(const s of sides){
    const px=x+s*(10+i*1.4);
    add('tube',px,.56,18.42,.62,1.92,.62,0x6a4993);
    add('orb',px,1.52,18.42,.58,.57,.58,i%2?mint:0xff9aff,0,true);
  }
}

// The doors coincide with the walkable polygon, including the camera margin.
function hall(add,scene,d){
  const {x,index}=d,glass=index===2,color=signs[index],frame=glass?0x337481:0x7d423d;
  add('tile',x,-.206,24,14,.4,12,glass?0x375979:0x67414a);
  for(const s of sides){
    add('box',x+s*5.25,3,18.5,3.5,6,.7,frame);
    add('box',x+s*3.48,3,18.5,.15,6,.84,color,0,true);
    add('box',x+s*6.92,3.19,24,.44,6.4,11.86,night);
    add('box',x+s*3.15,.016,23,.06,.02,10,color,0,true);
    for(const z of [20,22.64,25.28,27.92]){
      add('box',x+s*6.64,3.2,z,.17,4.63,2.35,glass?0x377f87:0x835032);
      add('box',x+s*6.51,3.2,z-1.28,.19,6.4,.18,color,0,true);
    }
    const slope=glass?.72:.32;
    add('box',x+s*3.55,6.4+3.55*Math.tan(slope),24,12.5,.32,7.58/Math.cos(slope),frame,Math.PI/2,false,s*slope);
    for(let i=0;i<7;i++)
      add('box',x+s*3.55,6.4+3.55*Math.tan(slope),18+i*2,.13,.48,7.64/Math.cos(slope),color,Math.PI/2,true,s*slope);
  }
  for(const z of [18.5,29.3]){
    add('box',x,6,z,14.67,.98,.85,night);
    add('box',x,5.61,z,14.71,.1,.9,color,0,true);
    add('star',x,6.17,z-.51,.36,.36,.53,color,0,true);
  }
  add('box',x,3,29.4,14,6,.72,night);
  if(glass){
    // The glasshouse has a faceted lantern above the doors.
    for(let i=0;i<6;i++){
      const offset=i-2.5;
      const tint=[mint,blue,gold,0xff658c,0xa48dff,0xd4ff79][i];
      const h=1.82-.43*Math.abs(offset);
      add('box',x+offset*.79,6.45+h,18.4,.51,h*2,.68,tint,.6,true);
      add('box',x+offset*.79,6.45+h*2,18.4,.52,.11,.73,night);
      for(const s of sides)add('box',x+(5.25+offset*.43)*s,3.3,18.07,.23,5.25,.1,tint,.16,true);
    }
  }else{
    for(const s of sides)for(const y of [2.4,4.2]){
      add('box',x+s*5.31,y,18.08,2.4,1.2,.3,night);
      for(let j=-1;j<2;j++)add('box',x+s*5.31+j*.74,y,17.92,.59,1,.05,gold,0,true);
    }
  }
  const wheel=new T.Group();
  scene.add(wheel);
  wheel.position.set(x,3.13,28.76);
  const ring=new T.Mesh(new T.TorusGeometry(2.42,.16,8,36),new T.MeshStandardMaterial({color:glass?mint:copper}));
  wheel.add(ring);
  const bars=new T.InstancedMesh(new T.BoxGeometry(.127,4.8,.22),ring.material,8);
  for(let i=0;i<8;i++)bars.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*Math.PI/8));
  wheel.add(bars);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    add('star',x+2.42*c,3.13+2.42*s,28.52,.34,.34,.6,
      glass?[mint,blue,gold,0xff658c,0xa48dff,0xd4ff79][i]:gold,0,true);
  }
  return wheel;
}

export function createCityRoutes({scene,add,state,reduced,train}){
  monorail(add,train);
  add('box',0,-1.5,0,345,1,174,0x16465b);
  port(add,districts[1].x,state.champion);
  const tower=state.champion&&lookout(scene,add,summit.x);
  gardens(add,districts[2].x);
  const wheels=districts.slice(1).map(d=>hall(add,scene,d));
  const markers=[];
  for(const d of districts)for(const site of localStops(d.station,state.champion)){
    if(site.kind!=='site')continue;
    const {x,z}=site,tint=signs[d.index];
    add('tube',x,.025,z,1.57,.05,1.57,tint,0,true);
    add('tube',x,.056,z,1.48,.025,1.48,night);
    const jewel=new T.Mesh(new T.OctahedronGeometry(.66),
      new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.39,metalness:.25,roughness:.16,flatShading:true}));
    jewel.scale.set(1,1.66,1);
    scene.add(jewel);
    markers.push({site,jewel});
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      add('orb',x+1.26*Math.cos(a),1.81+Math.sin(3*a)*.69,z+1.26*Math.sin(a),.04,.04,.04,tint,0,true);
    }
  }

  function draw({camera,eye,aim,hero,t,elapsed,view,focus}){
    for(const {site,jewel} of markers){
      jewel.rotation.y=t*.66;
      jewel.position.set(site.x,1.84+.16*Math.sin(t*1.75),site.z);
      jewel.material.emissiveIntensity=state.discoveries.includes(site.id)?.1:.55;
    }
    if(tower){
      tower.lens.rotation.y=t*.85;
      tower.lights.count=(!reduced&&view==='site'&&focus?.id===summit.id)?Math.min(10,1+Math.floor(elapsed*3)):10;
    }
    wheels[0].rotation.z=-t*.32;
    wheels[1].rotation.z=t*.12;
    const d=districtOf(state.spot);
    if(view==='rail'){
      const from=districts[focus.from].station.x,to=districts[focus.to].station.x;
      const u=reduced?0:Math.min(1,elapsed/transitDuration);
      const x=T.MathUtils.lerp(from,to,u*u*(3-2*u)),dir=Math.sign(to-from);
      hero.root.visible=false;
      train.position.set(x-carriageCenter,8.48,-16);
      // Track the leading cars, safely inside the clearance between the towers.
      eye.set(x+dir*(8+3*Math.sin(u*Math.PI)),12.3,-9.6);
      aim.set(x+dir*4.4,camera.aspect<.84?6.7:7.64,-16);
    }else{
      train.position.set((reduced?d.station.x:135*Math.sin(t*.077))-carriageCenter,8.48,-16);
      if(view==='site'&&focus?.id===summit.id&&tower){
        hero.root.visible=false;
        const sweep=reduced?0:.32*Math.sin(elapsed*.37);
        eye.set(summit.x+Math.sin(sweep)*21.5,11.67,Math.cos(sweep)*21.5-6.84);
        aim.set(summit.x,camera.aspect<.84?4.56:6.23,-6.84);
      }else if(view==='site'&&focus){
        hero.root.visible=false;
        eye.set(focus.x+1.66,2.88,focus.z-4.9);
        aim.set(focus.x,1.09,focus.z);
      }else if(view==='station'){
        hero.root.visible=false;
        eye.set(d.station.x+2.86,2.35,-8.5);
        aim.set(d.station.x,3.82,-15);
      }
    }
  }
  const sphere=new T.Sphere(new T.Vector3(),1.32);
  function pick(ray){
    for(const point of localStops(state.spot,state.champion)){
      sphere.center.set(point.x,point.kind==='station'?4.3:1.85,point.z);
      if(ray.intersectsSphere(sphere))return point;
    }
    return null;
  }
  return {draw,pick};
}
