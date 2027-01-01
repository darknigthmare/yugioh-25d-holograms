import * as T from 'three';
import { workshop,profile,metal,crystal,lamp } from './StarRelief.js';
import { towerBase } from './StarDuelTower.js';
import { clockSquare } from '../content/StarClockSquare.js';

const {smoothstep}=T.MathUtils;
const tau=Math.PI*2;
const bronze=0xb87429,gold=0xffdb72,ivory=0xfff0b5,blue=0x14305c,teal=0x59d9de;

// The six bevelled glass panes refer to the assembled location map. The
// chalice and its foot share the material used by the tower and the lifts.
function chalice(eco){
  const pool=workshop(eco),w=pool.plane();
  const levels=[
    [0,0,blue],[0,.43,blue],[.027,.47,bronze],[.061,.47,blue],[.074,.44,gold],
    [.105,.412,blue],[.691,.293,blue],[.699,.316,gold],[.721,.321,bronze],
    [.787,.321,blue],[.801,.331,gold],[.824,.333,bronze],[.824,0,ivory]
  ];
  profile(w,levels.map(([y,r,c])=>[y,0,0,r,r,c,metal]),8);
  const goldwork=[
    [.824,0,bronze],[.824,.199,bronze],[.838,.189,gold],[.866,.137,ivory],
    [.876,.142,bronze],[.887,.151,gold],[.92,.133,bronze],[.94,.085,ivory],
    [1.01,.066,gold],[1.046,.072,bronze],[1.056,.087,ivory],[1.073,.092,gold],
    [1.122,.132,bronze],[1.153,.191,gold],[1.221,.221,bronze],[1.257,.242,ivory],
    [1.27,.242,gold],[1.27,.218,ivory],[1.18,.143,bronze],[1.115,0,gold]
  ];
  profile(w,goldwork.map(([y,r,c])=>[y,0,0,r,r,c,metal]),eco?18:36);
  for(const s of [-1,1]){
    // Follow the slope of the octagonal foot instead of intersecting it.
    const face=pool.plane((x,y,z)=>[x,y,(z+.1876*(.521-y))*s]);
    face.panel(0,.521,.31,.361,.173,blue,metal);
    face.rim(0,.521,.314,.376,.19,.014,.006,gold);
    face.star(0,.523,.319,.082,.014,ivory);
    for(let i=0;i<5;i++){
      const left=.114+i*.038;
      const bottom=1.087+i*.026;
      const right=.43-i*.021;
      const top=1.263+i*.057;
      const edge=(x,y,z=0)=>[s*x,y,z];
      const crease=edge(right-.037,top-.051,.011);
      w.face(edge(left,bottom),edge(left-.037,bottom+.084),edge(right+.02,top),crease,gold,metal);
      w.face(edge(left,bottom),crease,edge(right-.018,top-.088),null,i%2?ivory:bronze,metal);
    }
    for(let i=0;i<3;i++)face.strip(s*.09,.5+.02*i,s*(.133+.008*i),.5+.02*i,.318,.007,ivory);
    const jewel=pool.plane((x,y,z)=>[s*(x*.779+z*.627),y,s*(z*.779-x*.627)]);
    jewel.cut(0,1.193,.208,.071,.104,.032,teal,crystal);
  }
  for(let i=0;i<6;i++){
    const a=i*tau/6,c=Math.cos(a),s=Math.sin(a);
    const face=pool.plane((x,y,z)=>{
      const r=z+.43*(y-1.26);
      return [c*x+s*r,y,c*r-s*x];
    });
    face.panel(0,1.364,.177,.169,.232,i%2?0x1870a0:0x42c8d3,crystal);
    face.rim(0,1.364,.178,.169,.232,.014,.009,gold);
    face.frame(0,1.364,.183,.131,.194,.005,ivory);
    face.cut(0,1.364,.188,.095,.135,.017,0x93f7ff,lamp);
  }
  // An octahedron suspended above the mouth of the cup.
  for(let i=0;i<8;i++){
    const at=(a,k)=>[.144*Math.sin(a*tau/8),1.644+k,.144*Math.cos(a*tau/8)];
    w.face([0,1.853,0],at(i,0),at(i+1,0),null,i%2?gold:ivory,metal);
    w.face([0,1.411,0],at(i+1,0),at(i,0),null,i%2?0xf09f25:bronze,metal);
  }
  return pool.geometry();
}

// One instanced draw. Streamers rise on either side of the podium,
// tumble with independent speeds and settle on the floor.
function streamers(eco){
  const count=eco?104:328;
  const geometry=new T.PlaneGeometry(1,1);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
  const flakes=new T.InstancedMesh(geometry,mat,count);
  const poses=[],obj=new T.Object3D();
  const colors=[gold,ivory,teal,0xe85256,0xfb9743,0x448edf];
  for(let i=0;i<count;i++){
    const a=((i*43)%109)/109,b=((i*67)%127)/127,c=((i*59)%101)/101;
    poses.push({s:i%2?1:-1,a,b,c,phase:c*tau});
    flakes.setColorAt(i,new T.Color(colors[i%colors.length]));
  }
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flakes.boundingSphere=new T.Sphere(new T.Vector3(0,3,0),10);
  return Object.assign(flakes,{place(seconds){
    for(let i=0;i<count;i++){
      const {s,a,b,c,phase}=poses[i];
      const u=Math.max(0,seconds-.64*b);
      const ascent=3.6+3.45*a;
      const fall=Math.max(0,u-1.08);
      const y=ascent*(1-(1-Math.min(1,u/1.08))**2)-fall*fall*.5-fall*(1.12+b);
      const h=Math.min(u,1.08+(-1.12-b+Math.sqrt((1.12+b)**2+2*ascent)));
      const drift=Math.sin(h*3.1+phase);
      obj.position.set(s*(3.92-h*(.18+1.58*b)+.27*drift),Math.max(.018,y),1.58-4.9*c+Math.cos(h*1.73+phase)*.71);
      obj.rotation.set(y<.08?Math.PI/2:h*4.4+phase,y<.08?0:h*4.16*b,h*1.89+phase);
      obj.scale.set(.026+.034*a,.081+.13*c,1);
      obj.updateMatrix();
      flakes.setMatrixAt(i,obj.matrix);
    }
    flakes.instanceMatrix.needsUpdate=true;
  }});
}

export function titleScene(scene,material,eco){
  let group,prize,shower;
  function show(x,y,z,angle,progress){
    if(!group){
      group=new T.Group();
      group.name='Tournoi de la ville · Remise de la coupe';
      prize=new T.Mesh(chalice(eco),material);
      prize.castShadow=true;
      shower=streamers(eco);
      group.add(prize,shower);
      scene.add(group);
    }
    group.visible=true;
    group.position.set(x,y,z);
    group.rotation.y=angle;
    shower.visible=progress>=0;
    if(shower.visible)shower.place(progress);
  }
  return function draw(focus,camera,eye,aim,hero,people,t,reduced){
    if(!focus){
      if(group)group.visible=false;
      return;
    }
    const {cut}=focus;
    const u=reduced?.52:focus.u;
    const mobile=camera.aspect<.87;
    const v=smoothstep(u,0,1);
    const city=cut===2;
    const sign=city?1:-1;
    const x=city?clockSquare.x:towerBase.x,y=city?.082:towerBase.height+.05;
    const z=city?clockSquare.z:towerBase.z;
    const position=(out,r,h,d)=>out.set(x+sign*r,y+h,z+sign*d);
    const wave=city?Math.sin(smoothstep(u,.096,.93)*Math.PI):0;
    const face=city?0:Math.PI;
    show(x,y,z,face,city?u*4.54:cut===1?-1:1.04+2.01*u);
    hero.root.visible=true;
    hero.root.rotation.y=face-.26;
    position(hero.root.position,mobile?.535:.739,.006,city?.123:-.026);
    hero.update(t,undefined,false,wave);
    if(cut===0)hero.duelPose(.961,{lp:null,order:.43*(1-v)});
    const hosts=city?[focus.finalist,0,1,2,3,8,5]:[focus.finalist];
    for(const [i,index] of hosts.entries()){
      const {actor}=people[index];
      actor.root.visible=true;
      const s=i%2?1:-1;
      const dx=city?s*(.85+1.14*Math.floor((i+1)/2)):-(mobile?.626:.966);
      const dz=city?-.24-.66*(i%3):-.237;
      position(actor.root.position,dx,.006,dz);
      actor.root.rotation.y=face-s*(.34+.3*(i%2));
      actor.update(t+index*.17,undefined,false,city?.77+.19*Math.sin(index+u*5):.43*v);
      // The next visit must re-anchor this host to its street, even if
      // the player immediately closes the ceremony on the same frame.
      people[index].ready=false;
    }
    if(!cut){
      position(eye,-2.36+3.78*v,2.1-.62*v,(mobile?6.81:5.14)-1.44*v);
      position(aim,0,mobile?.943:1.016,-.11);
    }else if(cut===1){
      position(eye,mobile?.33-.21*v:.599-.431*v,1.691-.383*v,
        (mobile?Math.max(1.95,1.18/camera.aspect):Math.max(1.54,2.18/camera.aspect))+.33*v);
      position(aim,mobile?0:.165,1.297-.026*v,0);
    }else{
      position(eye,1.4-1.97*v,1.83+1.79*v,(mobile?4.7:3.36)+(mobile?1.58:2.86)*v);
      position(aim,.197-.217*v,1.07+(mobile?1.071:.692)*v,-.29);
    }
  };
}
