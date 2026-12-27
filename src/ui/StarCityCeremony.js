import * as T from 'three';

const finishes={
  classic:[0x63293d,0xe4a452,0xffe6a1],
  'tribute-investment':[0x873215,0xffbb39,0xffbd3d],
  'ritual-balance':[0x125852,0x68cead,0x66ffbf],
  'three-dragons':[0x25399b,0x76adf7,0x8ddfff]
};

function gloveModel(g,stars){
  const group=new T.Group();
  const mat=(color,metalness=.1)=>new T.MeshStandardMaterial({color,metalness,roughness:.36});
  const base=mat(0x63293d), dark=mat(0x221f34),empty=mat(0x534659), brass=mat(0xe4a452,.48);
  const gleam=new T.MeshBasicMaterial({color:0xffe6a1,toneMapped:false});
  function add(shape,m,x,y,z,w,h,d){
    const part=new T.Mesh(g[shape],m);
    part.position.set(x,y,z);part.scale.set(w,h,d);group.add(part);
    return part;
  }
  add('orb',base,0,.37,0,.63,.79,.27);
  add('box',dark,0,-.54,0,1.22,1.05,.46);
  for(const sign of [-1,1]){
    add('box',brass,0,-.54+sign*.53,0,1.31,.12,.58);
    add('box',brass,sign*.59,-.54,.22,.07,.99,.14);
    for(const dy of [-.29,0,.29])add('orb',gleam,sign*.59,-.54+dy,.31,.033,.033,.022);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.291,h=[.61,.71,.67,.5][i];
    add('orb',base,x,.94,0,.151,h,.19);
    add('box',brass,x,1.117,.05,.255,.096,.314);
    add('orb',dark,x,1.33,.034,.137,h*.47,.152);
  }
  add('orb',base,-.625,.4,0,.22,.47,.19).rotation.z=.62;
  add('box',brass,0,.415,.239,.79,.73,.11).rotation.z=.785;
  add('box',mat(0x132745),0,.415,.3,.68,.64,.12).rotation.z=.785;
  const insignia=new T.MeshBasicMaterial({toneMapped:false});
  const emblems=[];
  function emblem(shape,name,x,y,w,h,angle=0) {
    const m=add(shape,insignia,x,.43+y,.402,w,h,.064);
    m.rotation.z=angle;
    m.name=name;
    emblems.push(m);
  }
  emblem('star','classic',0,0,.339,.339);
  emblem('box','tribute-investment',0,-.116,.371,.086);
  for(const s of [-1,0,1]){
    emblem('box','tribute-investment',s*.137,.015,.083,s?.185:.29,-s*.44);
    emblem('orb','tribute-investment',s*.19,s?.119:.19,.048,.048);
    emblem('box','three-dragons',s*.12,s?-.082:.121,.141,.141,Math.PI/4);
  }
  emblem('seal','ritual-balance',0,0,1,1);
  emblem('box','ritual-balance',0,0,.146,.146,.785);
  const slots=[];
  for(let i=0;i<10;i++){
    const x=(i%5-2)*.214,y=i>=5?-.728:-.352;
    add('orb',brass,x,y,.245,.111,.123,.064);
    add('orb',dark,x,y,.275,.102,.107,.049);
    const slot=add('star',i<stars?gleam:empty,x,y,.338,.095,.095,.22);
    slots.push({slot,x,y});
  }
  const wearable=group.clone();
  const copies=wearable.children.filter(m=>m.name);
  let equipped;
  function equip(key='classic'){
    if(equipped===key)return;
    if(!Object.hasOwn(finishes,key))key='classic';
    const [leather,edge,stone]=finishes[key];
    base.color.setHex(leather);
    brass.color.setHex(edge);
    insignia.color.setHex(stone);
    emblems.forEach((m,i)=>{copies[i].visible=m.visible=m.name===key;});
    equipped=key;
  }
  return {glove:group,wearable,equip,slots};
}

function trophy(star) {
  const group=new T.Group();
  const metal=new T.MeshStandardMaterial({color:0xffae38,roughness:.22,metalness:.59,side:T.DoubleSide});
  const profile=[[0,-1.08],[.68,-1.08],[.68,-.93],[.44,-.91],[.41,-.82],[.14,-.69],[.09,-.25],
    [.19,-.12],[.19,-.02],[.3,.05],[.6,.38],[.73,.8],[.74,1.05],[.78,1.12],[.71,1.14],[.67,.8],[.5,.4],[0,.14]];
  group.add(new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),metal));
  const handle=new T.TorusGeometry(.35,.063,8,36);
  for(const s of [-1,1]) {
    const m=new T.Mesh(handle,metal);
    m.position.set(s*.609,.584,0);
    group.add(m);
  }
  const enamel=new T.MeshStandardMaterial({color:0x172b56,metalness:.45,roughness:.27});
  const band=new T.Mesh(new T.CylinderGeometry(.684,.684,.095,48),enamel);
  band.position.y=-1;
  const seal=new T.Mesh(new T.CylinderGeometry(.368,.368,.104,48),enamel);
  seal.position.set(0,.655,.792);
  seal.rotation.x=Math.PI/2-.28;
  const trim=new T.Mesh(new T.TorusGeometry(.36,.026,8,48),metal);
  trim.position.set(0,.64,.842);
  trim.rotation.x=-.28;
  group.add(band,seal,trim);
  const medal=new T.Mesh(star,new T.MeshBasicMaterial({color:0xfff2ae,toneMapped:false}));
  medal.position.set(0,.627,.872);
  medal.rotation.x=-.26;
  medal.scale.set(.292,.292,.26);
  group.add(medal);
  return group;
}

// Keep the award clear of the captions and the letterbox on narrow screens.
export function awardShot(eye,aim,aspect,progress) {
  const narrow=aspect<.84;
  const distance=narrow?Math.max(6.1,2.34/aspect):6.19-.54*progress;
  const offset=aspect<1.17?0:Math.min(4.2,aspect*2.83-2.1);
  const drop=narrow?.91:.18;
  eye.set(-offset,64-drop,distance);
  aim.set(-offset,64-drop,0);
}

export function createCeremony(g,state,scene) {
  const {glove,wearable,slots,equip}=gloveModel({...g,seal:new T.TorusGeometry(.223,.033,8,38)},state.stars);
  const cup=trophy(g.star);
  const sparks=new T.InstancedMesh(g.star,new T.MeshBasicMaterial({color:0xffdb82,toneMapped:false}),48);
  const spark=new T.Object3D();
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparks.frustumCulled=false;
  scene.add(glove,cup,sparks);
  glove.position.y=64;
  sparks.position.y=64;
  let previous=false;
  function update(view,focus,t,elapsed,reduced,eye,aim,aspect) {
    equip(state.finish);
    const film=view==='film'&&!!focus;
    const active=view==='glove'||(film&&(reduced||elapsed>=2.1));
    cup.visible=active&&film&&focus.index===7;
    glove.visible=active&&!cup.visible;
    sparks.visible=active&&film&&!reduced;
    if(!active&&!previous)return false;
    previous=active;
    const age=film&&!reduced?elapsed-2.1:5;
    const p=T.MathUtils.smoothstep(age,0,4.6);
    if(active)awardShot(eye,aim,aspect,p);
    const face=Math.atan2(eye.x,eye.z);
    glove.rotation.set(-.088,face+Math.sin(t*.9)*(film?.14:.29),-.06);
    cup.position.y=64.27-.62*(1-T.MathUtils.smoothstep(age,0,2.8));
    cup.rotation.y=face+Math.sin(t*.7)*.23;
    const gain=film&&focus.index<6?state.lastGain||0:0;
    for(let i=0;i<slots.length;i++){
      const {slot,x,y}=slots[i];
      const order=i-(state.stars-gain);
      const incoming=order>=0&&order<gain;
      const phase=incoming?T.MathUtils.smoothstep(age-.58*order,.25,2.5):1;
      const lift=1-phase;
      const size=1+1.9*lift;
      slot.position.set(x*phase+(order===0?-.59:.59)*lift,
        y+lift*(1.39-y)+.26*Math.sin(phase*Math.PI),.338+.29*lift+.37*Math.sin(phase*Math.PI));
      slot.rotation.z=lift*Math.PI*2;
      slot.rotation.y=.42*Math.sin(phase*Math.PI*2);
      slot.scale.set(.095*size,.095*size,.22*size);
    }
    if(sparks.visible){
      for(let i=0;i<sparks.count;i++){
        const a=i*2.39996,u=(age*.41+i*.127)%1;
        const radius=(.74+i%4*.125)*(.75+.4*u);
        spark.position.set(Math.sin(a)*radius,-1.1+3.1*u,Math.cos(a)*radius);
        spark.rotation.set(0,age*3+i,age*.4+i);
        spark.scale.setScalar((.021+.012*(i%3))*Math.sin(u*Math.PI));
        spark.updateMatrix();
        sparks.setMatrixAt(i,spark.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    return active;
  }
  return {wearable,glove,cup,slots,update};
}
