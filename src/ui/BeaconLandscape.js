import * as T from 'three';
import { islands, bridges, radius, archives, posts } from '../content/BeaconStory.js';

const tau = Math.PI*2;
// Tied to the twelve victories, so loading a save restores the same sky.
// The moon replaces the sun above the water during the final watch.
export function lightAt(wins) {
  const hour = T.MathUtils.clamp(wins/12,0,1);
  const night = T.MathUtils.smoothstep(hour,.25,.84);
  const sun = new T.Vector3(-.32+.81*hour,.145-.156*Math.sin(hour*Math.PI)+.24*night,-1).normalize();
  return {night,sun};
}
const tone = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// Both surfaces use the same world direction. The highlight stays on the
// horizon when the player turns or a travelling shot crosses a causeway.
function horizon(scene, time, {sun,night}, eco) {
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
  const illumination={time,sun:{value:sun},night:{value:night},dawn:{value:0}};
  function surface(geometry, fragment, depthWrite=true, displace='') {
    const mesh = new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:illumination, side:T.DoubleSide, depthWrite,
      vertexShader:`
        uniform float time;
        varying vec3 world;
        void main(){
          world=(modelMatrix*vec4(position,1.)).xyz;
          ${displace}
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        uniform float time;
        uniform vec3 sun;
        uniform float night, dawn;
        varying vec3 world;
        ${noise}
        void main(){
          vec3 ray=normalize(world-cameraPosition);
          float glow=max(0.,dot(ray,sun));
          vec3 horizon=mix(mix(vec3(1.75,.65,.29),vec3(1.55,1.3,1.18),dawn),vec3(.055,.105,.27),night);
          vec3 light=mix(mix(vec3(2.,.65,.21),vec3(1.84,1.47,.96),dawn),vec3(.22,.47,.86),night);
          ${fragment}
          ${tone}
        }`
    }));
    scene.add(mesh);
    return mesh;
  }
  const sky = surface(new T.SphereGeometry(290,48,20), /* glsl */`
    float h=max(.0,ray.y);
    vec3 sky=mix(horizon,mix(vec3(.34,.21,.46),vec3(.016,.022,.092),night),smoothstep(.0,.32,h));
    sky=mix(sky,mix(vec3(.02,.068,.23),vec3(.002,.003,.026),night),smoothstep(.2,.72,h));
    sky=mix(sky,mix(horizon,vec3(.06,.32,.78),smoothstep(.0,.56,h)),dawn);
    vec2 cell=ray.xz/max(.01,.65+h)*182.;
    float star=smoothstep(.991,1.,hash(floor(cell)));
    sky+=night*star*(1.-smoothstep(.06,.32,length(fract(cell)-.5)))*smoothstep(.07,.24,h)*2.;
    vec2 p=ray.xz/max(h+.06,.03)*vec2(1.45,3.8);
    float v=billow(p+vec2(time*.013,0.)+billow(p*.5));
    float cloud=smoothstep(.43,.64,v)*smoothstep(.04,.19,h);
    vec3 rim=mix(vec3(1.4,.51,.28),vec3(.129,.169,.31),night);
    vec3 core=mix(vec3(.27,.16,.37),vec3(.017,.018,.062),night);
    sky=mix(sky,mix(mix(rim,core,smoothstep(.48,.68,v)),vec3(1.5,1.38,1.3),dawn),cloud*.78);
    sky+=light*(pow(glow,12.)+1.6*pow(glow,120.))*(1.-.6*night);
    sky+=mix(vec3(9.,6.,2.),vec3(1.3,1.9,3.),night)*smoothstep(.9982,.99842,glow);
    gl_FragColor=vec4(sky,1.);
  `,false);
  sky.renderOrder=-10;
  const segments=eco?96:188;
  surface(new T.PlaneGeometry(420,420,segments,segments).rotateX(-Math.PI/2), /* glsl */`
    vec2 p=world.xz;
    float d=min(length(p),min(length(p-vec2(-30,-33)),length(p-vec2(30,-33))))-15.;
    float wave=billow(p*vec2(.66,3.2)+time*vec2(.12,.82))-.5;
    // Derivative of the vertex displacement, independent of the tessellation.
    float crossWave=cos(p.y*.91+p.x*.4+time*1.6);
    vec3 normal=vec3(-.0871*cos(p.x*.67+time*.9)-.0332*crossWave,1.,-.07553*crossWave);
    vec3 bump=normalize(normal+vec3(.12*wave,0.,.39*wave));
    float specular=pow(max(0.,dot(reflect(ray,bump),sun)),112.);
    float fresnel=.025+.975*pow(1.-clamp(-dot(ray,bump),0.,1.),5.);
    vec3 sea=mix(vec3(.008,.07,.155),vec3(.018,.58,.48),1.-smoothstep(0.,8.,abs(d+wave*3.)));
    sea+=vec3(.24,.48,.56)*smoothstep(.07,.22,wave);
    sea*=1.-night*.68;
    sea=mix(sea,horizon,fresnel*.7);
    sea+=light*specular*2.7;
    float foam=1.-smoothstep(.05,.4,abs(d+wave*2.-.72-.28*sin(time*1.6)));
    gl_FragColor=vec4(mix(sea+foam*.45,horizon,exp(-abs(ray.y)*8.)),1.);
  `,true,`
    world.y+=.13*sin(world.x*.67+time*.9)+.083*sin(world.z*.91+world.x*.4+time*1.6);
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

export function buildLandscape(scene, time, wins, found, obstacles, eco=false) {
  const phase=lightAt(wins);
  const {night,sun}=phase;
  const sky = horizon(scene,time,phase,eco);
  let seed = 293;
  const random = ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const batches = new Map(), transform = new T.Object3D();
  const box = new T.BoxGeometry(), stone = new T.DodecahedronGeometry(1),
    shard = new T.OctahedronGeometry(1), pillar = new T.CylinderGeometry(.8,1,1,10),
    cone = new T.ConeGeometry(1,1,7);
  const dark=0x202c46, light=0xc6b89e, gold=0xcf8840, lamp=0xffd285;
  const metal = new T.MeshStandardMaterial({roughness:.65,metalness:.18,flatShading:true});
  const lit = new T.MeshBasicMaterial({toneMapped:false});
  const leaves = new T.MeshStandardMaterial({roughness:.89, flatShading:true});
  // Wind rocks each crown around the attachment to its branch.
  // Time is frozen for reduced motion.
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 anchor=instanceMatrix[3].xyz;
      float breeze=sin(windTime*1.72+anchor.x*.54+anchor.z*.32);
      transformed.x+=.107*breeze*(1.+position.y);
      transformed.y+=.038*cos(windTime*2.7+anchor.z);
    `);
  };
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
  function tree(x,z,s,palette,region) {
    obstacles.push({x,z,r:2.55*s});
    put(pillar,0x39263a,x,s,z,.22*s,2.8*s,.26*s,0,0,-.17);
    for(let i=0;i<4;i++) {
      const t=i*2.4, r=s*(i===0?0:1.04), y=(i===0?3.7:2.4+random()*.66)*s;
      put(pillar,0x482337,x+Math.sin(t)*r*.58,y*.72,z+Math.cos(t)*r*.58,.1*s,1.65*s,.11*s,t,.86);
      for(let j=0;j<5;j++) {
        const c=palette[j%3];
        const px=x+Math.sin(t)*r+(random()-.5)*s*1.6;
        const py=y+random()*s*.5,pz=z+Math.cos(t)*r+(random()-.5)*s*1.6;
        const w=(.55+random()*.65)*s,h=s*(.42+.4*random());
        const crown=region===1 ? cone : stone;
        put(crown,c,px,py,pz,w,h*(region===1?2.45:1),s*.95,random(),random()*.25,0,leaves);
        if(eco) continue;
        for(let l=0;l<4;l++) {
          const a=j*7+l*1.57;
          put(shard,palette[(j+l)%3],px+Math.sin(a)*w*.82,py+.15*s,pz+Math.cos(a)*s*.81,
            .24*s,.41*s,.13*s,a,region===2?2.44:.94,.35,leaves);
        }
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
  // The gold inlay and stone joints share the same height and metalness mask.
  const pavingMap=paving();
  const floor = new T.MeshStandardMaterial({map:pavingMap,roughness:.68,metalness:.11,
    bumpMap:eco?null:pavingMap,bumpScale:.036,metalnessMap:eco?null:pavingMap});
  const bright = color => new T.MeshBasicMaterial({color,toneMapped:false});
  const rings = [];
  for (const [index,{x,z,color}] of islands.entries()) {
    const terrace=new T.Mesh(deck,floor.clone());
    terrace.material.color.setHex([0xfff3e7,0xa6ecea,0xd3c2ff][index]);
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
      if (i%7===0 && i!==0 && i!==77) tree(px,pz,1+random()*.52,palette,index);
      for(let j=0;j<6;j++) put(stone,palette[j%3],px+random()-.5,.2+random()*.26,pz+random()-.5,.34,.32,.4,a);
      if(!eco) for(let j=0;j<7;j++) {
        const stem=a+j*.91;
        put(shard,palette[(j+i)%3],px+.43*Math.sin(stem),.62,pz+.43*Math.cos(stem),
          .085,.32+.1*Math.sin(i+j),.067,stem,.39,.2,leaves);
      }
    }
    // Each island has a different skyline behind the arch. These buildings
    // sit beyond the quay, outside the paths used by the navigation grid.
    for(const dir of [-1,1]) {
      const px=x+dir*(index===0 ? 16.2 : 9.2),pz=z-(index===0 ? 7.3 : 18.7);
      put(pillar,dark,px,-1.7,pz,3.8,3.7,3.8);
      if(index===0) {
        for(let j=0;j<3;j++) {
          const sx=px+(j-1)*1.8;
          put(pillar,light,sx,1.55,pz,1,3.2,1.2);
          put(pillar,lamp,sx,2.4,pz,1.12,.54,1.28,0,0,0,lit);
          put(cone,0x94352b,sx,3.9,pz,1.64,1.82,1.62);
        }
      } else if(index===1) {
        for(let j=0;j<7;j++) {
          const a=tau*j/7;
          put(pillar,light,px+2*Math.sin(a),2.65,pz+2*Math.cos(a),.19,5.3,.19);
        }
        put(pillar,gold,px,5.3,pz,3,.34,3);
        put(stone,0x1d7d6e,px,5.65,pz,2.84,1.95,2.84);
        put(shard,0x80ffc9,px,8.35,pz,.43,1.18,.43,0,0,0,lit);
      } else {
        put(box,dark,px,4.2,pz,4.2,8.4,4.2);
        for(let j=-1;j<=1;j++) put(box,lamp,px+j,6,pz+2.11,.22,2.6,.05,0,0,0,lit);
        put(box,light,px,8.55,pz,5,.67,5);
        for(let j=0;j<4;j++) put(box,light,px+(j-1.5)*1.32,9,pz+2.05,.72,.92,.78);
        put(cone,0x492572,px,11.3,pz,2.6,5.5,2.6);
      }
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
    batch.receiveShadow=material===metal || material===leaves;
    scene.add(batch);
  }
  const points=new T.BufferGeometry();
  const coords=Float32Array.from({length:2100},(_,i)=>i%3===1?random()*9:random()*96-48);
  points.setAttribute('position',new T.BufferAttribute(coords,3));
  const pollen = new T.Points(points,new T.PointsMaterial({color:0xffe6a3,size:.042,transparent:true,opacity:.8,depthWrite:false}));
  scene.add(pollen);
  const shade=(day,blue)=>new T.Color(day).lerp(new T.Color(blue),night);
  scene.fog=new T.FogExp2(shade(0xd38c80,0x354473),.015);
  const ambient=new T.HemisphereLight(shade(0xfff0ff,0xabbaff),shade(0xa7bef8,0x8e88ce),1.55-.42*night);
  scene.add(ambient);
  const key=new T.DirectionalLight(shade(0xffd6a0,0x8acaef),3.3-1.22*night);
  const lighting=sky.material.uniforms;
  const dusk=sun.clone(),rise=new T.Vector3(-.25,.25,-1).normalize();
  const mist=scene.fog.color.clone(),sunset=key.color.clone(),upper=ambient.color.clone();
  const morning=new T.Color(0xfff0d7),haze=new T.Color(0xb6cfe3);
  key.position.set(sun.x*52,47-night*15,sun.z*52);
  // One moving fill instead of twelve point lights with identical falloff.
  const lantern = new T.PointLight(0xffb35a,night*33,12,2);
  if(night) scene.add(lantern);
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
      part(box,brass,0,5.64,side*1.41,1.98,.075,.09).rotation.y=-.43;
      part(box,brass,0,1.89,side*1.41,3.23,.075,.09).rotation.y=-.43;
      part(box,hull,0,1.24,side*2.96,1.53,.47,.74);
      part(box,glow,0,1.54,side*2.96,.97,.18,.61);
      for(let j=-2;j<3;j++) part(box,glow,side*1.38,.73,j,.11,.14,.28);
    }
    ship.rotation.y=1.23;
    ships.push(ship); scene.add(ship);
  }
  // The tow line joins the two hulls until the rope snaps in chapter III.
  const towing=wins>=6&&wins<11;
  const rope=new T.Mesh(new T.CylinderGeometry(.053,.053,1,7),bright(0xffcc75));
  const stern=new T.Vector3(), bow=new T.Vector3(), axis=new T.Vector3(0,1,0);
  rope.visible=towing;
  scene.add(rope);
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
  return function animate(camera, t, ending, dawn=0, aerial=false) {
    scene.fog.density=aerial ? (camera.aspect<.82 ? .0022 : .005) : .015;
    if(lighting.dawn.value!==dawn) {
      lighting.dawn.value=dawn;
      lighting.night.value=night*(1-dawn);
      sun.lerpVectors(dusk,rise,dawn).normalize();
      scene.fog.color.lerpColors(mist,haze,dawn);
      ambient.color.lerpColors(upper,haze,dawn);
      ambient.intensity=1.55-.42*lighting.night.value;
      key.color.lerpColors(sunset,morning,dawn);
      key.intensity=3.3-1.22*lighting.night.value;
      key.position.set(sun.x*52,47-lighting.night.value*15,sun.z*52);
      lantern.intensity=lighting.night.value*33;
    }
    signals.visible=ending==='tide' && dawn<1;
    goldBeam.visible=ending==='dawn' && dawn<1;
    goldBeam.material.opacity=.72*(1-dawn);
    rings[2].visible=ending!=='tide';
    rings[2].scale.setScalar(ending==='dawn'?1.2:1);
    for(const [j,ship] of ships.entries()) {
      const x=4-j*9+Math.sin(.09*t)*1.1,z=-22-j*2;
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
      c.material.color.setHex(found.includes(archives[i].id)?0x9ca6c0:0x85ffff);
    });
    sky.position.copy(camera.position);
    lantern.position.copy(camera.position);
    lantern.position.y+=1;
    pollen.position.set(Math.sin(t*.13)*2,Math.cos(t*.3)*.65,-13);
    rings.forEach((g,i)=>{g.rotation.y=t*.43+i; g.rotation.z=Math.sin(t*.6)*.23;});
  };
}
