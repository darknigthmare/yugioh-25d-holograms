import * as T from 'three';
import { islands, bridges, radius, archives, posts } from '../content/BeaconStory.js';

const tau = Math.PI*2;
const sun = new T.Vector3(-.32,.145,-1).normalize();
const tone = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// Both surfaces use the same world direction. The highlight stays on the
// horizon when the player turns or a travelling shot crosses a causeway.
function horizon(scene, time) {
  const noise = /* glsl */`
    float hash(vec2 p) {
      vec3 p3=fract(p.xyx*.1031); p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float n(vec2 v) {
      vec2 f=fract(v), i=floor(v);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float billow(vec2 p) {
      return n(p)*.52+n(p*2.15)*.27+n(p*4.5)*.14+n(p*9.5)*.07;
    }
  `;
  function surface(geometry, fragment, depthWrite=true) {
    const mesh = new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:{ time, sun:{value:sun} }, side:T.DoubleSide, depthWrite,
      vertexShader:`
        varying vec3 world;
        void main(){
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform float time;
        uniform vec3 sun;
        varying vec3 world;
        ${noise}
        void main(){
          vec3 ray=normalize(world-cameraPosition);
          float glow=max(0.,dot(ray,sun));
          ${fragment}
          ${tone}
        }`
    }));
    scene.add(mesh);
    return mesh;
  }
  const sky = surface(new T.SphereGeometry(290,48,20), /* glsl */`
    float h=max(.0,ray.y);
    vec3 sky=mix(vec3(1.75,.65,.29),vec3(.34,.21,.46),smoothstep(.0,.32,h));
    sky=mix(sky,vec3(.02,.068,.23),smoothstep(.2,.72,h));
    vec2 p=ray.xz/max(h+.06,.03)*vec2(1.45,3.8);
    float v=billow(p+vec2(time*.013,0.)+billow(p*.5));
    float cloud=smoothstep(.43,.64,v)*smoothstep(.04,.19,h);
    sky=mix(sky,mix(vec3(1.4,.51,.28),vec3(.27,.16,.37),smoothstep(.48,.68,v)),cloud*.78);
    sky+=vec3(2.,.65,.21)*pow(glow,12.)+vec3(2.,.88,.27)*pow(glow,120.);
    sky+=vec3(9.,6.,2.)*smoothstep(.9982,.99842,glow);
    gl_FragColor=vec4(sky,1.);
  `,false);
  sky.renderOrder=-10;
  surface(new T.PlaneGeometry(420,420).rotateX(-Math.PI/2), /* glsl */`
    vec2 p=world.xz;
    float d=min(length(p),min(length(p-vec2(-30,-33)),length(p-vec2(30,-33))))-15.;
    float wave=billow(p*vec2(.66,3.2)+time*vec2(.12,.82))-.5;
    float shimmer=pow(max(0.,dot(normalize(ray.xz), normalize(sun.xz))),22.);
    vec3 sea=mix(vec3(.008,.07,.155),vec3(.018,.58,.48),1.-smoothstep(0.,8.,abs(d+wave*3.)));
    sea+=vec3(.24,.48,.56)*smoothstep(.07,.22,wave);
    sea+=vec3(2.5,.9,.22)*shimmer*smoothstep(-.18,.18,wave+ray.y*.14);
    float foam=1.-smoothstep(.05,.4,abs(d+wave*2.-.72-.28*sin(time*1.6)));
    gl_FragColor=vec4(mix(sea+foam*.6,vec3(1.6,.59,.28),exp(-abs(ray.y)*8.)),1.);
  `).position.y=-2.3;
  return sky;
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
  for(let i=0;i<76000;i++) {
    g.fillStyle=i%2?'#ffffff10':'#06102319';
    g.fillRect(rand()*1536-768,rand()*1536-768,rand()*4,rand()*2);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

export function buildLandscape(scene, time, wins, found, obstacles) {
  const sky = horizon(scene,time);
  let seed = 293;
  const random = ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const batches = new Map(), transform = new T.Object3D();
  const box = new T.BoxGeometry(), stone = new T.DodecahedronGeometry(1),
    shard = new T.OctahedronGeometry(1), pillar = new T.CylinderGeometry(.8,1,1,10),
    cone = new T.ConeGeometry(1,1,7);
  const dark=0x202c46, light=0xc6b89e, gold=0xcf8840, lamp=0xffd285;
  const metal = new T.MeshStandardMaterial({roughness:.65,metalness:.18,flatShading:true});
  const lit = new T.MeshBasicMaterial({toneMapped:false});
  function put(shape,color,x,y,z,w,h,d,az=0,tilt=0,roll=0,material=metal) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(tilt,az,roll,'YXZ');
    transform.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,new Map());
    const set=batches.get(shape);
    if (!set.has(material)) set.set(material,[]);
    set.get(material).push([transform.matrix.clone(),new T.Color(color)]);
  }
  function spire(x,z,s) {
    obstacles.push({x,z,r:1.33*s});
    for (const [y,w,h,color] of [[0,1.18,.8,dark],[.5,1.04,.23,gold],[2.5,.8,4,light],[4.5,1,.42,dark],[4.81,1.08,.14,gold],[5.3,.7,.87,lamp],[5.91,1,.36,dark]]) {
      put(pillar,color,x,y*s,z,w*s,h*s,w*s,0,0,0,color===lamp?lit:metal);
    }
    put(cone,0x245777,x,7.3*s,z,1.2*s,2.7*s,1.2*s);
    put(shard,gold,x,8.85*s,z,.17*s,.8*s,.17*s);
  }
  function tree(x,z,s,palette) {
    obstacles.push({x,z,r:2.55*s});
    put(pillar,0x39263a,x,s,z,.22*s,2.8*s,.26*s,0,0,-.17);
    for(let i=0;i<4;i++) {
      const t=i*2.4, r=s*(i===0?0:1.04), y=(i===0?3.7:2.4+random()*.66)*s;
      put(pillar,0x482337,x+Math.sin(t)*r*.58,y*.72,z+Math.cos(t)*r*.58,.1*s,1.65*s,.11*s,t,.86);
      for(let j=0;j<5;j++) {
        const c=palette[j%3];
        put(stone,c,x+Math.sin(t)*r+(random()-.5)*s*1.6,y+random()*s*.5,z+Math.cos(t)*r+(random()-.5)*s*1.6,
          (.55+random()*.65)*s,s*(.42+.4*random()),s*.95,random(),random()*.25);
      }
    }
  }
  // Layer distant headlands and a ring of illuminated port buildings.
  for(let i=0;i<144;i++) {
    const a=tau*i/144, d=85+random()*60, x=Math.sin(a)*d,z=Math.cos(a)*d-14;
    const h=(.19+.81*Math.pow(Math.sin(a*6),2))*(4+random()*30);
    put(stone,i%2?0x383c65:0x41385c,x,-4,z,6+random()*14,h,16,a,random()*.22);
    if (i%3===0 && i%4!==0) {
      const y=random()*12+8;
      put(box,dark,x*.81,y*.5-5,z*.81,3,y,4,a);
      put(cone,gold,x*.81,y-2,z*.81,3.4,7,3.4);
      put(box,lamp,x*.81,y-6,z*.81,3.15,.42,4.12,a,0,0,lit);
    }
  }
  const deck = new T.CircleGeometry(radius+.4,112).rotateX(-Math.PI/2);
  const floor = new T.MeshStandardMaterial({map:paving(),roughness:.7,metalness:.18});
  const bright = color => new T.MeshBasicMaterial({color,toneMapped:false});
  const rings = [];
  for (const [index,{x,z,color}] of islands.entries()) {
    const terrace=new T.Mesh(deck,floor);
    terrace.receiveShadow=true;
    terrace.position.set(x,0,z); scene.add(terrace);
    put(pillar,dark,x,-2.18,z,19.2,4.26,19.2);
    const palette = [[0xec5a2e,0xfcb23d,0xc83536],[0x21736b,0x5bb685,0x92c864],[0x874e9e,0xe68ec0,0xb85c8d]][index];
    for(let i=0;i<80;i++) {
      const a=i/80*tau, px=x+Math.sin(a)*15.9,pz=z+Math.cos(a)*15.9;
      const path=bridges.some(b=>Math.abs((px-b.x)*Math.cos(b.angle)-(pz-b.z)*Math.sin(b.angle))<3.2);
      put(stone,dark,px,-2.7,pz,1.6,2.45,1.8,a);
      if (path) continue;
      put(box,light,px,.1,pz,1.21,.34,.92,a);
      if (i%4===0) {
        put(box,dark,px,.6,pz,.6,1.25,.6,a);
        put(box,gold,px,1.23,pz,.67,.075,.67,a);
        put(shard,lamp,px,1.59,pz,.22,.37,.22,a,0,0,lit);
      }
      if (i%7===0 && i!==0 && i!==77) tree(px,pz,1+random()*.52,palette);
      for(let j=0;j<6;j++) put(stone,palette[j%3],px+random()-.5,.2+random()*.26,pz+random()-.5,.34,.32,.4,a);
    }
    // A monumental arch frames each light, open underneath for pedestrians.
    for(const dir of [-1,1]) {
      spire(x+dir*6,z-15,1.15+index*.17);
      spire(x+dir*3.95,z,1);
      put(box,gold,x+dir*3.95,2.4,z+.73,.19,3.56,.09);
    }
    for(let i=0;i<25;i++) {
      const a=(i+.5)*Math.PI/25;
      put(box,i%6===0?gold:light,x+Math.cos(a)*4,4.2+Math.sin(a)*4,z,.94,.46,.88,0,0,a);
      put(box,dark,x+Math.cos(a)*4.5,4.2+Math.sin(a)*4.5,z,.16,.57,1,0,0,a);
    }
    const group=new T.Group();
    group.position.set(x,5.55,z);
    const jewel=new T.Mesh(shard,bright(color));
    jewel.scale.set(.55,1.14,.55); group.add(jewel);
    for(let j=0;j<3;j++) {
      const band=new T.Mesh(new T.TorusGeometry(1.2+j*.39,j===2?.06:.025,6,80),j===1?bright(color):metal.clone());
      if (j!==1) band.material.color.setHex(gold);
      band.rotation.set(j*.53,j*.82,0); group.add(band);
    }
    rings.push(group); scene.add(group);
    for(let j=0;j<12;j++) {
      const a=j*tau/12;
      put(shard,j<wins?lamp:dark,x+Math.sin(a)*2.5,5.55+Math.cos(a)*2.5,z,.10,.26,.12,0,0,-a,j<wins?lit:metal);
    }
    for(const side of [-1,1]) {
      const bx=x+3.1*side;
      put(box,gold,bx,4.4,z+.88,1.7,.07,.12);
      put(box,[0xb53436,0x008883,0x643a89][index],bx,3.23,z+.88,1.21,2.34,.04);
      put(box,gold,bx,3.14,z+.92,.54,.54,.048,0,0,Math.PI*.25);
      put(box,dark,bx,3.14,z+.96,.34,.34,.05,0,0,Math.PI*.25);
    }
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
  const crystals=[];
  for(const a of archives) {
    put(pillar,dark,a.x,.52,a.z,.64,1,.64);
    put(pillar,gold,a.x,1.04,a.z,.6,.18,.6);
    const crystal=new T.Mesh(shard,bright(0x85ffff));
    crystal.position.set(a.x,1.7,a.z); crystal.scale.set(.34,.62,.34);
    scene.add(crystal); crystals.push(crystal);
  }
  for (const p of posts) {
    put(pillar,dark,p.x,.03,p.z,1.46,.06,1.46);
    put(pillar,p.index<wins?0x73ebc2:p.index===wins?lamp:gold,p.x,.069,p.z,1.49,.045,1.49,0,0,0,lit);
    put(pillar,0x313751,p.x,.09,p.z,1.42,.06,1.42);
  }
  for (const [geometry,set] of batches) for (const [material,list] of set) {
    const batch = new T.InstancedMesh(geometry,material,list.length);
    list.forEach(([matrix,color],i)=>{ batch.setMatrixAt(i,matrix); batch.setColorAt(i,color); });
    batch.castShadow=material===metal && geometry!==stone;
    batch.receiveShadow=material===metal;
    scene.add(batch);
  }
  const points=new T.BufferGeometry();
  const coords=Float32Array.from({length:2100},(_,i)=>i%3===1?random()*9:random()*96-48);
  points.setAttribute('position',new T.BufferAttribute(coords,3));
  const pollen = new T.Points(points,new T.PointsMaterial({color:0xffe6a3,size:.042,transparent:true,opacity:.8,depthWrite:false}));
  scene.add(pollen);
  scene.fog=new T.FogExp2(0xd38c80,.015);
  scene.add(new T.HemisphereLight(0xfff0ff,0xa7bef8,1.55));
  const key=new T.DirectionalLight(0xffd6a0,3.3);
  key.position.set(-32,47,-50);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-58,right:58,top:58,bottom:-58,far:180});
  key.shadow.normalBias=.044; key.shadow.bias=-.00015;
  scene.add(key);
  const ships = [];
  for (let n=0;n<2;n++) {
    const ship=new T.Group();
    function part(geometry,material,x,y,z,w,h,d) {
      const m=new T.Mesh(geometry,material);
      m.position.set(x,y,z);m.scale.set(w,h,d);ship.add(m);
      return m;
    }
    const hull=metal.clone(); hull.color.setHex(0x201c33);
    const brass=metal.clone(); brass.color.setHex(gold);
    const glow=bright(0xffcb78);
    const canvas=metal.clone(); canvas.color.setHex(n ? 0xb8422e:0xf7cd85);canvas.side=T.DoubleSide;
    part(pillar,hull,0,.41,0,1.43,1,4.1).rotation.x=Math.PI;
    part(pillar,brass,0,.94,0,1.5,.18,4.3);
    for(const side of [-1,1]) {
      part(box,brass,0,3.57,side*1.41,.11,5.3,.11);
      part(box,glow,0,6.21,side*1.41,.21,.29,.21);
      const sail=new T.PlaneGeometry(2.92,3.77,12,10);
      const pos=sail.attributes.position;
      for(let j=0;j<pos.count;j++) {
        const u=pos.getX(j), v=pos.getY(j);
        pos.setXYZ(j,u*(.82-.14*v),v,.54*Math.cos(v*.81)+.06*u*u);
      }
      sail.computeVertexNormals();
      part(sail,canvas,0,3.78,side*1.41,1,1,1).rotation.y=-.43;
      for(let j=-2;j<3;j++) part(box,glow,side*1.38,.73,j,.11,.14,.28);
    }
    ship.rotation.y=1.23;
    ships.push(ship); scene.add(ship);
  }
  const signals=new T.Group();
  scene.add(signals);
  const channel=bright(0x75fff9);
  const goldBeam=new T.Mesh(new T.CylinderGeometry(.24,.86,48,20,1,true),
    new T.MeshBasicMaterial({color:0xffbb39, transparent:true, depthWrite:false,
      blending:T.AdditiveBlending, opacity:.72}));
  goldBeam.position.set(-1,20,-28);
  scene.add(goldBeam);
  for(let i=0;i<14;i++) {
    const buoy=new T.Mesh(shard,channel);
    buoy.position.set(-11+i*1.72,-2.14,-18.5-Math.abs(i-7)*.4);
    buoy.scale.set(.24,1.38,.24);
    signals.add(buoy);
  }
  return function animate(camera, t, ending) {
    signals.visible=ending==='tide';
    goldBeam.visible=ending==='dawn';
    rings[2].visible=ending!=='tide';
    rings[2].scale.setScalar(ending==='dawn'?1.2:1);
    for(const [j,ship] of ships.entries()) {
      ship.position.set(4-j*9+Math.sin(.09*t)*1.8,-2.37+.11*Math.cos(1.6*t+j),-22-j*2);
      ship.rotation.z=.038*Math.sin(1.8*t+j);
      ship.rotation.x=.021*Math.cos(t);
    }
    crystals.forEach((c,i)=>{
      c.rotation.y=t*1.5;
      c.material.color.setHex(found.includes(archives[i].id)?0x9ca6c0:0x85ffff);
    });
    sky.position.copy(camera.position);
    pollen.position.set(Math.sin(t*.13)*2,Math.cos(t*.3)*.65,-13);
    rings.forEach((g,i)=>{g.rotation.y=t*.43+i; g.rotation.z=Math.sin(t*.6)*.23;});
  };
}
