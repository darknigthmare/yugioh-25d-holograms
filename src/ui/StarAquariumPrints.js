import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { cityLetters } from './StarMedia.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { aquariumSite } from '../content/StarCircuit.js';

const cells={
  entry:[0,0,752,129],return:[0,135,752,129],
  marine:[0,270,752,94],duel:[0,370,752,94],
  lagoon:[0,470,752,122],gate:[0,598,433,82],access:[0,686,433,82],
  info:[760,0,264,317],arena:[760,323,264,321],
  terrain:[0,774,169,248],first:[177,774,169,248],second:[354,774,169,248],
  edition:[534,774,490,248],map:[440,598,312,169],flag:[760,650,264,118]
};
const navy='#052441',glacier='#206392',cyan='#2ddde8',cream='#fffdef',
  vermilion='#b5273c',yellow='#ffd24c',aqua='#018593',surf='#024974';

function paint(ctx,jp,logo,images){
  function rect(x,y,w,h,tint){
    ctx.fillStyle=tint;ctx.fillRect(x,y,w,h);
  }
  function text(str,x,y,size,color=cream,width=620,align='center'){
    ctx.fillStyle=color;
    ctx.textBaseline='middle';
    ctx.textAlign=align;
    ctx.font=`700 ${size}px ${jp?'CityJP, ':''}sans-serif`;
    ctx.fillText(str,x,y,width);
  }
  function disc(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  function line(x,y,a,b,w,color){
    ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
  }
  function area(key,tint,fn){
    const [x,y,w,h]=cells[key];
    ctx.save();ctx.translate(x,y);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    rect(0,0,w,h,tint);
    fn(w,h);
    ctx.restore();
  }
  function ribbon(x,y,w,h,dx,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);
    ctx.lineTo(x+w+dx,y+h);ctx.lineTo(x+dx,y+h);
    ctx.fill();
  }
  function waves(x,y,w,n=3){
    for(let i=0;i<n;i++){
      ctx.strokeStyle=i%2?'#9cfbf3':cyan;
      ctx.lineWidth=5;ctx.beginPath();
      for(let j=0;j<=32;j++)ctx.lineTo(x+w*j/32,y+i*11+8*Math.sin(.356*j+.2*i));
      ctx.stroke();
    }
  }
  function fish(x,y,r,color){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(-.51,0);ctx.lineTo(-1,-.44);ctx.lineTo(-.92,0);
    ctx.lineTo(-1,.44);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.ellipse(.13,0,.8,.44,0,0,Math.PI*2);ctx.fill();
    disc(.52,-.088,.091,navy);
    ctx.restore();
  }
  function brand(x,y,w){
    if(logo)ctx.drawImage(logo,x,y,w,w/3);
    else text('DUEL',x+w*.5,y+w*.16,w*.21,cream,w*.9);
  }
  area('entry',navy,()=>{
    ribbon(0,0,169,129,-58,surf);
    ribbon(176,0,7,129,-58,cyan);
    ribbon(578,0,261,129,-57,aqua);
    fish(69,47,45,yellow);fish(97,77,22,cream);
    waves(12,101,96,2);
    text(jp?'水　族　館':'AQUARIUM',350,50,78,cream,326);
    text(jp?'A Q U A R I U M':'PARC MARIN',347,105,24,cyan,316);
    text(jp?'海洋公園':'BAIE OUEST',641,46,34,cream,171);
    text('B A I E   O U E S T',641,84,20,cream,181);
    rect(0,122,752,7,cyan);
  });
  area('return',surf,()=>{
    ribbon(511,0,320,129,-51,navy);
    text(jp?'出口   灯籠港':'SORTIE',263,54,57,cream,417);
    text('PONT OUEST   /   PORT DES LANTERNES',247,103,20,cream,422);
    text('M 01',632,64,59,yellow,167);
  });
  area('marine',navy,()=>{
    ribbon(-22,0,174,94,-43,surf);ribbon(158,0,9,94,-44,cyan);
    fish(67,44,43,yellow);
    text(jp?'マリンスタジアム':'STADE MARIN',359,48,52,cream,405);
    waves(578,42,158,3);
  });
  area('duel',navy,()=>{
    ribbon(-17,0,315,94,-54,vermilion);
    ribbon(291,0,8,94,-54,yellow);
    brand(14,8,235);
    text(jp?'決闘者大会':'TOURNOI',494,43,47,cream,276);
    text('DUEL   /   ARÈNE DE LA BAIE',488,80,16,cyan,315);
    for(let i=0;i<4;i++)ribbon(696+i*24,0,14,94,-52,cream);
  });
  area('lagoon',surf,()=>{
    ribbon(-21,0,204,122,-52,aqua);fish(74,49,56,yellow);waves(11,95,111,2);
    text(jp?'海洋公園   /   水族館':'PARC MARIN',458,40,44,cream,496);
    text('BASSIN TROPICAL',436,91,36,yellow,487);
    for(let i=0;i<3;i++)disc(692+i*15,71-i*16,9-i*2,cream);
  });
  area('gate',navy,()=>{
    ribbon(-22,0,121,82,-34,aqua);
    text('01',42,42,38,cream,49);
    text('STADE  MARIN',254,42,38,cream,289);
  });
  area('access',navy,()=>{
    ribbon(-22,0,121,82,-34,vermilion);
    text('02',42,42,38,cream,49);
    text('ARÈNE   /   DUEL',258,42,36,cream,282);
  });
  area('info',navy,()=>{
    rect(0,0,264,78,surf);
    text(jp?'案内':'ACCUEIL',132,42,43,cream,204);
    for(const [i,title] of ['BASSIN TROPICAL','GRAND BASSIN','ARÈNE  /  DUEL'].entries()){
      const y=114+i*64;
      rect(14,y-20,44,41,[aqua,glacier,vermilion][i]);
      text('0'+i,36,y+1,19,cream,34);
      text(title,149,y,17,cream,164);
      line(17,y+32,246,y+32,2,cyan);
    }
    text('ENTRÉE LIBRE',132,295,17,yellow,166);
  });
  area('arena',navy,()=>{
    ribbon(-11,0,192,132,-67,glacier);
    ribbon(191,0,14,132,-67,cyan);
    brand(19,31,224);
    rect(7,128,250,6,cream);
    rect(7,137,250,105,vermilion);
    text(jp?'決闘者大会':'TOURNOI',132,175,35,cream,218);
    text('DUEL À ENJEU',132,218,23,yellow,203);
    text('2 CARTES',132,276,36,cream,216);
  });
  area('map',navy,()=>{
    rect(65,24,208,122,glacier);
    ctx.beginPath();ctx.ellipse(145,84,38,49,0,0,2*Math.PI);
    ctx.fillStyle=cyan;ctx.fill();
    disc(227,84,34,vermilion);
    text('01',145,84,28,navy,53);text('02',227,84,28,cream,52);
    rect(19,53,46,19,cream);rect(53,53,12,53,cream);
    disc(81,85,14,yellow);
    text('00',81,85,16,navy,24);
    for(const d of [0,1])for(let i=0;i<3;i++)rect(116+46*i,11+d*141,34,8,aqua);
  });
  area('flag',surf,()=>{
    ribbon(-17,0,123,118,-39,navy);
    fish(44,58,33,yellow);
    text('UMI',166,48,46,cream,138);
    text('TERRAIN',164,89,20,cream,128);
  });
  area('edition',navy,()=>{
    ribbon(-17,0,201,245,-89,vermilion);
    ribbon(167,0,179,245,-89,surf);
    ribbon(349,0,200,245,-89,glacier);
    brand(56,24,378);
    rect(35,169,420,4,yellow);
    text(jp?'決闘者大会':'TOURNOI',245,210,41,cream,368);
  });
  ['terrain','first','second'].forEach((key,i)=>{
    area(key,navy,(w,h)=>{
      if(images[i])ctx.drawImage(images[i],0,0,w,h);
      else brand(5,(h-w/3)*.5,w-10);
    });
  });
}

// Use the local printings from this opponent's own Deck. Missing artwork
// leaves the tournament mark in its recess. The atlas never fetches a proxy.
export function aquariumAtlas(root,eco,exhibits=[]){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return {panel(){},finish:()=>()=>{}};
  const size=eco?512:1024;
  canvas.width=canvas.height=size;
  ctx.scale(size/1024,size/1024);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?2:4;
  const points=[],indices=[],uv=[];
  const surface=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  function panel(key,x,y,z,w,h,angle=0){
    const [u,v,a,b]=cells[key],n=points.length/3,c=Math.cos(angle),s=Math.sin(angle);
    for(const dy of [-1,1])for(const dx of [-1,1]){
      points.push(x+dx*w*.5*c,y+dy*h*.5,z-dx*w*.5*s);
      uv.push((u+a*.5+dx*(a*.5-1.6))/1024,1-(v+b*.5-dy*(b*.5-1.6))/1024);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  const pending=new Map();
  let active=true;
  onExhibitClose(texture,()=>{
    active=false;
    for(const [image,resolve] of pending){
      image.onload=image.onerror=null;
      image.removeAttribute?.('src');
      resolve(null);
    }
    pending.clear();
  });
  function graphic(path){
    if(!path)return Promise.resolve(null);
    return new Promise(resolve=>{
      const image=new Image();
      pending.set(image,resolve);
      image.onload=image.onerror=()=>{
        pending.delete(image);
        resolve(image.naturalWidth?image:null);
      };
      image.src=path;
    });
  }
  const {opponent,terrain}=aquariumSite;
  const heroes=[terrain.id,'68638985','43793530'];
  // On a direct cut, the local images finish decoding after the first
  // frame. Keep the tournament directions readable in the meantime.
  paint(ctx,false,null,[]);
  const cards=heroes.map(id=>graphic(opponent.opponentDeck.includes(id)&&getLocalCardImagePath(id,'small')));
  exhibits.push(Promise.all([cityLetters(),graphic('/sealed/marque-fr.webp'),...cards])
    .then(([jp,logo,...images])=>{
      if(!active)return;
      paint(ctx,jp,logo,images);
      texture.needsUpdate=true;
    }));
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,surface);
    mesh.name='Aquarium · programme et vitrines';
    root.add(mesh);
    return distance=>{mesh.visible=distance<(eco?69:101);};
  }
  return {panel,finish};
}
