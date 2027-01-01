import * as T from 'three';
import { portrait, sculpt } from './TravellerPortrait.js';
import { pattern,wardrobeMaterial,dye } from './TravellerSkin.js';
import { uniform,wardrobeCut } from './TravellerUniform.js';
import { consoleShape } from './TravellerConsole.js';
import { equipmentShape } from './TravellerEquipment.js';
import { equipmentProfile,readDuelEquipment } from '../content/DuelEquipment.js';
import {readDuelGazer} from '../content/DuelGazer.js';
import {attachDuelGazer} from './DuelGazer.js';
import { animate } from './TravellerMotion.js';
export { advanceGait } from '../content/StarPace.js';

export const cityAccents=[0xffc15e,0xff808e,0x65eeff,0xffd285,0xaf99ff,0x68f7c0,0x9bd5ff,0xffc15e,0xff9261,0xecc769,0x75edbd,0xb081ff];
export const coastAccents=[0xbb3831,0x078479,0x7d428f];

const border=[.96,.5,.12];
// The main draw, reflections and shadows share a pose. Once the crowd
// has read it for its instances there is no need to visit all 64 bones
// again. Mark dirty on each new frame, even when only the root turns.
class TravellerBody extends T.Group {
  constructor(){
    super();
    this.cached=false;
  }
  updateMatrixWorld(force){
    if(this.cached)return;
    super.updateMatrixWorld(force);
  }
}
// Gold piping follows the pleats and the two long tails of the coat.
// The border uses the same vertices as the cloth, so it cannot detach.
function cape(coat,compact) {
  // Keep the central vent, V and rim on the small tabletop figures.
  // Concentrate the available rows at the folds and the folded hem.
  const y=compact?[0,.14,.286,.327,.36,.602,.797,.962,1]:
    [0,.043,.09,.14,.196,.24,.286,.31,.327,.342,.36,.407,.466,
      .534,.602,.672,.738,.797,.844,.88,.908,.929,.962,.982,1];
  const panels=compact?(coat?13:12):(coat?45:28);
  const rows=y.length-1,crest=compact?3:8;
  const mesh=new T.PlaneGeometry(1,1,panels,rows);
  const {position:pos,uv}=mesh.attributes;
  const split=Math.floor(panels/2);
  if(coat){
    // Omit just the central column of quads. Its two selvages coincide
    // at the waist, then separate into independently swinging tails.
    const index=mesh.index.array;
    mesh.setIndex(Array.from(index).filter((_,i)=>Math.floor(i/6)%panels!==split));
  }
  const colors=[];
  for(let i=0;i<pos.count;i++) {
    const col=i%(panels+1),row=Math.floor(i/(panels+1));
    const s=col>split?1:-1;
    const u=coat?(col-split-Number(col>split))/split:pos.getX(i)*2;
    const abs=Math.abs(u),ridge=Math.cos(5*Math.PI*u);
    const v=y[row]-.128*abs*Math.max(0,1-Math.abs(row-crest)/crest);
    if(coat){
      // The short tails wrap around the belt and stop at its opening.
      // A central vent lets the two halves billow independently.
      const v=y[row];
      const a=u*(2.106-.519*v);
      const flap=.048*T.MathUtils.smoothstep(v,.46,1)*(1-abs)**2;
      const ripple=(.017*ridge-.007*Math.cos(8*Math.PI*u))*(.084+.916*v);
      const hem=1.016-.223*abs*abs-.034*Math.max(0,1-abs*18);
      pos.setXYZ(i,Math.sin(a)*(.18+.097*v+ripple)+s*flap,-v*hem,
        -.077*v-Math.cos(a)*(.132+.046*v+ripple));
      uv.setXY(i,.5+.5*u,1-v);
    }else{
      const hem=1-.13*u*u+.035*ridge-.43*Math.max(0,1-abs*3.2);
      pos.setXYZ(i,u*(.211+.189*v),-1.144*v*hem,
        -.051-.141*v+.097*u*u+.034*ridge*(.37+.63*v));
    }
    const hem=col===0||col===panels||row===rows;
    const seam=compact?hem:col===1||col===panels-1||row===rows-1||row===rows-3;
    const facing=coat?hem:seam||row===crest-1;
    colors.push(...(facing?border:!coat&&row===crest+1?[.38,.63,.89]:[0,0,0]));
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh.computeVertexNormals();
  return mesh;
}

// Only the nearby garment has individual wind ripples. Use the supplied
// clock rather than accumulating simulation steps in pause or reduced motion.
function tailor(pattern,thread,trim,gem,ceremony) {
  const drape=pattern.clone(), weave=drape.attributes.color;
  const {position:pos,uv,normal}=drape.attributes;
  const {widthSegments:panels,heightSegments:rows}=pattern.parameters;
  const compact=rows<12;
  const split=ceremony?-2:Math.floor(panels/2);
  const source=pattern.attributes.position;
  const crease=new Float32Array(panels+1);
  normal.setUsage(T.DynamicDrawUsage);
  pos.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<weave.count;i++) {
    const across=2*uv.getX(i)-1;
    if(i<=panels)crease[i]=Math.sin(across*17.4)+.43*Math.sin(across*29);
    const u=Math.abs(source.getX(i)),v=Math.floor(i/(panels+1))/rows;
    const dye=ceremony?(u>.254?.62:1)*(.68+v*.32):
      (.71+.31*v)*(.913+.106*Math.cos(15.7*across)-.071*Math.cos(25*across));
    const lining=weave.getZ(i)>.5?gem:trim;
    const gleam=weave.getX(i)===0?0:compact?.32:1;
    const body=dye*(1-gleam);
    weave.setXYZ(i,thread.r*body+lining.r*gleam,thread.g*body+lining.g*gleam,thread.b*body+lining.b*gleam);
  }
  const material={vertexColors:true,side:T.DoubleSide};
  const cloth=new T.Mesh(drape,compact?new T.MeshLambertMaterial(material):new T.MeshStandardMaterial({...material,roughness:.88}));
  Object.assign(cloth.userData,{thread,braid:trim,enamel:gem,ceremony});
  cloth.name='Pleated mantle';
  cloth.castShadow=true;
  let previousT,previousSpeed,previousPhase;
  return {cloth, flutter(t,speed,step){
    if(!cloth.visible||previousT===t&&previousSpeed===speed&&previousPhase===step)return;
    previousT=t;previousSpeed=speed;previousPhase=step;
    for(let j=1;j<=rows;j++){
      const v=1-uv.getY(j*(panels+1)),weight=v*v;
      const phase=t*2.7-5.8*v;
      const sway=weight*(.013+.041*speed)*Math.sin(phase);
      const breeze=weight*(.023+.048*speed);
      const rise=breeze*Math.sin(phase+2);
      const curl=breeze*Math.cos(phase);
      const slip=speed*Math.sin(step-.86*v);
      const loose=T.MathUtils.smoothstep(v,.46,1);
      const flutter=(.005+.012*speed)*weight*Math.sin(1.84*phase);
      for(let k=0;k<=panels;k++){
        const i=j*(panels+1)+k;
        const x=source.getX(i);
        const y=source.getY(i),z=source.getZ(i);
        if(ceremony)pos.setXYZ(i,x+sway,y+rise*(.42-x),z+curl+rise*x);
        else{
          const s=k>split?1:-1;
          const lift=loose*(.43+.5*slip*s+.19*Math.sin(phase+s));
          const ripple=flutter*crease[k];
          pos.setXYZ(i,x+.43*sway+s*.023*lift+ripple*x,
            y+.52*rise+.076*lift*speed+ripple,
            z+.46*curl-.072*lift*speed+.45*rise*x+ripple);
        }
      }
    }
    pos.needsUpdate=true;
    // Central differences on the pleats avoid rebuilding indexed face
    // normals every frame. The first and last stitch use a single edge.
    const p=pos.array;
    for(let i=0;i<pos.count;i++){
      const x=i%(panels+1);
      const l=3*(x&&x!==split+1?i-1:i),r=3*(x===panels||x===split?i:i+1);
      const u=3*(i<=panels?i:i-panels-1),d=3*(i>=rows*(panels+1)?i:i+panels+1);
      const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2];
      const bx=p[u]-p[d],by=p[u+1]-p[d+1],bz=p[u+2]-p[d+2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
      const scale=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
      normal.setXYZ(i,nx*scale,ny*scale,nz*scale);
    }
    normal.needsUpdate=true;
  }};
}

export function createTravellerParts({stars=true,reduced=false,compact=false,eco=false,probes=null,
  equipment=globalThis.window?readDuelEquipment():null}={}) {
  return {
    stars,reduced,eco:eco||compact,probes,equipment:equipmentProfile(equipment)?.id||null,
    shade:new T.PlaneGeometry(1.47,1.08).rotateX(-Math.PI/2),
    contact:new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader:`varying vec2 vUv;
        void main(){gl_FragColor=vec4(.02,.015,.045,.58*(1.-smoothstep(.035,.49,length(vUv-.5))));}`
    }),
    patterns:new Map(),cloak:cape(false,compact),tailcoat:cape(true,compact),orb:new T.SphereGeometry(1,12,8),
    cone:new T.ConeGeometry(1,1,10),block:new T.BoxGeometry(),
    emblem:new T.OctahedronGeometry(1)
  };
}

// Alternate full dress, short jackets and long coats within each group.
// The steel, enamel and lining carry the accent under both campaign lights.
//   metal      enamel     lining     cape    build   height  speech cadence
const wardrobe=[
  [0xf8c66c,0x74edff,0x0c3856, .36,.92, .99,1.02],
  [0xffb98a,0xffed96,0x662347, .56,.86, .96,1.24],
  [0xc1ebff,0x85eacf,0x174757, .71,.96,1.02, .87],
  [0xf0af5c,0xff8566,0x773632, .79,1.19,1.04, .92],
  [0xffe6a3,0xa6dbff,0x2a305e, .89,.89,1.02,1.10],
  [0xe8c584,0xadffad,0x154e52, .64,.89, .98,1.17],
  [0xc4e4ff,0xffba57,0x19304b, .47,1.06,1.05,1.31],
  [0xffc550,0xfd4568,0x762243,1.05,1.12,1.07, .79],
  [0xffd489,0x76e7ed,0x243b62, .68,1.03,1.01,1.08],
  [0xee905d,0xff9f3b,0x453340, .42,1.15, .98, .83],
  [0xbbe8cf,0xffaeec,0x16665e, .37,.88,1.00,1.22],
  [0xcfd4ff,0x78edff,0x342152, .93,.95,1.05, .96],
  [0xf8bf5c,0x58eeff,0x182755, .89,1.00,1.00,1.00]
];

// Keep a single rest pose. Repeated hosts in the Valley share the same
// immutable meshes, but get their own skeleton, blink and duel counter.
function skeleton(body,player,equippedSide=player?1:-1){
  const bones=[];
  function joint(parent,name,x,y,z){
    const b=new T.Bone();
    b.name=name;
    b.position.set(x,y,z);
    b.userData.index=bones.length;
    b.userData.origin=b.position.clone();
    if(parent.isBone)b.userData.origin.add(parent.userData.origin);
    parent.add(b);
    bones.push(b);
    return b;
  }
  const sides=[-1,1];
  const hips=joint(body,'Hips',0,1.016,0);
  const torso=joint(hips,'Torso',0,.073,0);
  const head=joint(torso,'head',0,.553,.027);
  const eyes=sides.map(s=>joint(head,'visor',s*.043,.081,.107));
  const brows=sides.map(s=>joint(head,'Eyebrow',s*.044,.119,.109));
  const mouth=joint(head,'Speech light',0,.012,.112);
  const tail=joint(head,'Tied hair',0,.136,-.143);
  const fringe=sides.map(s=>joint(head,'Side locks',s*.081,.189,.062));
  const nape=joint(head,'Nape',0,.154,-.089);
  const limbs=sides.map(s=>{
    const leg=joint(hips,'Thigh',s*.095,0,0);
    const shin=joint(leg,'Knee',0,-.466,0);
    const kneecap=joint(leg,'Kneecap',0,shin.position.y,0);
    const ankle=joint(shin,'ankle',0,-.457,0);
    const arm=joint(torso,'Shoulder',s*.207,.39,0);
    const forearm=joint(arm,'Elbow',0,-.334,0);
    const crook=joint(arm,'Elbow fold',0,forearm.position.y,0);
    const wrist=joint(forearm,'wrist',0,-.287,0);
    const thumb=joint(wrist,'Thumb',-s*.012,-.024,.029);
    const thumbTip=joint(thumb,'Thumb tip',-s*.012,-.041,.014);
    const fingers=[.067,.084,.093,.083].map((length,i)=>{
      const base=joint(wrist,'Gloved finger',0,-.078+.008*(i===0),(i-1.5)*.0236);
      const middle=joint(base,'Middle phalanx',0,-length*.464,0);
      const tip=joint(middle,'Distal phalanx',0,-length*.315,0);
      return {base,middle,tip,length};
    });
    return {s,leg,shin,kneecap,ankle,arm,forearm,crook,wrist,fingers,thumb,thumbTip};
  });
  const side=equippedSide;
  const bracer=joint(limbs[side===1?1:0].forearm,'Duel console',side*.087,-.137,0);
  const wing=joint(bracer,'Folding deck',side*.073,.018,0);
  const bays=Array.from({length:5},()=>joint(wing,'Vacant bay',0,0,0));
  const deck=joint(bracer,'Deck well',-side*.151,.013,0);
  return {bones,hips,torso,head,tail,fringe,nape,eyes,brows,mouth,limbs,console:bracer,wing,bays,deck,side};
}

export function traveller(player,tint,parts,rank=0,index=rank){
  const root=new T.Group(),body=new TravellerBody();
  const shade=new T.Mesh(parts.shade,parts.contact);
  shade.position.y=.006;
  root.add(body,shade);
  const id=player?12:wardrobe[index]?index:0;
  const [gold,gem,lining,length,width,height,cadence]=wardrobe[id];
  const fabric=new T.Color(tint);
  const accent=player?0x3071d1:dye(fabric.getHex(),.84);
  const palette={...portrait(id),id,gold,gem,lining,stars:parts.stars,...wardrobeCut(id,accent)};
  const {coat,hem}=palette;
  let equipment=player&&parts.equipment||'legacy';
  const b=skeleton(body,player,equipment==='legacy'&&player?1:-1);
  b.equipment=equipment;
  if(equipment!=='legacy'){palette.equipmentSide=b.side;palette.starSide=1;palette.stars=equipment==='kingdom';}
  const {head,torso,limbs,bones,bays,deck,console:bracer}=b;
  body.updateMatrixWorld(true);
  const rig=new T.Skeleton(bones);
  body.scale.set(width,height,width);
  // Keep the skull proportionate across different shoulder widths.
  head.scale.set(1.082/Math.sqrt(width),1.094,1.108/Math.sqrt(width));
  const material=wardrobeMaterial(palette.iris,parts.eco);
  parts.probes?.apply(material);
  const surfaces=[],equipmentSurfaces=new Map();
  function surface(level){
    if(surfaces[level])return surfaces[level];
    const key=id+'-'+accent+'-'+level+(equipment==='legacy'?'':'-'+equipment);
    if(!parts.patterns.has(key)){
      const w=pattern(level);
      sculpt(w,b,palette);
      uniform(w,b,palette);
      if(equipment==='legacy')consoleShape(w,b,palette);
      else equipmentShape(w,b,equipment);
      parts.patterns.set(key,w.geometry());
    }
    const mesh=new T.SkinnedMesh(parts.patterns.get(key),material);
    mesh.name=['Distant duelist','Street duelist','Portrait duelist'][level];
    // Three still consults this sphere for sorting, even after the
    // parent has culled the character. Include both outstretched trays.
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.71);
    mesh.frustumCulled=false;
    mesh.castShadow=true;
    mesh.visible=false;
    body.add(mesh);
    mesh.bind(rig,new T.Matrix4());
    surfaces[level]=mesh;
    return mesh;
  }
  const cloak=new T.Group();
  const ceremony=id===7;
  cloak.position.set(0,ceremony?.448:.114,ceremony?-.084:0);
  cloak.scale.set(ceremony?.94:1,ceremony?length:hem,1);
  (ceremony?torso:b.hips).add(cloak);
  const flowing=ceremony||!!hem;
  const {cloth,flutter}=flowing?tailor(ceremony?parts.cloak:parts.tailcoat,
    new T.Color(ceremony?lining:coat),new T.Color(ceremony?gold:player?0xbaccf3:dye(coat,1.31)),
    new T.Color(gem),ceremony):{cloth:new T.Group(),flutter(){}};
  cloak.add(cloth);
  if(flowing)parts.probes?.apply(cloth.material);
  // Metal clasps and the brooch are repeated across all the close coats.
  const metal=new T.MeshStandardMaterial({color:ceremony?gold:0x9ca7b7,metalness:.45,roughness:.36});
  const jewel=new T.MeshBasicMaterial({color:gem,toneMapped:false});
  const fasteners=[];
  function pin(owner,name,x,y,z,w,h,d,mat,cut){
    const m=new T.Mesh(parts.emblem,mat);
    m.name=name;
    m.position.set(x,y,z);m.scale.set(w,h,d);
    m.userData.cut=cut;
    owner.add(m);
    fasteners.push(m);
    return m;
  }
  const brooch=new T.Group();
  brooch.name='Tournament brooch';
  brooch.position.set(ceremony?0:.124,ceremony?.337:.319,ceremony?.165:.132);
  brooch.scale.setScalar(ceremony?.63:.163);
  torso.add(brooch);
  pin(brooch,'Setting',0,0,0,.046,.069,.011,metal,'setting');
  pin(brooch,'Enamel',0,0,.012,.026,.043,.012,jewel);
  for(const s of [-1,1]){
    pin(torso,'Clasp',s*.093,.406,.129,.007,.007,.003,metal,'clasp');
    pin(torso,'Clasp',s*.082,.389,-.131,.006,.006,.004,metal,'clasp');
    const cropped=palette.cut==='crop';
    pin(torso,'Lapel stud',s*(cropped?.104:.094),.286,.137,.004,.005,.003,metal,'stud');
    if(cropped)pin(torso,'Lapel stud',s*.089,.254,.134,.004,.005,.003,metal,'stud');
    else pin(torso,'Lapel stud',s*.089,.156,.115,.004,.005,.003,metal,'stud');
  }
  // Temple pins move with the head, clear of the eyebrows and hairline.
  const x=palette.part>0?1:-1;
  const pinHead=pin(head,'Hair pin',x*.1,.118+id*.002,.081,.009,.022,.009,metal);
  pinHead.rotation.z=x*(.38+.029*id);
  // Standalone scenes have no crowd to instance brooches or hide the
  // unused resolutions. Keep the articulated tray in the same body draw.
  function solo(level=1,{tails=false,shadow=false,pins=false}={}){
    const selected=surface(level);
    for(const mesh of surfaces)if(mesh)mesh.visible=mesh===selected;
    for(const pin of fasteners)pin.visible=pins;
    shade.visible=shadow;
    cloth.visible=tails&&flowing;
    body.cached=false;
    return selected;
  }
  const motion=animate(b,{player,id,rank,cadence,cloak,flutter,reduced:parts.reduced,controls:material.userData});
  let gazer=null;
  function setGazer(enabled){
    if(!player)return false;
    if(enabled&&!gazer)gazer=attachDuelGazer(head,{eco:parts.eco});
    gazer?.set(Boolean(enabled));return true;
  }
  root.setDuelGazer=setGazer;
  if(player&&readDuelGazer())setGazer(true);
  function setEquipment(value){
    const next=equipmentProfile(value)?.id;
    if(!next)return false;
    if(equipment===next)return true;
    const previous=equipment;
    equipment=next;b.equipment=next;
    // The animation and all eight device bones change sides together.
    // The other 56 bind matrices remain untouched, including both hands.
    if(b.side!==-1){
      b.side=-1;
      b.limbs[0].forearm.add(bracer);
      bracer.position.x=-.087;
      bracer.userData.origin.copy(b.limbs[0].forearm.userData.origin).add(new T.Vector3(-.087,-.137,0));
      b.wing.userData.origin.copy(bracer.userData.origin).add(new T.Vector3(-.073,.018,0));
      for(const bay of bays)bay.userData.origin.copy(b.wing.userData.origin);
      deck.position.x=.151;
      deck.userData.origin.copy(bracer.userData.origin).add(new T.Vector3(.151,.013,0));
      for(const bone of [bracer,b.wing,...bays,deck]){
        const p=bone.userData.origin;
        rig.boneInverses[bone.userData.index].makeTranslation(-p.x,-p.y,-p.z);
      }
    }
    palette.equipmentSide=b.side;palette.starSide=1;palette.stars=next==='kingdom';
    const levels=surfaces.map((mesh,level)=>mesh&&[level,mesh.visible]);
    equipmentSurfaces.set(previous,surfaces.slice());
    for(const mesh of surfaces)if(mesh)mesh.visible=false;
    surfaces.length=0;
    const cached=equipmentSurfaces.get(next);
    if(cached)for(let i=0;i<cached.length;i++)surfaces[i]=cached[i];
    // Keep previously worn meshes hidden in the actor. Whole-scene cleanup
    // then sees their GPU buffers even after a later accessory is selected.
    for(const item of levels)if(item){const [level,visible]=item;surface(level).visible=visible;}
    body.cached=false;
    return true;
  }
  return {root,body,player,shade,surface,surfaces,solo,cloth,flowing,material,bays,deck,console:bracer,
    ankles:limbs.map(l=>l.ankle),leftWrist:limbs[0].wrist,
    get equipment(){return equipment;},setEquipment,setGazer,
    get equipmentWrist(){return limbs[b.side===1?1:0].wrist;},
    starWrist:limbs[1].wrist,
    get freeHand(){return limbs[b.side===1?0:1].wrist;},...motion};
}
