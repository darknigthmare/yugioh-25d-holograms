import * as T from 'three';

const panels=28, rows=24, border=[.96,.5,.12];
// Gold piping follows the pleats and the two long tails of the coat.
// The border uses the same vertices as the cloth, so it cannot detach.
function cape() {
  const mesh=new T.PlaneGeometry(1,1,panels,rows);
  const pos=mesh.attributes.position;
  const colors=[];
  // Concentrate rows of vertices along the woven V and double hem.
  const y=[0,.043,.09,.14,.196,.24,.286,.31,.327,.342,.36,.407,.466,
    .534,.602,.672,.738,.797,.844,.88,.908,.929,.962,.982,1];
  for(let i=0;i<pos.count;i++) {
    const col=i%(panels+1),row=Math.floor(i/(panels+1));
    const u=pos.getX(i)*2;
    const abs=Math.abs(u),ridge=Math.cos(5*Math.PI*u);
    const v=y[row]-.128*abs*Math.max(0,1-Math.abs(row-8)/8);
    const hem=1-.13*u*u+.035*ridge-.19*Math.max(0,1-abs*3.2);
    pos.setXYZ(i,u*(.31+.183*v),-1.144*v*hem,
      -.09-.205*v+.159*u*u+.056*ridge*(.37+.63*v));
    const seam=col===1||col===panels-1||row===rows-1||row===rows-3;
    colors.push(...(seam||row===7?border:row===9?[.38,.63,.89]:[0,0,0]));
  }
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mesh.computeVertexNormals();
  return mesh;
}

// Only the nearby garment has individual wind ripples. Use the supplied
// clock rather than accumulating simulation steps in pause or reduced motion.
function tailor(pattern,thread,trim,gem) {
  const drape=pattern.clone(), weave=drape.attributes.color;
  const pos=drape.attributes.position;
  const source=pattern.attributes.position;
  pos.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<weave.count;i++) {
    if(weave.getX(i)!==0){
      const lining=weave.getZ(i)>.5?gem:trim;
      weave.setXYZ(i,lining.r,lining.g,lining.b);
      continue;
    }
    const u=Math.abs(source.getX(i)),v=Math.floor(i/(panels+1))/rows;
    const dye=(u>.29?.6:1)*(.46+v*.54);
    weave.setXYZ(i,thread.r*dye,thread.g*dye,thread.b*dye);
  }
  const cloth=new T.Mesh(drape,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88}));
  Object.assign(cloth.userData,{thread,braid:trim,enamel:gem});
  cloth.name='Pleated mantle';
  cloth.castShadow=true;
  let previousT,previousSpeed;
  return {cloth, flutter(t,speed){
    if(!cloth.visible||previousT===t&&previousSpeed===speed)return;
    previousT=t;previousSpeed=speed;
    for(let j=1;j<=rows;j++){
      const v=j/rows,weight=v*v;
      const phase=t*2.7-5.8*v;
      const sway=weight*(.013+.041*speed)*Math.sin(phase);
      const breeze=weight*(.032+.06*speed);
      const rise=breeze*Math.sin(phase+2);
      const curl=breeze*Math.cos(phase);
      for(let k=0;k<=panels;k++){
        const i=j*(panels+1)+k;
        const x=source.getX(i);
        pos.setXYZ(i,x+sway,source.getY(i)+rise*(.42-x),source.getZ(i)+curl+rise*x);
      }
    }
    pos.needsUpdate=true;
    drape.computeVertexNormals();
  }};
}

export function createTravellerParts() {
  return {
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
    cloak:cape(),orb:new T.SphereGeometry(1,12,8),tube:new T.CylinderGeometry(.76,1,1,8),
    cone:new T.ConeGeometry(1,1,10),block:new T.BoxGeometry(),
    dark:new T.MeshStandardMaterial({color:0x151d3b,roughness:.7}),
    gold:new T.MeshStandardMaterial({color:0xf7b655,roughness:.31,metalness:.4}),
    steel:new T.MeshStandardMaterial({color:0xabc4de,roughness:.3,metalness:.4}),
    jewel:new T.MeshBasicMaterial({color:0x30cee9,toneMapped:false}),
    shine:new T.MeshBasicMaterial({color:0x9affff,toneMapped:false})
  };
}

// Alternate full dress, short jackets and long coats within each group.
// The steel, enamel and lining carry the accent under both campaign lights.
//   metal      enamel     lining     cape    build   height  speech cadence
const wardrobe=[
  [0xf8c66c,0x74edff,0x0c3856, .75,.94,1.00,1.02],
  [0xffb98a,0xffed96,0x662347, .88,.92, .96,1.24],
  [0xc1ebff,0x85eacf,0x174757,1.02,.93,1.02, .87],
  [0xf0af5c,0xff8566,0x773632, .86,1.08,1.04, .92],
  [0xffe6a3,0xa6dbff,0x2a305e, .74,.97,1.02,1.10],
  [0xe8c584,0xadffad,0x154e52,1.05,.95, .98,1.17],
  [0xc4e4ff,0xffba57,0x19304b, .65,1.04,1.05,1.31],
  [0xffc550,0xfd4568,0x762243,1.08,1.07,1.07, .79],
  [0xffd489,0x76e7ed,0x243b62, .68,1.03,1.01,1.08],
  [0xee905d,0xff9f3b,0x453340, .75,1.08, .98, .83],
  [0xbbe8cf,0xffaeec,0x16665e,1.03,.96,1.00,1.22],
  [0xcfd4ff,0x78edff,0x342152, .93,.95,1.05, .96],
  [0xf8bf5c,0x58eeff,0x182755,1.00,1.00,1.00,1.00]
];

// Joint pivots at the hips, knees, shoulders and elbows. Clothing is shared
// by anonymous projections of the existing duelists, with no card artwork.
export function traveller(player, tint, parts, rank=0, index=rank) {
  const root = new T.Group(), body = new T.Group();
  const shade=new T.Mesh(parts.shade,parts.contact);
  shade.position.y=.008;
  root.add(body,shade);
  const style=player?12:index;
  const [alloy,enamel,clothColor,length,width,height,cadence]=wardrobe[style]??wardrobe[0];
  const navy=parts.dark;
  const gold=parts.gold.clone();
  const jewel=parts.jewel.clone();
  gold.color.setHex(alloy);
  jewel.color.setHex(enamel);
  body.scale.set(width,height,width);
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
  const lining=new T.MeshStandardMaterial({color:clothColor,roughness:.7});
  const steel=parts.steel;
  const detail=m=>{m.userData.detail=true;return m;};
  const torso=joint(body,0,.974,0);
  const head=joint(torso,0,.606,0);
  head.name='head';
  // A continuous, shaded helmet under the brow guard. The inset cheeks
  // leave the visor readable even while the head turns in dialogue.
  add(head,orb,navy,0,.115,.014,.187,.212,.189).userData.cut='underlay';
  add(head,orb,fabric,0,.169,-.045,.217,.254,.215).userData.cut='helmet';
  add(head,orb,gold,0,.15,.113,.202,.107,.099).userData.cut='underlay';
  add(head,orb,navy,0,.143,.126,.195,.093,.104).userData.cut='underlay';
  add(head,block,gold,0,.247,.165,.078,.078,.039,0,.785);
  detail(add(head,block,jewel,0,.247,.188,.046,.046,.015,0,.785));
  for(const s of [-1,1]){
    detail(add(head,block,lining,s*.086,.165,-.242,.168,.042,.016,.03,-s*.25)).rotation.y=-s*.41;
    detail(add(head,block,gold,s*.086,.154,-.248,.166,.012,.014,.03,-s*.25)).rotation.y=-s*.41;
    add(head,block,lining,s*.158,.074,.129,.054,.12,.061,.16,-s*.49);
    detail(add(head,block,gold,s*.159,.063,.161,.014,.112,.016,.16,-s*.49));
    add(head,tube,gold,s*.211,.118,.008,.075,.026,.076,0,s*Math.PI/2);
    detail(add(head,tube,navy,s*.23,.118,.008,.059,.022,.059,0,s*Math.PI/2));
    detail(add(head,block,shine,s*.248,.118,.008,.014,.05,.024,.37));
    detail(add(head,block,lining,s*.097,.224,.183,.156,.023,.045,-.09,-s*.14));
    detail(add(head,block,gold,s*.089,.241,.179,.146,.012,.022,0,-s*.14));
  }
  detail(add(head,block,jewel,0,.175,-.264,.043,.043,.013,0,.785));
  const eyes=[-1,1].map(s=>{
    const eye=add(head,orb,shine,s*.077,.147,.227,.046,.017,.012);
    eye.rotation.y=.27*s;
    eye.name='visor';
    eye.castShadow=false;
    return eye;
  });
  const voice=add(head,block,shine,0,.041,.197,.066,.007,.015);
  voice.name='Speech light';
  voice.castShadow=false;
  // Midline fasteners are sewn onto overlapping lapels. The alternate
  // jackets share their shoulder pivots so either hand can gesture.
  const ceremonial=style===3||style===7||style===11;
  const officer=style===4||style===6||style===8;
  const draped=style===5||style===10||style===2;
  const trim=ceremonial?gold:steel;
  add(body,tube,lining,0,1.214,0,.285,.557,.193,Math.PI);
  add(body,tube,navy,0,.93,0,.264,.217,.2);
  add(body,tube,gold,0,.983,0,.266,.076,.218);
  add(body,tube,navy,0,.985,0,.274,.05,.224);
  add(body,block,gold,0,.982,.205,.117,.086,.036);
  detail(add(body,block,jewel,0,.982,.231,.067,.039,.021));
  add(body,tube,navy,0,1.493,0,.29,.135,.244);
  add(body,tube,gold,0,1.534,0,.259,.022,.22);
  add(body,tube,ceremonial?lining:fabric,0,1.417,0,.347,.117,.248);
  add(body,tube,gold,0,1.374,0,.337,.028,.25);
  for(const s of [-1,1]){
    const lapel=officer?.31:ceremonial?1.06:.86;
    const tail=draped?.364:ceremonial?.276:.204;
    const front=officer?lining:fabric;
    const breast=add(body,block,front,s*.168,1.214,.113,.164,.366,.084,.093,-s*.07);
    breast.rotation.y=s*.36;
    breast.userData.cut='panel';
    add(body,block,navy,s*.136,1.285,.208,.064,.272,.032,0,-s*lapel);
    add(body,block,gold,s*.104,1.336,.229,.025,.253,.023,0,-s*lapel);
    detail(add(body,block,trim,s*.174,1.167,.188,.014,.226,.025,0,-s*.53));
    detail(add(body,block,steel,s*.134,1.154,.192,.013,.206,.019,0,-s*.53));
    add(body,block,front,s*.212,.953-.5*tail,.073,.118,tail,.149,.11,s*.156).userData.cut='panel';
    detail(add(body,block,gold,s*.225,.982-tail,.147,.117,.016,.019,0,s*.156));
    if(ceremonial||draped) {
      for(let j=0;j<3;j++){
        const angle=.29+j*.19;
        detail(add(body,block,j%2?jewel:gold,s*(.092+.048*j),1.21+j*.032,.224,.029,.147,.017,0,-s*angle));
      }
    }else{
      for(let i=0;i<3;i++)detail(add(body,block,gold,s*.048,1.07+i*.051,.194,.015,.017,.019,0,.785));
    }
  }
  if(officer){
    add(body,block,fabric,.003,1.209,.227,.072,.512,.022,0,-.927);
    detail(add(body,block,trim,.044,1.194,.247,.018,.438,.013,0,-.927));
  }
  if(ceremonial||draped){
    add(body,block,lining,0,.813,.206,.136,.261,.027,.123);
    detail(add(body,block,gold,0,.716,.205,.122,.122,.027,.17,.785));
    detail(add(body,block,navy,0,.716,.223,.083,.083,.017,.17,.785));
    detail(add(body,block,jewel,0,.716,.236,.043,.043,.012,.17,.785));
  }
  const brooch=joint(body,0,1.254,.255);
  brooch.name='Tournament brooch';
  const bevel=ceremonial?.171:.144;
  const setting=officer?0:.785;
  add(brooch,block,gold,0,0,0,bevel,bevel,.036,0,setting);
  add(brooch,block,navy,0,0,.021,bevel*.76,bevel*.76,.026,0,setting);
  const gem=detail(add(brooch,block,jewel,0,0,.046,.071,.071,.039,.25,.785));
  gem.name='Enamel';
  gem.rotation.y=.3;
  const facet=detail(add(brooch,block,shine,-.017,.017,.078,.028,.009,.009,.25,.78));
  facet.rotation.y=.3;
  for(const s of [-1,1]){
    detail(add(brooch,block,trim,s*.072,0,.034,.023,.023,.017,0,.785));
    detail(add(brooch,block,trim,0,s*.072,.034,.023,.023,.017,0,.785));
  }
  // Distinct silhouettes on the same articulated helmet and shared meshes.
  // The ornamental pieces on the far side of the brim are close-up only.
  const sides=[-1,1];
  function crest(x,y,z,w,h,d,pitch,roll,material=gold) {
    return add(head,cone,material,x,y,z,w,h,d,pitch,roll);
  }
  function band(material,y,width,height,depth,z=-.024){
    return add(head,tube,material,0,y,z,width,height,depth);
  }
  if(style===12||style===0){
    // Backward-facing crest, narrow flutes along the crown.
    add(head,block,lining,0,.369,-.09,.083,.101,.295,.22);
    detail(add(head,block,gold,0,.419,-.091,.055,.021,.285,.22));
    if(player)crest(0,.394,-.176,.068,.361,.089,-.97,0);
    for(const s of sides){
      crest(s*.136,.288,-.172,.044,.293,.051,-1.11,-s*.13);
      detail(add(head,block,steel,s*.12,.301,-.146,.025,.165,.027,-1.08,-s*.19));
    }
  }else if(style===1){
    for(const s of sides){
      crest(s*.171,.338,-.06,.067,.335,.072,-.82,-s*.34);
      detail(crest(s*.167,.362,-.018,.046,.245,.052,-.8,-s*.28,lining));
    }
    add(head,block,lining,0,-.013,.152,.193,.054,.062,.36);
  }else if(style===2||style===8){
    const brim=style===8;
    band(gold,.269,.367,.037,.348);
    crest(0,.388,-.038,.386,brim?.166:.29,.357,0,0,brim?lining:fabric);
    band(lining,.308,.342,.051,.323);
    if(brim) {
      for(const s of sides){
        add(head,block,lining,s*.179,.346,.165,.398,.102,.061,0,s*.24).rotation.y=s*.52;
        detail(add(head,block,gold,s*.179,.395,.171,.398,.024,.064,0,s*.24)).rotation.y=s*.52;
      }
      add(head,block,gold,0,.326,.276,.103,.103,.023,0,.785);
      detail(add(head,block,jewel,0,.326,.291,.067,.067,.013,0,.785));
    }else{
      crest(0,.521,-.044,.081,.102,.083,0,0);
      for(const s of sides)detail(add(head,block,gold,s*.213,.167,.078,.017,.24,.018,0,s*.12));
    }
  }else if(style===3){
    band(gold,.282,.237,.059,.212);
    for(const s of sides){
      add(head,block,lining,s*.23,.165,-.035,.112,.419,.147,.06,-s*.16);
      for(let j=0;j<4;j++)detail(add(head,block,gold,s*(.196+j*.013),.061+j*.072,.049,.122,.024,.022,0,-s*.12));
      crest(s*.221,.39,-.034,.083,.156,.085,-.14,-s*.14);
    }
    crest(0,.352,.141,.073,.279,.09,-.18,0);
  }else if(style===4||style===7){
    const royal=style===7;
    // Sink each spoke into the helmet. Only the longer rays survive at distance.
    const n=royal?6:4;
    for(let i=-n;i<=n;i++){
      const a=i*(royal?.25:.31);
      const h=i%2?.182:royal?.265:.239;
      const r=.166+h*.5;
      const spoke=add(head,block,gold,r*Math.sin(a),.173+r*Math.cos(a),-.104,.039,h,.039,0,-a);
      if(i%2)detail(spoke);
      detail(add(head,block,jewel,.321*Math.sin(a),.173+.321*Math.cos(a),-.081,.024,h*.39,.01,0,-a));
    }
    band(lining,.284,.221,.103,.188);
    for(let i=-2;i<=2;i++) {
      crest(i*.074,.342,.079,.047,(royal?.32:.213)-.032*Math.abs(i),.05,-.38,-i*.18);
      detail(add(head,block,jewel,i*.074,.315,.113,.041,.041,.022,0,.785));
    }
  }else if(style===5||style===10){
    const garden=style===5;
    band(lining,.261,.209,.081,.191);
    for(const s of sides){
      for(let j=0;j<3;j++){
        const a=.33+j*.51;
        const span=garden?.34-j*.038:.23+j*.037;
        crest(s*(.087+j*.077),.321-j*.059,-.069,.074,span,.067,-.67,-s*a,j%2?gold:fabric);
        detail(add(head,block,jewel,s*(.083+j*.073),.319-j*.056,.036,.034,.054,.015,0,-s*a));
      }
      detail(add(head,block,gold,s*.223,.051,-.073,.017,.158,.016,.28));
      detail(add(head,block,jewel,s*.223,-.027,-.091,.043,.043,.039,0,.785));
    }
    if(!garden)crest(0,.464,-.056,.116,.22,.102,-.55,0);
  }else if(style===6){
    band(lining,.303,.276,.153,.243);
    band(gold,.359,.256,.025,.234);
    band(fabric,.391,.279,.055,.236);
    add(head,block,navy,0,.251,.151,.426,.028,.205,.117);
    add(head,block,gold,0,.316,.214,.1,.062,.023,0,.785);
    detail(add(head,block,jewel,0,.316,.231,.046,.046,.015,0,.785));
  }else if(style===9){
    band(steel,.286,.223,.126,.184);
    for(const s of sides){
      add(head,block,lining,s*.176,.078,.118,.089,.245,.144,.119,-s*.312);
      detail(add(head,block,gold,s*.167,.072,.191,.056,.183,.017,.119,-s*.312));
    }
    for(let i=-1;i<=1;i++){
      add(head,block,lining,.097*i,i?.333:.376,-.01,.047,.18,.342,-.045,-i*.17);
      detail(add(head,block,gold,.11*i,i?.423:.466,-.01,.047,.026,.342,-.045,-i*.17));
    }
  }else{
    // Alternating amethyst facets and platinum inlays.
    for(const s of sides){
      for(let j=0;j<3;j++){
        crest(s*(.18+.04*j),.298-j*.047,-.075,.064,.372-j*.04,.088,-.61,-s*(.45+j*.28),j===1?fabric:gold);
        detail(add(head,block,jewel,s*(.186+.04*j),.341-j*.052,.014,.024,.158,.02,-.41,-s*(.42+j*.23)));
      }
    }
    crest(0,.372,.128,.071,.271,.063,-.45,0);
  }
  const cloak=joint(body,0,1.46,-.135);
  cloak.scale.set(player?1:.95,length,1);
  const {cloth,flutter}=tailor(parts.cloak,ceremonial?lining.color:fabric.color,gold.color,jewel.color);
  cloak.add(cloth);
  // A rigid clasp at the nape, above the flexible section of the mantle.
  add(cloak,block,gold,0,-.134,-.166,.152,.152,.033,.12,.785);
  add(cloak,block,navy,0,-.134,-.188,.111,.111,.023,.12,.785);
  detail(add(cloak,block,jewel,0,-.134,-.207,.065,.065,.012,.12,.785));
  for(const s of [-1,1]){
    add(cloak,block,gold,s*.137,-.098,-.152,.174,.022,.022,0,s*.39);
    detail(add(cloak,block,steel,s*.151,-.128,-.149,.122,.014,.023,0,s*.39));
  }
  // Most measurements above are taken from the soles; reparent the
  // assembled coat at belt height before moving the upper body.
  for(const item of [...body.children]){
    if(item===torso)continue;
    item.position.y-=torso.position.y;
    torso.add(item);
  }
  const limbs=[-1,1].map(s=>{
    const leg=joint(body,s*.132,.893,0), shin=joint(leg,0,-.415,0);
    add(leg,tube,navy,0,-.207,0,.117,.425,.125,Math.PI);
    detail(add(leg,block,lining,s*.091,-.264,.033,.023,.186,.059));
    add(shin,tube,navy,0,-.19,0,.097,.39,.11,Math.PI);
    add(shin,tube,lining,0,-.172,0,.112,.288,.121,Math.PI);
    add(shin,tube,gold,0,-.129,0,.107,.024,.12);
    add(shin,block,steel,0,-.025,.105,.103,.119,.044,.193,.785);
    detail(add(shin,block,navy,0,-.025,.13,.073,.089,.023,.193,.785));
    detail(add(shin,block,gold,0,-.215,.103,.017,.132,.025,.083));
    const ankle=joint(shin,0,-.392,0);
    ankle.name='ankle';
    add(ankle,orb,navy,0,-.014,.045,.112,.079,.17).userData.cut='leather';
    add(ankle,block,navy,0,-.069,.052,.186,.036,.23).userData.cut='underlay';
    add(ankle,block,gold,0,-.042,.125,.177,.019,.138).userData.cut='underlay';
    const arm=joint(torso,s*.302,.415,0), forearm=joint(arm,0,-.312,0);
    add(arm,tube,navy,0,-.17,0,.111,.31,.117,Math.PI);
    add(arm,orb,officer?lining:fabric,s*.021,-.021,0,.148,.157,.157).userData.cut='leather';
    if(ceremonial||officer||player){
      for(let j=0;j<(ceremonial?3:2);j++){
        const w=.207-.031*j;
        detail(add(arm,block,j%2?lining:gold,s*(.064+j*.024),.083-.049*j,0,w,.054,.244,0,-s*.33));
        detail(add(arm,block,trim,s*(.094+j*.018),.099-.049*j,.129,w*.62,.018,.023,0,-s*.33));
      }
    }
    add(arm,tube,lining,s*.032,-.084,0,.147,.109,.154);
    add(arm,tube,gold,s*.032,-.127,0,.151,.032,.16);
    detail(add(arm,block,gold,s*.062,-.037,.139,.073,.073,.017,0,.785));
    detail(add(arm,block,jewel,s*.062,-.037,.15,.041,.041,.016,0,.785));
    detail(add(arm,tube,steel,0,-.252,0,.098,.032,.111));
    add(forearm,tube,navy,0,-.119,0,.11,.305,.114);
    add(forearm,tube,fabric,0,-.119,0,.114,.171,.122);
    add(forearm,tube,gold,0,-.221,0,.111,.032,.117);
    detail(add(forearm,tube,steel,0,-.058,0,.104,.024,.108));
    detail(add(forearm,block,navy,0,-.137,.101,.066,.118,.031,-.066));
    detail(add(forearm,block,shine,0,-.134,.124,.019,.079,.014,-.066));
    const wrist=joint(forearm,0,-.259,0);
    wrist.name='wrist';
    add(wrist,orb,navy,0,-.045,0,.076,.091,.089);
    add(wrist,orb,navy,-s*.059,-.025,.046,.04,.054,.04);
    detail(add(wrist,block,steel,s*.069,-.041,-.015,.026,.065,.099,-.22));
    const fingers=Array.from({length:4},(_,i)=>
      detail(add(wrist,block,navy,s*.013,-.118,(i-1.5)*.032,.053,.069,.029)));
    for(const finger of fingers)finger.name='Gloved finger';
    return {leg,shin,ankle,arm,forearm,wrist,fingers,s};
  });
  const side=player?1:-1;
  const bracer=joint(limbs[player?1:0].forearm,side*.084,-.116,0);
  bracer.name='Duel console';
  // Five recessed empty bays on linked segments. The hinge opens away
  // from the body, leaving the opposite hand free for the tournament glove.
  add(bracer,tube,steel,0,0,0,.127,.093,.122,0,side*Math.PI/2);
  add(bracer,block,navy,side*.081,0,.016,.162,.116,.13);
  const wing=joint(bracer,side*.094,0,.064);
  wing.name='Folding deck';
  add(wing,block,lining,side*.256,-.024,-.009,.524,.116,.057);
  add(wing,block,shine,side*.255,-.079,-.008,.51,.015,.063);
  for(let i=0;i<5;i++){
    const x=side*(.053+.102*i),y=.011*(i-2)**2;
    const slot=joint(wing,x,y,.015);
    slot.name='Vacant bay';
    slot.rotation.z=side*(i-2)*.116;
    detail(add(slot,block,steel,0,0,0,.096,.156,.046));
    detail(add(slot,block,navy,0,0,.026,.082,.137,.018));
    detail(add(slot,block,gold,0,-.051,.039,.055,.009,.009));
    detail(add(slot,block,shine,0,.093,.004,.046,.016,.032));
    detail(add(slot,block,gold,0,-.012,-.056,.081,.013,.012));
    detail(add(slot,block,jewel,0,.02,-.057,.029,.03,.015,0,.785));
  }
  const tilt=[.22,-.29,.34,-.16][rank]??0;
  const elbow=[1.49,.18,.61,1.74][rank]??.69;
  const {smoothstep}=T.MathUtils;
  // No wall clock or accumulated integrator. A pose is reproducible on
  // replays, reduced motion, hard cuts and the two campaign clocks.
  return {root,leftWrist:limbs[0].wrist,update(t,walk,gesture,greeting=0,duel=0) {
    const clock=t*cadence+.71*style;
    const breath=Math.sin(clock*2.39);
    const glance=player||gesture||greeting||walk.weight>.1 ? 0 : smoothstep(Math.sin(clock*.85),.48,.91);
    // Pause between phrases, then lead into the next gesture with the eyes.
    const phrase=gesture?smoothstep(Math.sin(clock*1.52+.33),-.91,-.17):0;
    const beat=gesture?.14+.86*phrase*(.5+.5*Math.sin(clock*3.86)):0;
    const voicePulse=.6+.26*Math.sin(clock*13.7)+.14*Math.sin(clock*22);
    // Both campaigns freeze NPCs at t=index in reduced motion. Leave
    // every visor open at those offsets, including the static portrait.
    const blink=smoothstep(Math.cos(1.71*clock-.33),.985,.999);
    const sway=Math.sin(clock*1.42);
    const focus=gesture?.008*sway:0;
    eyes.forEach((eye,i)=>{
      eye.scale.y=(.015+beat*.009)*(1-.9*blink);
      eye.position.x=(i*2-1)*.077+focus;
      eye.rotation.z=(i*2-1)*(gesture?tilt*(.53+.47*beat):.05);
    });
    voice.visible=!!gesture;
    voice.scale.set(.047+.038*beat,.005+.022*phrase*voicePulse,.015);
    const stride=Math.sin(walk.phase)*walk.weight;
    body.position.x=.035*stride+.017*sway*(1-walk.weight);
    body.position.y=.006*breath+.055*Math.abs(stride);
    body.rotation.y=.096*stride;
    const accent=gesture?beat:0;
    // The chest inclines from the waist. Both feet stay grounded on a bow.
    torso.rotation.y=.056*sway-.113*accent;
    torso.rotation.x=.019*breath+.062*accent+(rank===3?.24*greeting:0);
    torso.rotation.z=.018*sway+.025*accent;
    facet.scale.x=.026+.014*Math.sin(clock*2);
    flutter(t,walk.weight);
    const deploy=duel?(1-.23*(1-duel)):player?1-walk.weight*.8:.92+.08*glance;
    wing.rotation.z=side*(-1.01+deploy*1.1);
    wing.rotation.y=side*(player?.32:.17);
    bracer.rotation.x=player?.28:.65;
    cloak.rotation.x=.1+.29*walk.weight+.045*Math.sin(t*3)-.45*torso.rotation.x;
    cloak.rotation.z=-.064*stride+.024*Math.sin(t*2.1);
    head.rotation.x=(gesture?.062*phrase*Math.sin(clock*5.2):.36*glance)+.026*breath;
    head.rotation.y=(player?.04:.103)*Math.sin(clock*1.66)+.41*glance+.13*accent;
    head.rotation.z=gesture?tilt*(.24+.19*sway):.022*sway;
    head.rotation.x+=greeting*(rank===3?.18:-.12);
    for(const {leg,shin,ankle,arm,forearm,wrist,fingers,s} of limbs) {
      const swing=stride*s;
      leg.rotation.x=.53*swing-.08*walk.weight;
      shin.rotation.x=.62*Math.max(0,Math.cos(walk.phase)*s)*walk.weight;
      ankle.rotation.x=-leg.rotation.x-.54*shin.rotation.x;
      // Salute, invitation, explanation and hand on heart.
      const talking=gesture && s===1;
      const reading=s===-1?glance:0;
      const emphasis=talking?.32+.68*beat:0;
      arm.rotation.z=s*(.22+.04*breath+(talking&&rank===1 ? .23+.22*beat : 0));
      arm.rotation.x=-.44*swing-.52*reading-(talking ? .33+.61*beat:0);
      arm.rotation.y=talking&&rank===3?-.71:.27*reading;
      forearm.rotation.x=-(s===-1&&!player ? .91 : .23)-.46*reading+.042*breath;
      forearm.rotation.z=0;
      if(talking) {
        forearm.rotation.x-=elbow*(.69+.31*phrase);
        forearm.rotation.z=rank===3?-.78:.25*Math.sin(clock*3.2);
      }
      wrist.rotation.z=s*(.1+.36*reading)+(talking ? .33*Math.sin(clock*3.3) : 0);
      wrist.rotation.y=emphasis*(rank===3?.054:.47);
      if(greeting&&s===1) {
        arm.rotation.z+=greeting*(rank===1?.93:.31);
        arm.rotation.x-=greeting*(rank===2?1.18:.79);
        forearm.rotation.x-=elbow*greeting;
        forearm.rotation.z+=greeting*(rank===3?-.79:.31*Math.sin(t*6));
        wrist.rotation.z+=.43*greeting*Math.sin(t*8);
      }
      if(duel){
        const equipped=s===side;
        const d=duel*(.96+.04*Math.sin(t*3));
        arm.rotation.x-=(equipped?.55:.29)*d;
        arm.rotation.z+=s*(equipped?.154:.075)*d;
        forearm.rotation.x=T.MathUtils.lerp(forearm.rotation.x,equipped?-1.27:-.76,d);
        forearm.rotation.z-=s*(equipped?.18:.41)*d;
        wrist.rotation.y-=s*d*.18;
        head.rotation.x+=.057*d;
      }
      const open=s===1?Math.max(emphasis,greeting):0;
      for(let i=0;i<4;i++){
        const finger=fingers[i];
        finger.rotation.x=(i-1.5)*.11*open;
        finger.rotation.z=s*(-.46*(1-open)+i*.041);
        finger.scale.y=.068+open*(.043-.008*Math.abs(i-1));
        finger.position.y=-.095-finger.scale.y*.38;
      }
    }
  }};
}
