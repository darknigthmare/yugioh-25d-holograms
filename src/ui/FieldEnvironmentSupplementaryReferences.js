import {SUPPLEMENTARY_FIELD_REFERENCE_ART} from '../core/native/SupplementaryFieldReferenceArt.js';

// Observations of the five unchanged local JPGs. The duel corridor requires a
// peripheral adaptation; the painted creatures, lettering and sigils stay art.
const observations = [
 ['24056179','capsule-stepped-chess-mountains','arena-stadium',
  ['#73a96b','#b78060','#70ac70','#fff49a','#784d3e','#d7ecc3'],
  ['green square-tiled game board with rose-brown stepped mountain pieces',
   'asymmetric pointed peaks within stacked square bases; numbered capsules remain in the source']],
 ['101403056','reindsurm-rib-vault-and-egg-nest','forest',
  ['#82a67b','#9c9472','#658b53','#d5d9fa','#54523c','#d6e9e3'],
  ['repeated enormous curved fossil ribs joined by a segmented overhead spine',
   'moss and hanging vines around a pale blue forest opening; three violet eggs on broken ochre stone']],
 ['101403059','winter-raven-curled-root-oculus','forest',
  ['#302d63','#675b86','#3a496c','#bdedff','#484064','#effbff'],
  ['violet roots curl inward around a large irregular pale cyan sky opening',
   'small angular ice shards and cyan motes; upside-down creature and distant ravens remain painted']],
 ['101403062','salamangreat-flame-hall-and-rings','temple-sanctuary',
  ['#6b151c','#85232b','#b63722','#fff48b','#35151e','#fff4df'],
  ['dark red fluted hall columns behind a circular pink white ritual floor',
   'broad yellow central light column and rising orange flames; figure and written glyphs remain painted']],
 ['101403071','autumn-maples-pagoda-and-reeds','forest',
  ['#8c5a3f','#98734c','#dd3a2f','#ffd48b','#402d2a','#e9c880'],
  ['red orange maple canopy and dark horizontal branches framing a gold sunset',
   'two dark tiered temple roofs beyond dense red shrubs and arching golden reeds; calligraphy stays painted']]
];

export const SUPPLEMENTARY_FIELD_GEOMETRY_REFERENCES=Object.freeze(Object.fromEntries(
 observations.map(([cardId,landmark,family,colors,motifs])=>{
  const source=SUPPLEMENTARY_FIELD_REFERENCE_ART[cardId];
  return [cardId,Object.freeze({cardId,landmark,family,name:source.name,
   printedPasscode:source.printedPasscode??cardId,sourceUrl:source.cropped.sourceUrl,
   assetPath:`/environments/field-art/${cardId}.jpg`,sha256:source.cropped.sha256,
   motifs:Object.freeze(motifs),
   palette:Object.freeze(Object.fromEntries(['ground','stone','foliage','accent','wood','foam'].map((key,i)=>[key,colors[i]])))})];
 })));
export const SUPPLEMENTARY_CARD_LANDMARKS=Object.freeze(Object.fromEntries(
 Object.values(SUPPLEMENTARY_FIELD_GEOMETRY_REFERENCES).map(p=>[p.cardId,p.landmark])));

export function createSupplementaryReferenceGeometry(ctx){
 if(!Object.hasOwn(SUPPLEMENTARY_CARD_LANDMARKS,ctx.profile.cardId))return false;
 const {THREE,profile,materials:m,material,geometry,add,block,beam,curvedTube,rock,crown,cylinder,ring,random}=ctx;
 const sphere=geometry('supplementary-sphere',()=>new THREE.SphereGeometry(1,20,16));
 const tubeShapes=new Map();
 const tube=(name,mat,path,radii,segments,position=[0,0,0],scale=[1,1,1],rotation=[0,0,0])=>{
  let mesh;
  if(tubeShapes.has(name))mesh=add(name,tubeShapes.get(name),mat,position,scale,rotation);
  else{mesh=curvedTube(name,mat,path,radii,segments);tubeShapes.set(name,mesh.geometry);
   mesh.position.set(...position);mesh.scale.set(...scale);mesh.rotation.set(...rotation);}
  return mesh;
 };
 const roof=()=>geometry('supplementary-upturned-temple-roof',()=>{
  const g=new THREE.BoxGeometry(1,1,1,24,1,2),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i));p.setY(i,.48-x*1.1+Math.pow(x*2,8)*.26-(p.getY(i)>0?0:.1));
  }
  p.needsUpdate=true;g.computeVertexNormals();g.userData.upturnedTempleRoof=true;return g;
 });
 const flame=()=>geometry('supplementary-curled-flame',()=>{
  const outline=[0,-.5,-.35,-.4,-.48,-.15,-.3,.04,-.42,.27,-.23,.17,-.18,.54,.01,.34,.18,.66,.13,.3,.36,.4,.24,.08,.42,-.04,.34,-.29,.17,-.45],vertices=[];
  for(const angle of [0,Math.PI/2])for(let i=0;i<outline.length/2;i++){
   const j=(i+1)%(outline.length/2),x=outline[i*2],nx=outline[j*2];
   vertices.push(0,-.15,0,x*Math.cos(angle),outline[i*2+1],x*Math.sin(angle),nx*Math.cos(angle),outline[j*2+1],nx*Math.sin(angle));
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();g.userData.curledFlame=true;return g;
 });
 switch(profile.cardId){
  case '24056179':{
   m.capsuleGrid=material('#467c54');
   for(const side of [-1,1]){
    block('capsule-green-square-gameboard',m.ground,side*18,-.25,-6,12,.5,29);
    for(let i=0;i<6;i++)block('capsule-gameboard-long-grid-line',m.capsuleGrid,side*18,-.005,-18+i*5,12,.025,.06);
    for(let i=0;i<3;i++)block('capsule-gameboard-cross-grid-line',m.capsuleGrid,side*18+(i-1)*4,.005,-6,.06,.025,29);
    for(const [x,z,height]of [[side*18,-13,4.7],[side*19,3,3.8]]){
     for(let step=0;step<4;step++)block('capsule-square-stepped-mountain-base',m.stone,x,.2+step*.37,z,6-step*.6,.38,5.6-step*.6);
     const peak=geometry('capsule-asymmetric-pointed-rock',()=>{
      const g=new THREE.ConeGeometry(1,1,5,1),p=g.attributes.position;
      for(let i=0;i<p.count;i++)if(p.getY(i)>.49)p.setX(i,p.getX(i)-.28);
      g.computeVertexNormals();g.userData.asymmetricMountainPeak=true;return g;
     });
     add('capsule-angular-mountain-piece',peak,m.wood,[x,1.4+height/2,z],[2.3,height,2.1]);
     add('capsule-mountain-side-crag',peak,m.stone,[x+side*1.5,2.3,z+.8],[1.2,2.3,1]);
    }
   }
   // Numbered capsule creatures remain in the unchanged illustration.
   for(let i=0;i<4;i++)block('capsule-rear-rose-board-edge',m.stone,(i-1.5)*9,.3,-31,9,.6,1.1);
   break;
  }
  case '101403056':{
   m.egg=material('#5d559d',{roughness:.5});m.eggPlate=material('#bbb4e2',{roughness:.5,side:THREE.DoubleSide});
   const eggPlate=geometry('reindsurm-pointed-egg-shell-plate',()=>{
    const vertices=[],indices=[],rows=16,columns=4;
    for(let row=0;row<=rows;row++){
     const t=row/rows,y=(t-.5)*1.96,r=Math.sqrt(1-y*y)*1.018;
     for(let column=0;column<=columns;column++){
      const a=(column/columns-.5)*.8*Math.sin(Math.PI*t);
      vertices.push(Math.sin(a)*r,y,Math.cos(a)*r);
     }
    }
    for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
     const a=row*(columns+1)+column,b=a+columns+1;indices.push(a,b,a+1,a+1,b,b+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();g.userData.pointedEggPlate=true;return g;
   });
   const egg=(name,position,scale)=>{
    add(name,sphere,m.egg,position,scale);
    for(let i=0;i<8;i++)add('reindsurm-overlapping-pointed-shell-plate',eggPlate,m.eggPlate,position,scale,[0,i*Math.PI/4,0]);
   };
   for(let rib=0;rib<5;rib++){
    const z=-25-rib*3.1,r=17-rib*1.4;
    tube('reindsurm-continuous-fossil-rib',m.stone,t=>{
     const a=t*Math.PI;return[Math.cos(a)*17,Math.sin(a)*15,0];
    },()=>[.63,.8],48,[0,1,z],[r/17,(15-rib*.8)/15,1]);
    add('reindsurm-segmented-overhead-spine',sphere,m.wood,[0,16-rib*.8,z],[1.15,.85,1.9]);
   }
   for(const side of [-1,1]){
    for(let i=0;i<4;i++){
     add('reindsurm-low-green-forest',crown,m.leaves,[side*(19+i*.6),2.1,-19+i*7],[4.3,2.7,3.3]);
     tube('reindsurm-side-curved-rib',m.stone,t=>[23-8*Math.sin(t*Math.PI*.65),t*14,0],()=>[.65,.85],32,[0,0,-12+i*7],[side,1,1]);
     beam('reindsurm-hanging-vine',[side*(18+i*.9),12,-24-i*2.7],[side*(18+i*.9),8.2+i*.4,-24-i*2.7],m.leaves,.045);
    }
    for(let i=0;i<9;i++)add('reindsurm-fractured-nest-stone',rock,m.stone,[side*17+(random()-.5)*7,.4+random()*.5,-8+(random()-.5)*7],[.7+random()*.6,.45+random()*.5,.7+random()], [0,random()*6,.1]);
    egg('reindsurm-violet-egg-shell',[side*17,2.1,-8],[1.25,1.8,1.2]);
    for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7;
     beam('reindsurm-radial-nest-twig',[side*17+Math.cos(a),.3,-8+Math.sin(a)],
      [side*17+Math.cos(a)*2.1,.2,-8+Math.sin(a)*2.1],m.wood,.11);
    }
   }
   egg('reindsurm-third-violet-egg-shell',[0,2.3,-29],[1.8,2.3,1.65]);
   break;
  }
  case '101403059':{
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    tube('winter-raven-inward-curling-root',m.wood,t=>{
     const angle=t*1.32,r=15-5*t;
     return[Math.cos(angle)*r,Math.sin(angle)*r,Math.sin(t*Math.PI)*1.7];
    },t=>[1.2*(1-t)+.1,1.1*(1-t)+.08],40,[0,14,-29],[1,1,1],[0,0,a]);
    const x=Math.cos(a)*17,y=14+Math.sin(a)*13;
    add('winter-raven-angular-ice-shard',crown,m.ice,[x,y,-27],[.28,.9,.13],[0,0,a]);
    add('winter-raven-small-cyan-mote',sphere,m.light,[Math.cos(a+.1)*10,14+Math.sin(a+.1)*10,-29],[.1,.1,.1]);
   }
   for(const side of [-1,1])for(let i=0;i<3;i++)tube('winter-raven-side-root-scroll',m.stone,t=>{
    const a=t*5.1,r=3.1-2*t;return[Math.cos(a)*r,Math.sin(a)*r,0];
   },t=>[.5*(1-t)+.06,.65*(1-t)+.05],36,[side*18,2+i*4,-9-i*6],[side,1,1]);
   break;
  }
  case '101403062':{
   m.lava.side=THREE.DoubleSide;m.light.side=THREE.DoubleSide;
   m.ritualPink=material('#eb52a2',{emissive:'#d63578',emissiveIntensity:.3});
   const fire=(name,position,scale,rotation=[0,0,0])=>{
    add(name,flame(),m.lava,position,scale,rotation);
    add('salamangreat-nested-yellow-flame-tongue',flame(),m.light,[position[0],position[1]-.25,position[2]+.025],scale.map(v=>v*.55),rotation);
   };
   for(const [i,x]of[-18,-12,-6,6,12,18].entries()){
    const z=-33-Math.abs(x)*.08;
    add('salamangreat-fluted-red-hall-column',cylinder,m.stone,[x,10,z],[.85,20,.85]);
    for(let flute=0;flute<5;flute++){
     const a=(flute+1)*Math.PI/6;
     beam('salamangreat-column-dark-flute',[x+Math.cos(a)*.87,.5,z+Math.sin(a)*.87],[x+Math.cos(a)*.87,19.5,z+Math.sin(a)*.87],m.wood,.045);
    }
    block('salamangreat-hall-capital',m.wood,x,20,z,2.2,.65,2.1);
    fire('salamangreat-rising-curled-flame',[x,3.5+(i%2),z+2],[1.6,7,1]);
   }
   for(const radius of [4.5,6.1,7.6])add('salamangreat-concentric-ritual-ring',ring,m.paper,[0,.25,-29],[radius,radius,radius],[-Math.PI/2,0,0]);
   const broadRing=geometry('salamangreat-broad-pink-floor-ring',()=>new THREE.TorusGeometry(1,.075,6,64));
   for(const radius of [5.1,6.85])add('salamangreat-broad-pink-ritual-band',broadRing,m.ritualPink,[0,.12,-29],[radius,radius,.65],[-Math.PI/2,0,0]);
   add('salamangreat-yellow-central-light-column',cylinder,m.light,[0,11,-29],[2.4,22,2.4]);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    fire('salamangreat-floor-orange-flame',[Math.cos(a)*9,2.1,-29+Math.sin(a)*7],[1.3,4.2,.9],[0,a,0]);
   }
   for(const side of [-1,1])for(let i=0;i<7;i++)fire('salamangreat-peripheral-flame-wall',[side*(17+(i%2)),2.3,-15+i*4.5],[1.8,4.6,1],[0,side*.4,0]);
   break;
  }
  case '101403071':{
   const maple=geometry('autumn-seven-point-maple-leaf',()=>{
    const points=[0,.58,.13,.22,.46,.38,.34,.06,.55,-.03,.22,-.15,.17,-.46,0,-.28,-.17,-.46,-.22,-.15,-.55,-.03,-.34,.06,-.46,.38,-.13,.22],vertices=[];
    for(let i=0;i<points.length/2;i++){const j=(i+1)%(points.length/2);vertices.push(0,0,0,points[i*2],points[i*2+1],0,points[j*2],points[j*2+1],0);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.userData.mapleLeaf=true;return g;
   });
   m.leaves.side=THREE.DoubleSide;
   const mapleCloud=geometry('autumn-ragged-pointed-maple-canopy',()=>{
    const vertices=[],leaf=maple.attributes.position;
    for(let i=0;i<40;i++){
     const a=i*2.399963,r=Math.sqrt((i+.5)/40),x=Math.cos(a)*r,y=Math.sin(a)*r*.55,z=Math.sin(i*1.7)*.35;
     const tilt=Math.sin(i*3.1)*.7,size=.23+((i*17)%11)/50;
     for(let j=0;j<leaf.count;j++){
      const lx=leaf.getX(j)*size,ly=leaf.getY(j)*size;
      vertices.push(x+lx*Math.cos(tilt)-ly*Math.sin(tilt),y+lx*Math.sin(tilt)+ly*Math.cos(tilt),z);
     }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.userData.pointedMapleCanopy=true;return g;
   });
   for(const [x,y,z,scale]of[[-20,0,-6,1],[-18,0,7,.7],[19,0,-14,.7]]){
    beam('autumn-dark-maple-trunk',[x,y,z],[x+scale,y+12*scale,z],m.wood,.38*scale);
    for(let b=0;b<5;b++){
     const end=[x+(b%2?1:-1)*scale*(2+b*.4),y+(8+b)*scale,z+(b-2)*scale];
     beam('autumn-long-horizontal-maple-branch',[x+scale,y+(6+b)*scale,z],end,m.wood,.14*scale);
     add('autumn-red-maple-canopy',mapleCloud,m.leaves,end,[2.6*scale,2.6*scale,2.4*scale]);
     for(let leaf=0;leaf<3;leaf++)add('autumn-pointed-maple-leaf',maple,m.leaves,[end[0]+(leaf-1)*scale,end[1]-.7*scale,end[2]+2.5*scale],[scale,scale,scale],[0,0,(random()-.5)*2]);
    }
   }
   for(const [x,z,tiers]of[[-5,-31,2],[6,-34,1]]){
    block('autumn-dark-temple-body',m.wood,x,3,z,7,6,5.7);
    for(let tier=0;tier<tiers;tier++){
     block('autumn-temple-upper-wall',m.stone,x,6+tier*2.7,z,6-tier*1.2,1.8,4.6-tier*.8);
     add('autumn-upturned-tiered-roof',roof(),m.wood,[x,7+tier*2.7,z],[9-tier*1.5,2.1,6.8-tier*.8]);
     beam('autumn-gold-roof-ridge',[x-4+tier*.7,8+tier*2.7,z],[x+4-tier*.7,8+tier*2.7,z],m.stone,.1);
    }
    for(const offset of [-2,0,2])block('autumn-narrow-temple-door',m.stone,x+offset,2.6,z+2.9,.12,4.2,.06);
   }
   for(const side of [-1,1])for(let reed=0;reed<10;reed++){
    const x=side*(15+random()*8),z=-9+random()*22,height=1.8+random()*1.7;
    tube('autumn-arching-golden-reed',m.paper,t=>[t*t*1.3,t,t*.4],()=>[.025,.025],12,[x,0,z],[side,height,1]);
    beam('autumn-long-golden-reed-plume',[x+side, height*.85,z+.3],[x+side*1.5,height+.35,z+.5],m.stone,.09);
   }
   break;
  }
 }
 return true;
}
