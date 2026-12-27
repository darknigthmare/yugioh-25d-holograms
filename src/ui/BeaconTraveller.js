import * as T from 'three';

// Cut a single pleated cape. Keep the lining and two woven gold bands in
// the same mesh so the number of draw calls stays independent of pleat count.
function cape() {
  const mesh = new T.PlaneGeometry(1,1,28,30);
  const pos=mesh.attributes.position;
  const colors=[];
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i)*2, v=.5-pos.getY(i);
    const hem=1-.12*u*u+.035*Math.cos(3*Math.PI*u);
    pos.setXYZ(i,u*(.31+.17*v),-1.11*v*hem,
      -.09-.205*v+.18*u*u+.055*Math.cos(5*Math.PI*u)*(.4+.6*v));
    const thread = i%29===1 || i%29===27 || Math.floor(i/29)===28 || Math.floor(i/29)===26;
    colors.push(...(thread?[0.9,.45,.12]:[0,0,0]));
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh.computeVertexNormals();
  return mesh;
}

export function createTravellerParts() {
  return {
    shade:new T.PlaneGeometry(1.47,1.08).rotateX(-Math.PI/2),
    contact:new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;
        void main(){gl_FragColor=vec4(.02,.015,.045,.58*(1.-smoothstep(.035,.49,length(vUv-.5))));}`
    }),
    cloak:cape(),orb:new T.SphereGeometry(1,14,10),tube:new T.CylinderGeometry(.76,1,1,10),
    cone:new T.ConeGeometry(1,1,10),block:new T.BoxGeometry(),
    dark:new T.MeshStandardMaterial({color:0x151d3b,roughness:.7}),
    gold:new T.MeshStandardMaterial({color:0xf7b655,roughness:.31,metalness:.4}),
    shine:new T.MeshBasicMaterial({color:0x9affff,toneMapped:false})
  };
}

// Joint pivots at the hips, knees, shoulders and elbows. Clothing is shared
// by anonymous projections of the existing duelists, with no card artwork.
export function traveller(player, tint, parts, rank=0) {
  const root = new T.Group(), body = new T.Group();
  const shade=new T.Mesh(parts.shade,parts.contact);
  shade.position.y=.008;
  root.add(body,shade);
  const gold = parts.gold, navy = parts.dark;
  const fabric = new T.MeshStandardMaterial({ color:tint, roughness:.74, flatShading:true });
  function add(owner, geometry, material, x,y,z, w,h,d, tilt=0,roll=0) {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z); m.scale.set(w,h,d); m.rotation.set(tilt,0,roll);
    m.castShadow=true;
    owner.add(m);
    return m;
  }
  function joint(parent,x,y,z) {
    const group = new T.Group();
    group.position.set(x,y,z); parent.add(group);
    return group;
  }
  const {tube,orb,cone,block,shine}=parts;
  const head = joint(body,0,1.58,0);
  head.name='head';
  add(head,orb,navy,0,.115,.014,.19,.211,.19);
  add(head,orb,fabric,0,.155,-.045,.223,.275,.21);
  add(head,cone,fabric,0,.318,-.055,.186,.235,.164,-.46);
  add(head,orb,gold,0,.147,.122,.201,.105,.094);
  add(head,orb,navy,0,.14,.132,.193,.085,.099);
  add(head,block,gold,0,.239,.167,.089,.089,.042,0,.78);
  const eyes=[-1,1].map(s=>{
    const eye=add(head,orb,shine,s*.077,.147,.225,.046,.017,.012);
    eye.rotation.y=.27*s;
    eye.name='visor';
    eye.castShadow=false;
    return eye;
  });
  const voice=add(head,block,shine,0,.041,.197,.066,.007,.015);
  voice.castShadow=false;
  add(body,tube,fabric,0,1.16,0,.315,.62,.207,Math.PI);
  add(body,tube,navy,0,.90,0,.3,.28,.234);
  add(body,tube,gold,0,1.02,0,.263,.077,.21);
  add(body,block,gold,0,1.22,.195,.13,.13,.03,0,.78);
  add(body,tube,fabric,0,1.475,0,.343,.174,.26);
  add(body,tube,gold,0,1.4,0,.342,.038,.257);
  add(body,block,navy,0,1.22,.209,.081,.081,.03,0,.78);
  for(const s of [-1,1]) {
    add(body,block,gold,s*.14,1.32,.19,.022,.31,.023,0,-s*.86);
    add(body,block,gold,s*.147,1.142,.158,.018,.287,.025,0,-s*.71);
  }
  if(rank===1) {
    for(const dir of [-1,1]) add(head,cone,gold,dir*.15,.35,-.054,.075,.32,.076,-.8,-dir*.28);
    add(head,block,navy,0,.011,.183,.21,.062,.1,.33);
  }
  if(rank===2) {
    add(head,tube,gold,0,.236,-.03,.38,.045,.36);
    add(head,cone,fabric,0,.38,-.04,.4,.32,.36);
  }
  if(rank===3) {
    for(let i=-2;i<=2;i++) add(head,cone,gold,i*.074,.31,.093,.052,.34-.036*Math.abs(i),.05,-.38,-i*.18);
    add(body,block,shine,0,1.22,.21,.067,.067,.03,0,.78);
  }
  const cloak = joint(body,0,1.46,-.135);
  const drape=parts.cloak.clone(), weave=drape.attributes.color;
  const thread=fabric.color;
  for(let i=0;i<weave.count;i++) if(weave.getX(i)===0) weave.setXYZ(i,thread.r,thread.g,thread.b);
  add(cloak,drape,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88}),0,0,0,1,1,1);
  for (const [dy,size] of [[-.36,.23],[-.61,.086]]) {
    add(cloak,block,gold,0,dy,-.188+.16*dy,size,size,.05,.16,.785);
    add(cloak,block,navy,0,dy,-.209+.16*dy,size*.68,size*.68,.05,.16,.785);
  }
  const limbs=[-1,1].map(s=>{
    const leg=joint(body,s*.132,.893,0), shin=joint(leg,0,-.415,0);
    add(leg,tube,navy,0,-.207,0,.105,.425,.116,Math.PI);
    add(shin,tube,navy,0,-.19,0,.098,.39,.11,Math.PI);
    add(shin,tube,gold,0,-.155,0,.105,.034,.112);
    const ankle=joint(shin,0,-.392,0);
    ankle.name='ankle';
    add(ankle,orb,navy,0,-.014,.045,.112,.079,.17);
    add(ankle,block,gold,0,-.055,.052,.172,.028,.23);
    const arm=joint(body,s*.302,1.389,0), forearm=joint(arm,0,-.312,0);
    add(arm,orb,fabric,s*.023,-.043,0,.159,.18,.176);
    add(arm,tube,navy,0,-.17,0,.111,.31,.117,Math.PI);
    add(arm,tube,gold,s*.027,-.121,0,.165,.04,.16);
    add(forearm,tube,fabric,0,-.114,0,.109,.266,.117);
    add(forearm,tube,gold,0,-.226,0,.112,.054,.116);
    const wrist=joint(forearm,0,-.259,0);
    wrist.name='wrist';
    add(wrist,orb,navy,0,-.047,0,.077,.104,.09);
    add(wrist,orb,navy,-s*.059,-.025,.046,.04,.054,.04);
    if (s===-1) add(forearm,block,shine,-.103,-.126,0,.045,.131,.341,-.34);
    return {leg,shin,ankle,arm,forearm,wrist,s};
  });
  const tilt=[.22,-.29,.34,-.16][rank]??0;
  const elbow=[1.49,.18,.61,1.74][rank]??.69;
  // Idle turns and wrist checks take place between conversations. All
  // motion is evaluated on the caller's clock, including reduced motion.
  return {root,leftWrist:limbs[0].wrist,update(t,walk,gesture,greeting=0) {
    const breath=Math.sin(t*2.6);
    const glance=player||gesture||greeting||walk.weight>.1 ? 0 : T.MathUtils.smoothstep(Math.sin(t*.85+rank),.48,.91);
    const beat=gesture ? .5+.5*Math.sin(t*3.4) : 0;
    const blink=T.MathUtils.smoothstep(Math.cos(1.71*t+rank*.9+1),.986,.999);
    eyes.forEach((eye,i)=>{
      eye.scale.y=(.015+beat*.01)*(1-.9*blink);
      eye.rotation.z=(i*2-1)*(gesture?tilt:.05);
    });
    voice.visible=!!gesture;
    voice.scale.y=.008+.021*Math.abs(Math.sin(t*11));
    const stride=Math.sin(walk.phase)*walk.weight;
    body.position.x=.035*stride;
    body.position.y=.008*breath+.055*Math.abs(stride);
    body.rotation.y=.096*stride;
    cloak.rotation.x=.1+.29*walk.weight+.045*Math.sin(t*3);
    cloak.rotation.z=-.064*stride+.024*Math.sin(t*2.1);
    head.rotation.x=(gesture ? .08*Math.sin(t*5):.36*glance)+.033*breath;
    head.rotation.y=(player ? .04 : .12)*Math.sin(t*1.6)+.41*glance;
    head.rotation.z=gesture?tilt*.38:0;
    body.rotation.x=rank===3?.24*greeting:0;
    head.rotation.x+=greeting*(rank===3?.18:-.12);
    for(const {leg,shin,ankle,arm,forearm,wrist,s} of limbs) {
      const swing=stride*s;
      leg.rotation.x=.53*swing-.08*walk.weight;
      shin.rotation.x=.62*Math.max(0,Math.cos(walk.phase)*s)*walk.weight;
      ankle.rotation.x=-leg.rotation.x-.54*shin.rotation.x;
      // Salute, invitation, explanation and hand on heart.
      const talking=gesture && s===1;
      const reading=s===-1?glance:0;
      arm.rotation.z=s*(.22+.04*breath+(talking&&rank===1 ? .37 : 0));
      arm.rotation.x=-.44*swing-.52*reading-(talking ? .47+.52*beat:0);
      arm.rotation.y=talking&&rank===3?-.7:.27*reading;
      forearm.rotation.x=-(s===-1&&!player ? .91 : .23)-.46*reading;
      forearm.rotation.z=0;
      if(talking) {
        forearm.rotation.x-=elbow;
        forearm.rotation.z=rank===3?-.86:.31*Math.sin(t*4);
      }
      wrist.rotation.z=s*(.1+.36*reading)+(talking ? .38*Math.sin(t*4) : 0);
      if(greeting&&s===1) {
        arm.rotation.z+=greeting*(rank===1?.93:.31);
        arm.rotation.x-=greeting*(rank===2?1.18:.79);
        forearm.rotation.x-=elbow*greeting;
        forearm.rotation.z+=greeting*(rank===3?-.79:.31*Math.sin(t*6));
        wrist.rotation.z+=.43*greeting*Math.sin(t*8);
      }
    }
  }};
}
