import * as T from 'three';
import { campaignSurfaces } from './CampaignSurfaces.js';
import { coastalTowns,gulls,cascade } from './BeaconIsles.js';
import { passages } from './BeaconPassages.js';
import { visibleBatches } from './StarArchitecture.js';
import { horizon,headlands,saltPatina } from './BeaconWeather.js';
import { paintCourts, rearOffset } from './BeaconCourts.js';
import { islandGarden } from './BeaconFoliage.js';
import { wharves,balustrade,passengerLanding } from './BeaconWharves.js';
import { ferry } from './BeaconFleet.js';
import { citySigns } from './StarCitySigns.js';
import { lanterns } from './StarWayfinding.js';
import { islands, bridges, radius, archives, posts } from '../content/BeaconStory.js';

const tau = Math.PI*2;
// Archive lenses can be seen from 1.15 m in the eye camera. All three
// share the same bevels, shoulders and engraved brass band. The colour of
// the core tells whether this archive has been read.
export function archiveLens(){
  const vertices=[],faces=[],normals=[],tints=[];
  const point=(k,r,y,twist)=>{
    const theta=k*tau/8+twist;
    return new T.Vector3(r*Math.cos(theta),y,r*Math.sin(theta));
  };
  function face(a,b,c,accent){
    const normal=new T.Triangle(a,b,c).getNormal(new T.Vector3());
    const start=vertices.length/3;
    for(const v of [a,b,c]){
      vertices.push(...v);
      normals.push(...normal);
      tints.push(accent);
    }
    faces.push(start,start+1,start+2);
  }
  const bevel=Math.PI/8;
  for(let k=0;k<8;k++){
    const layer=(r,y,w=0)=>[point(k,r,y,w),point(k+1,r,y,w)];
    const [south]=layer(0,-1),[north]=layer(0,1);
    const [a,b]=layer(.74,-.29,bevel),[c,d]=layer(1,-.027),[e,f]=layer(1,.027),[g,h]=layer(.74,.29,bevel);
    face(south,a,b,0);
    face(a,c,d,0);face(a,d,b,0);
    face(c,e,f,1);face(c,f,d,1);
    face(e,g,f,0);face(g,h,f,0);
    face(g,north,h,0);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('brass',new T.Float32BufferAttribute(tints,1));
  geometry.setIndex(faces);
  return geometry;
}

function lensMaterial(){
  return new T.ShaderMaterial({
    uniforms:{seen:{value:0}},toneMapped:false,
    vertexShader:`
      attribute float brass;
      varying vec3 local,n,view;
      varying float metal;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        local=position; n=normalize(normalMatrix*normal);
        view=-p.xyz; metal=brass;
      }`,
    fragmentShader:`
      varying vec3 local,n,view;
      varying float metal;
      uniform float seen;
      void main(){
        vec3 eye=normalize(view);
        vec3 r=reflect(-eye,normalize(n));
        float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),2.);
        float band=smoothstep(.22,.37,r.y)*(1.-smoothstep(.59,.62,r.y));
        float shine=pow(max(0.,dot(r,vec3(-.6,.64,.48))),19.);
        vec3 core=mix(vec3(.015,.66,.85),vec3(.18,.24,.46),seen);
        vec3 ink=vec3(.03,.055,.23);
        vec3 gem=mix(ink,core,.51+.29*r.x+.15*r.z);
        gem+=core*(.14+.32*band+.28*fresnel+.13*abs(local.y));
        vec3 gold=mix(vec3(.31,.1,.036),vec3(1.,.68,.22),.6+.4*r.x);
        vec3 col=mix(gem,gold,metal)+.7*shine+.25*fresnel;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
}
// Tied to the twelve victories, so loading a save restores the same sky.
// The moon replaces the sun above the water during the final watch.
export function lightAt(wins) {
  const hour = T.MathUtils.clamp(wins/12,0,1);
  const night = T.MathUtils.smoothstep(hour,.25,.84);
  const sun = new T.Vector3(-.32+.81*hour,.145-.156*Math.sin(hour*Math.PI)+.24*night,-1).normalize();
  return {night,sun};
}

function paving() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1536;
  const g = canvas.getContext('2d');
  g.translate(768,768);
  const gold = '#c7975a';
  let seed = 1349;
  const rand = () => (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  function ring(r,width,color=gold) {
    g.beginPath(); g.strokeStyle=color; g.lineWidth=width; g.arc(0,0,r,0,tau); g.stroke();
  }
  g.fillStyle='#192137'; g.fillRect(-768,-768,1536,1536);
  for (let j=0;j<20;j++) {
    const n=6*(1+Math.floor(j/2));
    for (let i=0;i<n;i++) {
      const t=(i+(j%2)*.5)*tau/n;
      g.beginPath();
      g.lineWidth=36.7;
      g.strokeStyle=`hsl(${210+rand()*12} 22% ${28+rand()*11}%)`;
      g.arc(0,0,j*38+19,t+.0018,t+tau/n-.0018);
      g.stroke();
      g.lineWidth=1; g.strokeStyle='#9199a2'; g.beginPath();
      g.arc(0,0,j*38+36,t+.002,t+tau/n-.002); g.stroke();
    }
  }
  for (const r of [132,139,356,366,515,524,696,705,750]) ring(r,r%2?2:4);
  for (let i=0;i<48;i++) {
    g.rotate(tau/48);
    g.fillStyle=gold;
    g.fillRect(-2,690,4,i%3 ? -18:-40);
    if (i%6) continue;
    for (const [a,b,w] of [[145,340,16],[368,514,9],[526,669,6]]) {
      g.beginPath(); g.moveTo(0,a); g.lineTo(w,(a+b)/2);
      g.lineTo(0,b); g.lineTo(-w,(a+b)/2); g.closePath();
      g.strokeStyle=gold; g.lineWidth=2; g.stroke();
    }
  }
  // Brass studs and concentric tracery sit between the stone courses.
  for(const r of [356,518,703]){
    ring(r+8,1.45,'#f3d9a8');
    ring(r-5,2,'#241930');
    for(let i=0;i<72;i++){
      g.rotate(tau/72);
      if(i%6){
        g.fillStyle='#ffdd98';g.fillRect(-1.5,r-3,3,7);
      }else{
        g.fillStyle='#261d33';g.fillRect(-16,r-11,32,21);
        g.strokeStyle=gold;g.lineWidth=2;g.strokeRect(-16,r-11,32,21);
        g.fillStyle='#e7b864';
        g.beginPath();
        for(let j=0;j<10;j++){
          const a=j*Math.PI/5,d=j%2?4:9;
          g.lineTo(Math.sin(a)*d,r-Math.cos(a)*d);
        }
        g.fill();
      }
    }
  }
  for(const p of posts)if(p.region===0){
    const u=p.x*768/(radius+.4),v=p.z*768/(radius+.4);
    g.save();g.translate(u,v);
    for(let i=0;i<10;i++){
      g.rotate(tau/10);
      g.beginPath();g.moveTo(-26,73);g.lineTo(-14,79);g.lineTo(14,79);g.lineTo(26,73);
      g.strokeStyle='#c89d6a';g.lineWidth=2;g.stroke();
      g.fillStyle='#efd09e';g.fillRect(-1.5,83,3,7);
    }
    g.restore();
  }
  for(let i=0;i<56000;i++) {
    g.fillStyle=i%2?'#ffffff10':'#06102319';
    g.fillRect(rand()*1536-768,rand()*1536-768,rand()*4,rand()*2);
  }
  // Contact shadows belong to the plinths themselves, independent of
  // shadow-map quality and the position of the sun. The same layout is
  // repeated on all three terraces.
  function occlusion(x,z,r){
    const scale=768/(radius+.4);
    x*=scale;z*=scale;r*=scale;
    const fade=g.createRadialGradient(x,z,r*.55,x,z,r*1.65);
    fade.addColorStop(0,'#000519bf');
    fade.addColorStop(.35,'#05072165');
    fade.addColorStop(1,'#06062600');
    g.fillStyle=fade;
    g.fillRect(x-2*r,z-2*r,r*4,r*4);
  }
  for(const p of posts)if(p.region===0)occlusion(p.x,p.z,1.42);
  occlusion(archives[0].x,archives[0].z,.89);
  for(const side of [-1,1])occlusion(side*3.95,0,1.36);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

export function buildLandscape(scene, time, wins, found, obstacles, eco=false, exhibits, ultra=false, probes=null,terraces=null,reduced=false) {
  const finishSurface=campaignSurfaces({eco,ultra});
  const phase=lightAt(wins);
  const {night,sun}=phase;
  const sky = horizon(scene,time,phase,eco);
  const lights=lanterns(scene),signs=citySigns(scene,eco);
  let seed = 293;
  const random = ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const batches = new Map(), transform = new T.Object3D();
  const box = new T.BoxGeometry(), stone = new T.IcosahedronGeometry(1,0),
    shard = new T.OctahedronGeometry(1), pillar = new T.CylinderGeometry(.8,1,1,10),
    cone = new T.ConeGeometry(1,1,7);
  const dark=0x202c46, light=0xc6b89e, gold=0xcf8840, lamp=0xffd285;
  const metal = new T.MeshStandardMaterial({roughness:.65,metalness:.18,flatShading:true});
  saltPatina(metal,sky.material.uniforms,eco);
  finishSurface(metal,'enamel');
  probes?.apply(metal);
  const lit = new T.MeshBasicMaterial({toneMapped:false});
  const garden=islandGarden(scene,sky.material.uniforms,eco,reduced,put);
  const {spray,twigs,wood,leaves}=garden;
  function put(shape,color,x,y,z,w,h,d,az=0,tilt=0,roll=0,material=metal) {
    if(material===lit||material===metal)probes?.add(x,y,z,w,h,d,az,color,material===lit,shape!==box);
    if(material===lit&&y>.8&&y<18&&(shape===shard||shape===pillar||shape===box&&w<.39&&h>.16))
      lights.point(x,y,z,color,Math.min(3.2,1.1+2*w));
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(tilt,az,roll,'YXZ');
    transform.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,new Map());
    const set=batches.get(shape);
    if (!set.has(material)) set.set(material,[]);
    const radius=(shape===box?.5:1)*Math.hypot(w,h,d);
    const shade=material===wood&&w>.17||material===metal&&shape!==stone&&h>.33&&Math.max(w,d)>.24;
    // Leave the spires, skyline and suspended spans in the distant panorama.
    const skyline=Math.hypot(x,z+14)>69;
    const size=Math.max(w,h,d);
    let range=skyline?265:Math.min(245,30+size*(material===lit?84:48));
    if(!skyline&&size<.72)range=(eco?14:19)+size*31;
    if(material===lit&&shape!==box)range=Math.max(range,79);
    // Keep silhouettes and handrails together even on the portrait
    // fly-over. Fine leaves and studs are smaller than one pixel up there.
    if((material===wood||material===leaves)&&size>.84)range=260;
    if(material===metal&&size>2.41)range=260;
    if(shape===spray)range=(eco?14:21)+size*(eco?5:7);
    set.get(material).push({x,y,z,shade,radius,range,matrix:transform.matrix.clone(),color:new T.Color(color)});
  }
  const shapes={pillar,cone,shard,stone,box};
  function add(shape,color,x,y,z,w,h,d,az,tilt,roll,glow=false,breeze=false){
    if(breeze||shape==='spray'||shape==='bough')return garden.plant(shape,color,x,y,z,w,h,d,az,tilt,roll);
    put(shapes[shape],color,x,y,z,w,h,d,az,tilt,roll,glow?lit:metal);
  }
  wharves(add,eco);
  passengerLanding(add,signs.addLabel,eco,obstacles);
  balustrade(add,eco);
  const buildings=[];
  coastalTowns({add,label:signs.addLabel,eco,obstacles,buildings});
  paintCourts(scene,eco,buildings);
  const flock=gulls(scene,time,eco);
  cascade(scene,time);
  function spire(x,z,s) {
    obstacles.push({x,z,r:1.33*s});
    for (const [y,w,h,color] of [[0,1.138,.8,dark],[.5,1.04,.23,gold],[2.5,.8,4,light],[4.5,1,.42,dark],[4.81,1.08,.14,gold],[5.3,.7,.87,lamp],[5.91,1,.36,dark]]) {
      put(pillar,color,x,y*s,z,w*s,h*s,w*s,0,0,0,color===lamp?lit:metal);
    }
    put(cone,0x245777,x,7.3*s,z,1.2*s,2.7*s,1.2*s);
    for(let k=0;k<8;k++){
      const a=tau*k/8,dx=x+.72*s*Math.sin(a),dz=z+.72*s*Math.cos(a);
      put(box,gold,dx,5.31*s,dz,.072*s,.98*s,.083*s,a);
    }
    for(const [y,w,h,color] of [[.11,1.145,.093,gold],[.38,1.068,.143,dark],[.68,.928,.123,gold],
      [.86,.915,.082,0xf2c770],[3.86,.787,.094,gold],[4.27,.862,.148,dark],[4.39,.947,.135,gold]]){
      put(pillar,color,x,y*s,z,w*s,h*s,w*s);
    }
    put(shard,gold,x,8.85*s,z,.17*s,.8*s,.17*s);
  }
  function tree(x,z,s,palette,region) {
    obstacles.push({x,z,r:1.55*s});
    garden.tree(x,z,s,palette,region,random);
  }
  headlands(scene,eco);
  // Retain a deterministic ring of villages below the two ranges.
  for(let i=0;i<144;i++) {
    const a=tau*i/144, d=105+random()*65, x=Math.sin(a)*d,z=Math.cos(a)*d-14;
    const h=(.29+.71*Math.pow(Math.sin(a*6),2))*(4+random()*45);
    const foot=6+random()*14,tilt=random()*.22;
    if(i%3===0)put(stone,i%2?0x344563:0x42546d,x,-4,z,foot,1.5+h*.29,16,a,tilt);
    if(i%4===0){
      put(stone,0x243b52,x*.73,-3,z*.73,6.27,3+h*.32,8.44,a,.12);
      put(stone,0x2d6960,x*.73,-1.7,z*.73,6.36,2+h*.32,8.58,a,.12);
      put(stone,0x41586c,x*.73+4,-3.22,z*.73+2,11.67,4.2,8.58,a,.02);
      for(let j=1;j<=4;j++){
        const px=x*.73+j*1.73,pz=z*.73+j*.77,v=3.62+h*.31*Math.cos(j*.31);
        put(box,0x3f485e,px,v*.5-2,pz,2.29,v,3.54,a);
        put(box,lamp,px,v-3,pz,2.42,.45,3.58,a,0,0,lit);
        put(cone,i%8?0x654477:0x135465,px,v-.6,pz,1.96,3.82,2.24,a);
      }
    }
    if (i%3===0 && i%4!==0) {
      const y=random()*12+8;
      put(stone,0x2f5364,x*.81,-2.14,z*.81,5.93,2.1,4.91,a);
      put(box,dark,x*.81,y*.5-3.68,z*.81,3,y,4,a);
      put(cone,i%2?0x365466:0x68446d,x*.81,y-.66,z*.81,3.4,7,3.4);
      put(box,lamp,x*.81,y-4.62,z*.81,3.15,.42,4.12,a,0,0,lit);
    }
  }
  const deck = new T.CircleGeometry(radius+.4,112).rotateX(-Math.PI/2);
  // The gold inlay and stone joints share the same height and metalness mask.
  const pavingMap=paving();
  const floor = new T.MeshStandardMaterial({map:pavingMap,roughness:.68,metalness:.11,
    bumpMap:eco?null:pavingMap,bumpScale:.036,metalnessMap:eco?null:pavingMap});
  const bright = color => new T.MeshBasicMaterial({color,toneMapped:false});
  const rings = [];
  const flagstones=[];
  for (const [index,{x,z,color}] of islands.entries()) {
    const terrace=new T.Mesh(deck,finishSurface(floor.clone(),'stone'));
    flagstones.push(terrace.material);
    probes?.apply(terrace.material);
    terrace.material.color.setHex([0xfff3e7,0xa6ecea,0xd3c2ff][index]);
    terrace.receiveShadow=true;
    terrace.position.set(x,0,z);
    if(terraces)terraces.add(terrace,sky.material.uniforms.weather);
    else scene.add(terrace);
    put(pillar,dark,x,-2.18,z,19.2,4.26,19.2);
    const palette = [[0xec5a2e,0xfcb23d,0xc83536],[0x21736b,0x5bb685,0x92c864],[0x874e9e,0xe68ec0,0xb85c8d]][index];
    for(let i=0;i<80;i++) {
      const a=i/80*tau, px=x+Math.sin(a)*15.9,pz=z+Math.cos(a)*15.9;
      const nearPath=clearance=>bridges.some(b=>{
        const u=px-b.x,v=pz-b.z,s=Math.sin(b.angle),c=Math.cos(b.angle);
        return Math.abs(u*c-v*s)<clearance && Math.abs(u*s+v*c)<b.length/2;
      });
      // Leave the central berth open between the market pontoons.
      if(index===0&&pz>15&&Math.abs(px)<1.86)continue;
      put(stone,dark,px,-2.7,pz,1.6,2.45,1.8,a);
      put(box,gold,px,-.32,pz,1.28,.19,1.2,a);
      if(i%3===0)put(box,0x314362,px,-1.62,pz,.47,2.72,1.59,a);
      if (nearPath(3.2)) continue;
      put(box,light,px,.1,pz,1.21,.34,.92,a);
      if (i%4===0) {
        put(box,dark,px,.6,pz,.6,1.25,.6,a);
        put(box,gold,px,1.23,pz,.67,.075,.67,a);
        put(box,gold,px,.43,pz,.66,.093,.66,a);
        if(!eco)put(box,color,px-.312*Math.sin(a),.853,pz-.312*Math.cos(a),.091,.39,.042,a,0,0,lit);
        put(shard,lamp,px,1.59,pz,.22,.37,.22,a,0,0,lit);
      }
      // A tree's crown is much wider than its trunk. Set it back from
      // the approach so the destination and Deck displays stay in sight.
      if(i%7===0 && i!==0 && i!==77 && !nearPath(6.6)){
        // Frame the spring and the outer keep with foliage on either side.
        const offset=index===1&&i===56?-3:index===2&&i===14?3:0;
        const t=a+offset*tau/80;
        tree(x+Math.sin(t)*15.9,z+Math.cos(t)*15.9,1+random()*.44,palette,index);
      }
      for(let j=0;j<(eco?2:4);j++){
        const u=(random()-.5)*.98,v=.17+.17*random(),q=.56*(random()-.5);
        const dx=px+u*Math.cos(a)+q*Math.sin(a),dz=pz-u*Math.sin(a)+q*Math.cos(a);
        if(j<2){
          put(stone,j===0?0x536178:0x788094,dx,v,dz,.366,.26,.312,a);
        }else{
          put(spray,palette[(i+j)%3],dx,v+.21,dz,.61,.46,.51,a+j*.83,.35,.32,twigs);
        }
      }
      put(spray,palette[i%3],px,.37,pz,.97,.56,.63,a,.32,.18,twigs);
      if(!eco&&i%3){
        const blossom=[0xffcc66,0xbbffe4,0xffd0eb][index];
        put(spray,blossom,px+.21*Math.cos(a),.562,pz-.21*Math.sin(a),
          .48,.38,.43,a,.18,.39,twigs);
      }
    }
    // A monumental arch frames each light, open underneath for pedestrians.
    for(const dir of [-1,1]) {
      spire(x+dir*6,z-rearOffset,1.15+index*.17);
      spire(x+dir*3.95,z,1);
    }
    for(let i=0;i<25;i++) {
      const a=(i+.5)*Math.PI/25;
      put(box,i%6===0?gold:light,x+Math.cos(a)*4,4.2+Math.sin(a)*4,z,.94,.46,.88,0,0,a);
      put(box,dark,x+Math.cos(a)*4.5,4.2+Math.sin(a)*4.5,z,.16,.57,1,0,0,a);
      if(i%2===0)for(const d of [-1,1])put(shard,i%6===0?color:gold,x+Math.cos(a)*4.17,
        4.2+Math.sin(a)*4.17,z+.451*d,.157,.21,.103,0,0,a,i%6===0?lit:metal);
    }
    const group=new T.Group();
    group.position.set(x,5.55,z);
    const jewel=new T.Mesh(shard,bright(color));
    jewel.scale.set(.55,1.14,.55); group.add(jewel);
    for(let j=0;j<3;j++) {
      const band=new T.Mesh(new T.TorusGeometry(1.2+j*.39,j===2?.06:.025,5,eco?32:52),j===1?bright(color):metal.clone());
      if (j!==1) band.material.color.setHex(gold);
      band.rotation.set(j*.53,j*.82,0); group.add(band);
    }
    rings.push(group); scene.add(group);
    for(let j=0;j<12;j++) {
      const a=j*tau/12;
      put(shard,j<wins?lamp:dark,x+Math.sin(a)*2.5,5.55+Math.cos(a)*2.5,z,.10,.26,.12,0,0,-a,j<wins?lit:metal);
    }
    for(const side of [-1,1]) {
      const bx=x+3.08*side;
      put(box,gold,bx,4.4,z+.94,1.79,.084,.173);
      put(box,dark,bx,4.4,z+.48,.114,.19,.95);
      for(const s of [-1,1]){
        put(box,gold,bx+s*.604,3.38,z+.903,.044,2.04,.086);
        put(shard,gold,bx+s*.604,2.38,z+.903,.081,.163,.086);
        put(shard,color,bx+s*.879,4.4,z+.94,.093,.173,.086,0,0,0,lit);
      }
    }
  }
  if(wins===11) {
    // The deployable net catches the stern once the tow line is lost.
    for(const z of [-27.8,-21.6]) put(pillar,gold,-10,-1,z,.16,4.6,.16);
    for(let i=0;i<=10;i++) put(box,lamp,-10,-.62,-27.8+i*.62,.046,3.44,.046);
    for(let i=0;i<7;i++) put(box,lamp,-10,-2.28+i*.54,-24.7,.046,.046,6.2);
  }
  for(const bridge of bridges) {
    const {x,z,angle,length}=bridge, span=length-29;
    function segment(dx,dy,dz,w,h,d,c,mat=metal) {
      put(box,c,x+dx*Math.cos(angle)+dz*Math.sin(angle),dy,z-dx*Math.sin(angle)+dz*Math.cos(angle),w,h,d,angle,0,0,mat);
    }
    segment(0,-.61,0,5,1,span,dark);
    const n=Math.ceil(span);
    for(let j=0;j<n;j++) segment(0,-.068,(j+.5-n/2)*span/n,5,.12,span/n-.024,j%2?0x706474:0x786877);
    for (const side of [-1,1]) {
      segment(side*2.33,.27,0,.26,.6,span,dark);
      segment(side*2.33,.61,0,.26,.06,span,gold);
      segment(side*1.8,.002,0,.058,.02,span,lamp,lit);
      for(let j=0;j<=4;j++) {
        segment(side*2.34,.52,(j-2)*span/4,.44,1.25,.44,dark);
        segment(side*2.34,1.2,(j-2)*span/4,.28,.3,.28,lamp,lit);
      }
    }
  }
  passages({scene,add,label:signs.addLabel,obstacles,eco,wins,exhibits});
  signs.finish();
  const crystals=[],prism=archiveLens();
  for(const a of archives) {
    put(pillar,dark,a.x,.52,a.z,.64,1,.64);
    put(pillar,gold,a.x,1.04,a.z,.6,.18,.6);
    put(pillar,gold,a.x,.12,a.z,.69,.14,.69);
    for(let i=0;i<8;i++){
      const t=tau*i/8,x=a.x+.586*Math.sin(t),z=a.z+.586*Math.cos(t);
      put(box,gold,x,.54,z,.031,.76,.039,t);
      if(!(i%2))put(box,0x83ffdb,x,.54,z,.093,.093,.088,t,0,.785,lit);
    }
    const crystal=new T.Mesh(prism,lensMaterial());
    crystal.position.set(a.x,1.61,a.z); crystal.scale.set(.268,.456,.268);
    crystal.name=a.title;
    put(pillar,dark,a.x,1.135,a.z,.432,.012,.432);
    put(pillar,0x83ffdb,a.x,1.145,a.z,.29,.012,.29,0,0,0,lit);
    scene.add(crystal); crystals.push(crystal);
  }
  for (const p of posts) {
    put(pillar,dark,p.x,.03,p.z,1.46,.06,1.46);
    put(pillar,p.index<wins?0x73ebc2:p.index===wins?lamp:gold,p.x,.069,p.z,1.49,.045,1.49,0,0,0,lit);
    put(pillar,0x313751,p.x,.09,p.z,1.42,.06,1.42);
  }
  const glow=lights.finish();
  const groups=[];
  for(const [geometry,set] of batches)for(const [material,list] of set){
    groups.push({geometry,material,list,name:'Beacon · '+geometry.type,receiveShadow:material!==lit});
  }
  const visible=visibleBatches(scene,groups);
  probes?.build();
  batches.clear();
  const pollen=garden.finish();
  const shade=(day,blue)=>new T.Color(day).lerp(new T.Color(blue),night);
  scene.fog=new T.FogExp2(shade(0xcd8174,0x293867),.014);
  const ambient=new T.HemisphereLight(shade(0xfff0ff,0x899fdb),shade(0x9fafce,0x7d74b9),1.6-.42*night);
  scene.add(ambient);
  const key=new T.DirectionalLight(shade(0xffd6a0,0x8ac3ed),3.3-1.44*night);
  key.name='Soleil du détroit';
  const lighting=sky.material.uniforms;
  const dusk=sun.clone(),rise=new T.Vector3(-.49,.251,-1).normalize();
  const mist=scene.fog.color.clone(),sunset=key.color.clone(),upper=ambient.color.clone();
  const morning=new T.Color(0xffdfaf),haze=new T.Color(0x9db8d9);
  key.position.set(sun.x*52,47-night*15,sun.z*52);
  // One moving fill instead of twelve point lights with identical falloff.
  const lantern = new T.PointLight(0xffb35a,night*26,12,2);
  scene.add(lantern);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-58,right:58,top:58,bottom:-58,far:180});
  key.shadow.normalBias=.044; key.shadow.bias=-.00015;
  scene.add(key);
  const rim=new T.DirectionalLight(shade(0xffead5,0xe5ccff),1.08+night*.22);
  rim.position.set(1,4,11);
  scene.add(rim);
  const low=ambient.groundColor.clone(),sand=new T.Color(0xc3ac9d);
  const bounce=rim.color.clone(),cool=new T.Color(0xd6e8ff);
  const ships=[ferry(false),ferry(true)];
  scene.add(...ships);
  // The tow line joins the two hulls until the rope snaps in chapter III.
  const towing=wins>=6&&wins<11;
  const rope=new T.Mesh(new T.CylinderGeometry(.053,.053,1,7),bright(0xffcc75));
  const stern=new T.Vector3(), bow=new T.Vector3(), axis=new T.Vector3(0,1,0);
  rope.visible=towing;
  scene.add(rope);
  const signals=new T.InstancedMesh(shard,bright(0x75fff9),14);
  scene.add(signals);

  const goldBeam=new T.Mesh(new T.CylinderGeometry(.24,.86,48,20,1,true),
    new T.MeshBasicMaterial({color:0xffbb39, transparent:true, depthWrite:false,
      blending:T.AdditiveBlending, opacity:.72}));
  goldBeam.position.set(-1,20,-28);
  scene.add(goldBeam);
  for(let i=0;i<14;i++) {
    const buoy=new T.Object3D();
    buoy.position.set(-11+i*1.72,-2.14,-18.5-Math.abs(i-7)*.4);
    buoy.scale.set(.24,1.38,.24);
    buoy.updateMatrix();
    signals.setMatrixAt(i,buoy.matrix);
  }
  const cloudTint=new T.Color(0x8997ae),faint=new T.Color(0xc9d8e6);
  const daylight=new T.Color(0xcce7ff),warm=new T.Color(0xffedd7),twilight=new T.Color(0x293867);
  const midnight=new T.Color(0x899fdb),groundNight=new T.Color(0x7d74b9);
  const rimNight=new T.Color(0xe5ccff),keyNight=new T.Color(0x8ac3ed);
  return function animate(camera,t,ending,dawn=0,aerial=false,height=720,level=0,shadows=level<3,weather=null) {
    scene.fog.density=aerial ? (camera.aspect<.82 ? .0032 : .0065) : .014;
    key.castShadow=!eco&&shadows;
    visible(camera,key.castShadow,level);
    const manual=weather?.manual;
    const dark=manual?weather.night:night*(1-dawn);
    const overcast=weather?.clouds||0;
    glow(height,camera,dark);
    flock(t);
    if(manual){
      const a=(weather.minute-360)*Math.PI/720;
      const high=T.MathUtils.smoothstep(Math.sin(a),.04,.64);
      const vertical=.107+Math.max(0,Math.sin(a))*.81+dark*.26;
      sun.set(-Math.cos(a)*.94,vertical,-.812+.073*Math.cos(a)).normalize();
      lighting.dawn.value=weather.dawn;
      lighting.night.value=dark;
      lighting.noon.value=high;
      scene.fog.color.setHex(0xcd8174).lerp(haze,weather.dawn).lerp(daylight,high).lerp(twilight,dark);
      ambient.color.setHex(0xfff0ff).lerp(haze,weather.dawn).lerp(daylight,high).lerp(faint,.18);
      ambient.color.lerp(midnight,dark);
      ambient.groundColor.setHex(0x9fafce).lerp(sand,weather.dawn).lerp(groundNight,dark);
      rim.color.setHex(0xffead5).lerp(cool,high).lerp(rimNight,dark);
      key.color.setHex(0xffb378).lerp(morning,weather.dawn).lerp(warm,high).lerp(keyNight,dark);
    }else{
      lighting.dawn.value=dawn;
      lighting.night.value=night*(1-dawn);
      lighting.noon.value=0;
      sun.lerpVectors(dusk,rise,dawn).normalize();
      scene.fog.color.lerpColors(mist,haze,dawn);
      ambient.color.lerpColors(upper,haze,dawn);
      ambient.groundColor.lerpColors(low,sand,dawn);
      rim.color.lerpColors(bounce,cool,dawn);
      key.color.lerpColors(sunset,morning,dawn);
    }
    lighting.overcast.value=overcast;
    lighting.rainfall.value=weather?.rain||0;
    scene.fog.color.lerp(cloudTint,overcast*(.76-.53*dark));
    scene.fog.density+=.0081*overcast;
    ambient.intensity=1.6-.42*dark;
    rim.intensity=1.08+dark*.22;
    key.color.lerp(faint,overcast*.77);
    key.intensity=(3.3-1.44*dark)*(1.-overcast*.47);
    key.position.set(sun.x*52,manual?17+sun.y*48:47-dark*15,sun.z*52);
    lantern.intensity=dark*26;
    const wet=weather?.wet||0;
    for(const stone of flagstones){
      stone.roughness=.68-wet*.419;
      stone.metalness=.11+.147*wet;
    }
    pollen(camera,level);
    metal.roughness=.65-.182*wet;
    signals.visible=ending==='tide' && dawn<1;
    goldBeam.visible=ending==='dawn' && dawn<1;
    goldBeam.material.opacity=.72*(1-dawn);
    rings[2].visible=ending!=='tide';
    rings[2].scale.setScalar(ending==='dawn'?1.2:1);
    for(const [j,ship] of ships.entries()) {
      const x=4-j*9+Math.sin(.09*t)*1.1,z=-22-j*2;
      lighting.vessels.value[j].set(x,z);
      const swell=x*.67+t*.9,cross=z*.91+x*.4+t*1.6;
      ship.position.set(x,-2.37+.13*Math.sin(swell)+.083*Math.sin(cross),z);
      ship.rotation.z=-.036*Math.cos(cross);
      ship.rotation.x=-.028*Math.cos(swell);
    }
    if(towing) {
      ships[0].localToWorld(stern.set(0,1.43,-3));
      ships[1].localToWorld(bow.set(0,1.43,3));
      rope.position.lerpVectors(stern,bow,.5);
      rope.scale.y=stern.distanceTo(bow);
      rope.quaternion.setFromUnitVectors(axis,bow.sub(stern).normalize());
    }
    crystals.forEach((c,i)=>{
      c.rotation.y=t*1.5;
      c.material.uniforms.seen.value=found.includes(archives[i].id)?1:0;
    });
    sky.position.copy(camera.position);
    lantern.position.copy(camera.position);
    lantern.position.y+=1;
    rings.forEach((g,i)=>{g.rotation.y=t*.43+i; g.rotation.z=Math.sin(t*.6)*.23;});
  };
}
