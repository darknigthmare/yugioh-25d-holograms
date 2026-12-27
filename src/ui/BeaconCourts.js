import * as T from 'three';
import { islands,posts } from '../content/BeaconStory.js';

const tau=2*Math.PI;
// Keeps the widest rear footing outside the pedestrian circle.
export const rearOffset=15.98;
const palettes=[
  {field:'#a32e2c',shade:'#561524',silk:'#db5d32',inlay:'#ffda84',stone:'#eed8ab',base:'#252439'},
  {field:'#087569',shade:'#083b41',silk:'#47b895',inlay:'#a2ffe2',stone:'#d0e3c9',base:'#102c37'},
  {field:'#582c87',shade:'#2c184f',silk:'#a970cd',inlay:'#ffc1ff',stone:'#c8c0dc',base:'#252445'}
];
const ink='#20192c',bronze='#ac602f',gilt='#ecb756',polish='#ffedb3';

// All the painted surfaces use the same local coordinate system on
// the three tiles. One atlas, with a gutter between neighbouring faces.
function paint(g,index){
  const {field,shade,silk,inlay,stone,base}=palettes[index];
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function path(points,c,w=0){
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x,y);
    g.closePath();
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else {g.fillStyle=c;g.fill();}
  }
  function disk(r,c,w=0){
    g.beginPath();g.arc(0,0,r,0,tau);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else {g.fillStyle=c;g.fill();}
  }
  function star(r,fill,points=5){
    const outline=[];
    for(let i=0;i<points*2;i++){
      const a=i*Math.PI/points,d=i%2?r*.447:r;
      outline.push([Math.sin(a)*d,-Math.cos(a)*d]);
    }
    path(outline,fill);
    path(outline,polish,Math.max(1,r*.057));
    for(let j=0;j<points*2;j+=2){
      path([[0,0],outline[j],outline[(j+1)%(points*2)]],'#691d2e52');
    }
  }
  function around(count,draw){
    g.save();
    for(let i=0;i<count;i++){draw(i);g.rotate(tau/count);}
    g.restore();
  }
  // Compass points at the harbour, leaves in the echo garden and
  // cut gems at the citadel. These recur from the ground to the pennants.
  function motif(r){
    g.save();g.scale(r/100,r/100);
    if(index===0){
      around(8,i=>{
        const h=i%2?70:96;
        path([[-15,-26],[0,-h],[15,-26]],gilt);
        path([[0,-26],[0,-h],[15,-26]],bronze);
        path([[0,-22],[0,-h+6],[-9,-26]],polish);
      });
    }else if(index===1){
      around(8,()=>{
        g.beginPath();g.moveTo(0,-29);
        g.bezierCurveTo(-31,-41,-23,-73,0,-94);
        g.bezierCurveTo(23,-73,31,-41,0,-29);
        g.fillStyle=silk;g.fill();g.lineWidth=3;g.strokeStyle=gilt;g.stroke();
        path([[0,-85],[-3,-33],[7,-58]],inlay);
      });
    }else{
      around(6,()=>{
        path([[0,-29],[-23,-59],[0,-98],[23,-59]],gilt);
        path([[0,-35],[-17,-59],[0,-91],[17,-59]],inlay);
        path([[0,-35],[-17,-59],[0,-91]],silk);
        path([[0,-35],[0,-71],[17,-59]],field);
      });
    }
    disk(39,gilt);disk(35,base);disk(30,field);star(29,inlay);
    g.restore();
  }
  const relief=g.createLinearGradient(0,0,240,0);
  for(const [t,col] of [[0,bronze],[.067,ink],[.116,gilt],[.19,stone],[.56,'#fff0cf'],[.89,stone],[1,bronze]]){
    relief.addColorStop(t,col);
  }
  // Column inlay. Dry joints, polished metal edges and recessed enamel.
  rect(relief,0,0,240,480);
  for(const y of [62,148,234,320,406]){
    rect('#4c29175e',22,y,198,2);rect('#fff9dcaa',22,y+2,198,2);
  }
  for(const x of [30,39,199,208])rect(bronze,x,0,2,480);
  for(const x of [33,204])rect(polish,x,0,3,480);
  for(const y of [7,363]){
    rect(shade,0,y,240,53);
    rect(gilt,0,y,240,4);rect(gilt,0,y+48,240,4);
    for(let j=0;j<6;j++){
      g.save();g.translate(20+j*40,y+26);star(14,gilt);g.restore();
    }
  }
  const inset=[[120,67],[174,110],[174,319],[120,357],[66,319],[66,110]];
  path(inset,field);path(inset,bronze,11);path(inset,polish,4);
  path([[120,82],[157,118],[157,307],[120,342],[83,307],[83,118]],shade);
  g.save();g.translate(120,211);
  disk(58,gilt);disk(53,base);motif(49);
  for(const d of [-1,1]){
    path([[0,72*d],[13,87*d],[0,113*d],[-13,87*d]],gilt);
    path([[0,79*d],[7,87*d],[0,103*d],[-7,87*d]],inlay);
  }
  g.restore();
  rect(field,0,425,240,42);
  for(let i=0;i<4;i++)path([[60*i,450],[60*i+30,431],[60*i+60,450],[60*i+30,462]],gilt);
  // Woven banner, read from either approach.
  g.save();g.translate(240,0);
  const weave=g.createLinearGradient(0,0,240,0);
  for(let i=0;i<=12;i++)weave.addColorStop(i/12,[shade,field,silk,field][i%4]);
  rect(field,0,0,240,480);
  g.globalAlpha=.48;rect(weave,0,0,240,480);g.globalAlpha=1;
  for(const x of [9,20,218,229])rect(gilt,x,0,3,480);
  for(const y of [19,26,406,414])rect(gilt,0,y,240,3);
  for(let i=0;i<3;i++){
    g.save();g.translate(63+57*i,63);
    star(18,i<=index?polish:bronze);g.restore();
  }
  g.save();g.translate(120,211);
  disk(94,shade);disk(92,gilt,4);disk(84,inlay,1.8);
  motif(81);
  g.restore();
  for(let i=0;i<3;i++){
    const y=317+i*23;
    path([[48,y],[120,y+26],[192,y],[120,y+37]],i===1?inlay:gilt);
  }
  for(let i=0;i<18;i++)rect(i%2?gilt:bronze,3+13.3*i,423,8,57);
  g.restore();
  // Floor compass, then the smaller enamel station beneath each duelist.
  for(const [i,y] of [720,1200].entries()){
    g.save();g.translate(240,y);
    rect(base,-240,-240,480,480);
    disk(231,bronze);disk(225,gilt);disk(220,ink);
    disk(214,i?field:shade);disk(209,gilt,2);
    around(i?20:36,()=>{
      path([[0,-208],[-7,-188],[7,-188]],gilt);
      rect(inlay,-1.7,-212,3.4,11);
    });
    disk(179,base);disk(177,gilt,4);
    if(!i){
      around(12,()=>{
        g.save();g.translate(0,-151);disk(21,field);disk(22,bronze,2);star(16,polish);g.restore();
      });
      disk(122,field);disk(119,gilt,4);disk(108,shade);motif(103);
    }else{
      disk(157,shade);disk(148,silk,5);motif(134);
    }
    g.restore();
  }
  // One extra strip for the volumes behind the columns. The strip is
  // tiled around the towers, the galleries and the market's blind gables.
  g.save();
  g.translate(0,1440);
  rect(index===0?'#693b24':base,0,0,480,480);
  const blocks=[['#d79e74','#d29677','#e6b890'],['#638e7b','#4b796f','#86a47d'],
    ['#414e86','#323f70','#444e79']][index];
  let seed=127;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(let j=0;j<20;j++){
    const y=j*24;
    for(let i=0;i<9;i++){
      const x=i*60-(j%2?30:0),b=Math.max(0,x+1),w=Math.min(480,x+59)-b;
      if(w<=0)continue;
      rect(blocks[Math.floor(rand()*3)],b,y+1,w,22.9);
      rect('#fff8d735',b,y+1,w,1.8);
      rect('#0c153336',b,y+21,w,2);
    }
  }
  for(const x of [18,236,454]){
    rect(base,x,0,12,480);
    rect(bronze,x+1,0,9,480);
    rect(gilt,x+1,0,4,480);
  }
  for(const y of [26,243]){
    rect(shade,0,y,480,44);
    rect(bronze,0,y,480,4);
    rect(gilt,0,y+4,480,2);
    rect(gilt,0,y+37,480,3);
    for(let i=0;i<6;i++){
      g.save();g.translate(40+i*80,y+22);star(11,i%2?gilt:inlay);g.restore();
    }
  }
  for(const x of [79,179,301,401]){
    for(const y of (index===2?[137]:[137,338])){
      g.save();g.translate(x,y);
      const lintel=[[-30,59],[-30,-33],[0,-58],[30,-33],[30,59]];
      path(lintel,shade);path(lintel,index===2?bronze:gilt,4);
      rect(ink,-20,-24,40,67);
      for(const i of [-16,3])for(const j of [-20,11])rect(inlay,i,j,13,26);
      path([[0,-46],[-11,-32],[11,-32]],silk);
      rect(gilt,-32,45,64,5);
      g.restore();
    }
  }
  g.restore();
  // Coarse flecks keep the edge wear visible after mipmapping.
  for(let i=0;i<9800;i++)rect(i%3?'#1e193329':'#fff4c434',rand()*480,rand()*1920,rand()*3+1,rand()*3+1);
}

function enamel(eco) {
  const size=eco?220:416;
  const canvas=document.createElement('canvas');
  canvas.width=size*3;canvas.height=size*4;
  const g=canvas.getContext('2d');
  g.scale(size/480,size/480);
  for(let i=0;i<3;i++){
    paint(g,i);g.translate(480,0);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=eco?2:4;
  return map;
}

// One mesh for all inlays, flags and column faces. Tiny details are
// part of the shared surface texture rather than individual draw calls.
export function courtSurfaces(buildings=[]){
  const positions=[],uv=[],indices=[];
  function vertex(x,y,z,u,v,index){
    positions.push(x,y,z);uv.push((u+index*480)/1440,1-v/1920);
  }
  function strip(index,count,u0,u1,v0,v1,point){
    const start=positions.length/3;
    for(let i=0;i<=count;i++){
      const t=i/count;
      vertex(...point(t,0),u0+(u1-u0)*t,v1,index);
      vertex(...point(t,1),u0+(u1-u0)*t,v0,index);
      const n=start+i*2;
      if(i)indices.push(n-2,n,n-1,n-1,n,n+1);
    }
  }
  function seal(index,x,y,z,r,cy,count){
    const offset=positions.length/3;
    vertex(x,y,z,240,cy,index);
    for(let i=0;i<=count;i++){
      const a=i*tau/count,c=Math.cos(a),s=Math.sin(a);
      vertex(x+s*r,y,z+c*r,240+s*233,cy+c*233,index);
      if(i)indices.push(offset,offset+i,offset+i+1);
    }
  }
  for(const [index,island] of islands.entries()){
    const {x,z}=island;
    seal(index,x,.009,z,2.38,720,56);
    for(const dir of [-1,1]){
      for(const [cx,cz,s] of [[x+dir*3.95,z,1],[x+dir*6,z-rearOffset,1.15+index*.17]]){
        for(let j=0;j<6;j++){
          strip(index,4,4,236,4,476,(t,k)=>{
            const a=(j+t)*tau/6,r=s*(.827-.142*k);
            return [cx+Math.sin(a)*r,s*(.57+3.74*k),cz+Math.cos(a)*r];
          });
        }
      }
      // The folded hem clears a standing traveller even on a diagonal.
      const centre=x+dir*3.08;
      for(const face of [-1,1]){
        strip(index,16,244,476,4,476,(t,k)=>{
          const u=t-.5;
          return [centre+face*1.22*u,k?4.37:2.23+Math.abs(u)*.34,
            z+.95+face*.032+.051*Math.cos(u*6*Math.PI)];
        });
      }
    }
  }
  for(const p of posts)seal(p.region,p.x,.127,p.z,1.102,1200,30);
  for(const {region,x,y,z,r,h,w,angle} of buildings){
    if(w){
      strip(region,1,4,476,1444,1916,(t,k)=>[
        x+w*(t-.5)*Math.cos(angle),y+k*h,z-w*(t-.5)*Math.sin(angle)
      ]);
      continue;
    }
    for(let i=0;i<5;i++){
      strip(region,2,4,476,1444,1916,(t,k)=>{
        const a=tau*(i+t)/5,d=r*(1-.2*k)+.027;
        return [x+Math.sin(a)*d,y+h*k,z+Math.cos(a)*d];
      });
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function paintCourts(scene,eco,buildings){
  const map=enamel(eco);
  const material=new T.MeshStandardMaterial({map,metalness:.17,roughness:.56,
    bumpMap:eco?null:map,bumpScale:.012,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.Mesh(courtSurfaces(buildings),material);
  mesh.name='Les émaux des trois phares';
  mesh.receiveShadow=true;
  scene.add(mesh);
}
