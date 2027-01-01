import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { beaten,venues } from '../content/StarCircuit.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { hobbyShop } from './StarHobbyShop.js';

export const stores=[
  ['packs',-10.5,'Comptoir des boosters','Booster, Deck ou coffret, les ouvertures sont gratuites. Retrouve toutes tes cartes dans ta collection.'],
  ['art',10.5,'Bibliothèque des cartes','Cherche une édition par son nom ou par son numéro. Tu peux aussi consulter tes propres images.'],
  ['monsters',6.19,'Galerie des monstres','Compare les éditions, les niveaux et les illustrations disponibles. Choisis les monstres de ton Deck personnalisé.'],
  ['sigils',14.79,'Magies et Pièges','Cherche un effet et essaie son animation avant de choisir la carte.'],
  ['fields',-15,'Atlas des Terrains','Consulte les Terrains et leurs textes, cherche un nom ou un effet et vérifie leur statut en TCG.'],
  ['tokens',-6,'Galerie des Jetons','Observe les Jetons et les cartes qui peuvent les faire apparaître sur le Terrain.']
].map(([id,x,title,text])=>({id,x,title,text,kind:'store',z:17.98,stand:{x,z:15.72}}));
// A separate stop lets the door open upstairs without stealing the six window actions.
export const shopPortal={...stores[2],title:'Boutique de cartes · 1ᵉʳ étage',upstairs:true,
  x:7.16,z:17.948,stand:{x:7.16,z:15.72}};

export function visitStore(place,state,button){
  const west=place.x<0;
  const merchant=venues[west?1:2];
  return `<section class="city-caption"><small>${merchant.title} · Centre</small>
    <h2>${place.title}</h2><p>${place.text}</p>
    <p>Les Decks du tournoi restent inchangés.</p>
    <nav>${button('browse',place.id==='packs'?'Ouvrir les packs':'Entrer','primary')}
      ${button('shop-enter','Visiter la boutique · 1ᵉʳ étage')}
      ${button('challenge-'+merchant.index,beaten(state,merchant)?'Revanche':'Défier le duelliste')}${button('walk','Repartir')}</nav></section>`;
}
// Miniature foil packs use the same local cover, count and name as
// the corresponding product in the existing collection.
export const counterProducts=['classic','series','duelist','tournament','ots','speed'];
function counter(scene,add,eco){
  if(!globalThis.Image||!globalThis.document)return;
  const picture=document.createElement('canvas'),ctx=picture.getContext('2d');
  if(!ctx)return;
  const w=eco?128:256,h=w*1.5;
  picture.width=w*3;
  picture.height=h*2;
  const map=new T.CanvasTexture(picture);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=eco?1:4;
  const points=[],indices=[],uv=[];
  const colors=['#408fc4','#1d78a9','#9a4f95','#246d44','#ac4349','#cc814b'];
  let disposed=false;
  for(let i=0;i<6;i++){
    const u=i%3,v=Math.floor(i/3),x=-10.5+(1-u)*.835+v*.154,z=18.451+v*.595;
    const y=1.798+v*.373;
    add('box',x,y,z,.701,1.055,.122,0x293d57);
    for(const s of [-1,1]){
      add('box',x,y+s*.5,z-.054,.724,.045,.061,0xc3d3de);
      add('box',x+s*.348,y,z-.065,.019,.997,.026,0x92b5c8);
    }
    for(const dy of [-1,1])for(const dx of [-1,1]){
      points.push(x-.344*dx,y+.492*dy,z-.074);
      uv.push((u+.5+dx*.489)/3,1-(v+.5-dy*.48)/2);
    }
    const p=i*4;
    indices.push(p,p+1,p+2,p+2,p+1,p+3);
    if(!v)add('box',x,1.28,z,.76,.087,.52,0xa5724e);
    else add('box',x,1.47,z,.712,.499,.314,0x725441);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  const packs=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:.5}));
  packs.name='Market · collection samples';
  scene.add(packs);
  onExhibitClose(map,()=>{disposed=true;});
  const image=async url=>{
    const img=new Image();
    img.src=url;
    await img.decode();
    return img;
  };
  return Promise.all([import('../sealed/Products.js'),image('/sealed/marque-fr.webp')]).then(([{PRODUCTS},logo])=>{
    if(disposed)return;
    return Promise.all(counterProducts.map(async(id,i)=>{
      const pack=PRODUCTS.find(p=>p.id===id);
      const art=await image(getLocalCardImagePath(pack.artworkId,'cropped'));
      if(disposed)return;
      ctx.save();
      ctx.translate(i%3*w,Math.floor(i/3)*h);
      ctx.scale(w/256,w/256);
      ctx.fillStyle=colors[i];
      ctx.fillRect(0,0,256,384);
      ctx.drawImage(art,7,48,242,242);
      const sheen=ctx.createLinearGradient(0,0,236,178);
      for(const [stop,color] of [[0,'#0009'],[.46,'#fff5'],[.49,'#fff2'],[.63,'#12205431'],[.92,'#fffae14d'],[1,'#0008']])sheen.addColorStop(stop,color);
      ctx.fillStyle=sheen;
      ctx.fillRect(0,0,256,384);
      ctx.drawImage(logo,26,212,204,68);
      ctx.textAlign='center';
      ctx.fillStyle='#ffefc0';
      ctx.font='bold 16px sans-serif';
      ctx.fillText('ÉDITION FRANÇAISE',128,39);
      ctx.fillStyle='#06142c';
      ctx.fillRect(0,278,256,54);
      ctx.fillStyle='#ffffff';
      ctx.font='bold 24px Georgia, serif';
      ctx.fillText(pack.name.toUpperCase(),128,313,232);
      ctx.font='bold 19px sans-serif';
      ctx.fillText(pack.count+' CARTES PAR PACK',128,356);
      for(let j=0;j<256;j+=4){
        ctx.fillStyle=j%8?'#efeee7':'#6c747c';
        for(const y of [0,364])ctx.fillRect(j,y,4,20);
      }
      ctx.restore();
      map.needsUpdate=true;
    }));
  }).catch(()=>{packs.visible=false;});
}

export function storefronts(scene,add,addLabel,eco,exhibits){
  const samples=counter(scene,add,eco);
  if(samples)exhibits?.push(samples);
  const bounds=new T.Box3();
  const door=new T.Box3(new T.Vector3(shopPortal.x-.736,.018,17.92),new T.Vector3(shopPortal.x+.736,3.185,18.42));
  for(const {x,id} of stores){
    const c=x<0?0xffce80:0x96edff;
    const title={packs:'BOOSTERS',art:'ÉDITIONS',monsters:'MONSTRES',sigils:'MAGIES  ·  PIÈGES',fields:'TERRAINS',tokens:'JETONS'}[id];
    addLabel(id==='monsters'?5.36:x,x<0?.69:3.533,x<0?18.063:17.97,
      id==='monsters'?2.17:3.54,x<0?.693:.543,title,c,Math.PI);
    add('box',x,.029,16.91,2.1,.021,.067,c,0,true);
    for(const s of [-1,1])add('box',x+s*1.14,.033,16.909,.162,.024,.162,c,Math.PI/4,true);
  }
  const hit= (ray,p)=>{
    if(Math.abs(p.x)>19||p.z< -3||p.z>19)return;
    if(ray.intersectsBox(door))return shopPortal;
    for(const v of stores){
      bounds.min.set(v.x-2,0,17.92);
      bounds.max.set(v.x+2,3.91,18.54);
      if(ray.intersectsBox(bounds))return v;
    }
  };
  hit.update=hobbyShop(scene,add,eco,exhibits,shopPortal);
  return hit;
}
