import * as T from 'three';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { onExhibitClose } from './CampaignResources.js';
import { cityLetters } from './StarMedia.js';
import { services,shelfNames } from '../content/StarShop.js';

const inks=['#1453a4','#145f69','#925195','#278257','#b62549','#b17830'];
const paper='#fffbe8',red='#b21d3a',ink='#102031',gold='#ffd994';
const ads=['大会参加受付','デュエル','カードショップ','カードゲーム','大会会場','決闘者大会'];
const pics=[22702055,46986414,74677422,70781052,89631139,23995346,38033121,73915052,40640057,71625222]
  .map(id=>id===73915052?'/tokens/cards/73915052.jpg':getLocalCardImagePath(id,'small'));
export const shelfColors=[0x2353a3,0xba2547,0x196265,0x8c4694,0xc58237,0x1f5393,0xb02c3e];

// Share the ten mounted prints, the wrapping of all fifty products and
// the signs. The gallery has its own texture budget and never starts
// decoding a cover merely because the player walks past a street stall.
export function shopPrints(scene,eco,items,exhibits){
  const pos=[],uv=[],tris=[],attributes=[];
  const texels=2048,ratio=eco?.5:1;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=texels*ratio;
  ctx.scale(ratio,ratio);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:6;
  const pack=i=>[192*(i%10),258*Math.floor(i/10),192,258];
  const photo=i=>[i*151,1294,150,217];
  const strip=i=>[408*(i%5),1516+110*Math.floor(i/5),408,110];
  const service=i=>[1548+i%3*164,1294+109*Math.floor(i/3),162,108];
  const logoRect=[0,1849,615,197];
  const board=[621,1849,819,197];
  const shop=[1444,1849,600,197];
  function tile(x,y,z,w,h,angle,rect,foil=0,tilt=0){
    const c=Math.cos(angle),s=Math.sin(angle),a=Math.cos(tilt),b=Math.sin(tilt);
    const start=pos.length/3, [left,top,rw,rh]=rect;
    for(const dy of [-1,1])for(const dx of [-1,1]){
      const u=dx*w*.5,v=dy*h*.5;
      pos.push(x+u*c+s*v*b,y+v*a,z-u*s+c*v*b);
      uv.push((left+rw*.5+dx*(rw*.5-1.6))/texels,1-(top+rh*.5-dy*(rh*.5-1.6))/texels);
      attributes.push(dx,dy,foil,angle);
    }
    tris.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('stock',new T.Float32BufferAttribute(attributes,4));
    geo.setIndex(tris);
    const mat=new T.ShaderMaterial({
      uniforms:{paper:{value:texture},light:{value:0}},toneMapped:false,
      vertexShader:`
        attribute vec4 stock;
        varying vec2 art,p;
        varying vec3 look;
        varying float finish;
        void main(){
          p=stock.xy;
          art=uv;
          finish=stock.z;
          vec3 q=(modelMatrix*vec4(position,1.)).xyz;
          vec3 eye=cameraPosition-q;
          float c=cos(stock.w),s=sin(stock.w);
          look=normalize(vec3(c*eye.x-s*eye.z,eye.y,s*eye.x+c*eye.z));
          gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
        }`,
      fragmentShader:`
        uniform sampler2D paper;
        uniform float light;
        varying vec2 art,p;
        varying vec3 look;
        varying float finish;
        float shine(float a,float size){return size/(size+a*a);}
        void main(){
          vec4 texel=texture2D(paper,art);
          if(texel.a<.32)discard;
          vec3 c=texel.rgb;
          if(finish>0.){
            float fold=sin(21.*p.x+sin(4.*p.y))+sin(19.*p.y+p.x*.72);
            float slope=.69*p.x+.23*p.y+.86*look.x+.21*look.y;
            slope+=light*.17+(finish==1.?.017:.003)*fold;
            float rim=pow(1.-clamp(abs(look.z),0.,1.),3.);
            float crimp=step(.876,abs(p.y))*float(finish==1.);
            c*=1.-.24*crimp*(1.-cos(104.*p.x));
            c+=vec3(.454,.57,.64)*(.05+.43*crimp)*shine(slope-.231,.036);
            vec3 peel=.64+.36*cos(6.283*(vec3(.13,.41,.69)+slope*.96+.33*p.y));
            c+=peel*(.31*shine(slope-.117,.0011)+.26*rim+.118*shine(slope+.34,.048));
          }
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`
    });
    mat.map=texture;
    const mesh=new T.Mesh(geo,mat);
    mesh.name='Boutique · produits et enseignes';
    scene.add(mesh);
    return t=>{mat.uniforms.light.value=Math.sin(t*.736);};
  }
  let revision=0;
  let closed=false;
  const cache=new Map(),pending=new Set();
  function load(src){
    if(!src)return Promise.resolve(null);
    if(!cache.has(src)){
      const img=new Image();
      pending.add(img);
      img.src=src;
      cache.set(src,img.decode().then(()=>img,()=>null).finally(()=>pending.delete(img)));
    }
    return cache.get(src);
  }
  onExhibitClose(texture,()=>{
    closed=true;
    for(const image of pending)image.removeAttribute?.('src');
    pending.clear();
    cache.clear();
  });
  function label(msg,x,y,width,size,color=paper,jp=false){
    ctx.fillStyle=color;
    ctx.font='700 '+size+'px '+(jp?'CityJP,':'')+'sans-serif';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.fillText(msg,x,y,width);
  }
  function begin([x,y,w,h],color){
    ctx.save();ctx.translate(x,y);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
  }
  function cover(item,art,brand){
    const {index,print:p,product}=item;
    const theme=inks[product.theme];
    begin(pack(index),theme);
    if(art)ctx.drawImage(art,5,21,182,182);
    const light=ctx.createLinearGradient(0,0,192,42);
    for(const [a,c] of [[0,'#0008'],[.11,'#ffffff27'],[.35,'#03223532'],[.57,'#fff2'],[1,'#0007']])
      light.addColorStop(a,c);
    ctx.fillStyle=light;
    ctx.fillRect(0,0,192,258);
    if(product.kind==='booster'){
      for(let x=0;x<192;x+=4){
        ctx.fillStyle=x%8?'#dce1df':'#8c8a83';
        for(const y of [0,245])ctx.fillRect(x,y,4,13);
      }
    }else{
      ctx.strokeStyle='#ffda99';ctx.lineWidth=3;ctx.strokeRect(4,4,184,250);
    }
    ctx.fillStyle=ink;ctx.fillRect(6,185,180,51);
    ctx.fillStyle=red;ctx.fillRect(114,23,71,15);
    label('SIMULATION',150,31,66,11);
    if(brand)ctx.drawImage(brand,22,141,148,48);
    label(p.name.toUpperCase(),96,200,170,17,gold);
    label(product.format.toUpperCase(),96,217,172,13);
    label(p.count+' CARTE'+(p.count===1?'':'S'),96,231,141,11);
    ctx.restore();
  }
  function signs(jp,brand){
    const names=[...shelfNames,...services.map(s=>s.title),'Club de Duel','Sortie'];
    for(const [i,name] of names.entries()){
      begin(strip(i),i<7?'#'+shelfColors[i].toString(16).padStart(6,'0'):i===14?red:ink);
      ctx.fillStyle=paper;
      ctx.fillRect(3,3,402,4);ctx.fillRect(3,103,402,4);
      label(name.toUpperCase(),204,56,368,46);
      ctx.restore();
    }
    for(const [i,name] of ads.entries()){
      begin(service(i),i%2?ink:red);
      label(jp?name:'DUEL',81,54,151,35,paper,jp);
      ctx.restore();
    }
    begin(logoRect,'#941333');
    if(brand)ctx.drawImage(brand,3,1,607,196);
    ctx.restore();
    begin(board,ink);
    label(jp?'カードショップ':'BOUTIQUE',410,65,737,85,paper,jp);
    label('DUEL　 /　 CARD SHOP',410,146,676,53,gold);
    ctx.restore();
    begin(shop,red);
    label(jp?'デュエル大会':'TOURNOI',300,57,531,81,paper,jp);
    label('DÉFIS DU CLUB',300,142,522,52,gold);
    ctx.restore();
  }
  async function paint(){
    const pass=++revision;
    const current=()=>!closed&&pass===revision;
    // The shop is usable on its opening frame. Each product already has
    // its actual label and format even if a single scan is slow or missing.
    const brand=load('/sealed/marque-fr.webp');
    signs(false,null);
    const jobs=[Promise.all([cityLetters(),brand]).then(([jp,logo])=>{
      if(!current())return;
      signs(jp,logo);
      texture.needsUpdate=true;
    })];
    for(const [i,src] of pics.entries()){
      jobs.push(load(src).then(scan=>{
        if(!current()||!scan)return;
        begin(photo(i),ink);
        ctx.drawImage(scan,0,0,150,217);
        ctx.restore();
        texture.needsUpdate=true;
      }));
    }
    let printed=0;
    for(const item of items){
      cover(item,null,null);
      const art=load(getLocalCardImagePath(item.print.artworkId,'cropped'));
      jobs.push(Promise.all([art,brand]).then(([image,logo])=>{
        if(!current())return;
        cover(item,image,logo);
        // Batch uploads of the 2048px texture as the products appear.
        if(++printed%8===0)texture.needsUpdate=true;
      }));
    }
    texture.needsUpdate=true;
    await Promise.all(jobs);
    if(!current())return;
    texture.needsUpdate=true;
    // Keep only the painted atlas. Promise results otherwise retain all
    // fifty source images for the lifetime of a warm shop.
    cache.clear();
  }
  return {tile,strip,photo,pack,brand:logoRect,board,shop,service,finish,
    refresh(next){
      items=next;
      const task=paint().catch(()=>{});
      exhibits?.push(task);
    }};
}
