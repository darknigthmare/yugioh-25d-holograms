import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { posters } from '../content/StarPosters.js';
import { shoreDisplays,shoreImages,paintShore } from './StarQuarterMedia.js';

// All screens are printed into the same local atlas. The railway and the
// walkable gallery sit between the two screens carrying the sponsor mark.
const ink='#0b1c34',paper='#f2f5ee',blue='#0877bb',red='#b30e29';
const ads=[
  ['デュエル','DUEL',red],['カード','CARTES',blue],
  ['アリーナ','ARÈNE',ink],['ゲーム','JEUX','#00656b'],
  ['決闘者大会','TOURNOI',red],['中央駅','GARE',blue],
  ['博物館','MUSÉE','#754533'],['時計台','HORLOGE','#143767']
];
const districtFont='CityJP';
let font;
export function cityLetters(){
  if(!globalThis.FontFace||!globalThis.document?.fonts)return Promise.resolve(false);
  font??=new FontFace(districtFont,'url("/fonts/city-jp.woff")',{weight:'700'}).load()
    .then(face=>{document.fonts.add(face);return true;},()=>false);
  return font;
}

export function plazaScreens({scene,add,eco,state,exhibits}){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return;
  const scale=eco?.5:1;
  const size=2048;
  canvas.width=size*scale;canvas.height=size*scale;
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  const points=[],uv=[],indices=[];
  const sides=[-1,1];
  function screen(x,y,z,w,h,angle,[a,b,width,height],frame=false){
    const c=Math.cos(angle),s=Math.sin(angle);
    const start=points.length/3;
    if(frame){
      add('box',x-.116*s,y,z-.116*c,w+.176,h+.174,.21,0x29394d,angle);
      for(const sign of sides){
        add('box',x+sign*c*(w*.5+.054),y,z-sign*s*(w*.5+.054),.034,h+.09,.08,0xb7d2dd,angle);
        add('box',x-.072*s,y+sign*(h*.5+.083),z-.072*c,w+.29,.054,.21,0xdbe4df,angle);
      }
    }
    for(const dy of [-1,1])for(const dx of [-1,1]){
      points.push(x+dx*w*.5*c,y+dy*h*.5,z-dx*w*.5*s);
      uv.push((a+width*.5+dx*(width*.5-2))/size,1-(b+height*.5-dy*(height*.5-2))/size);
    }
    indices.push(start,start+1,start+2,start+2,start+1,start+3);
  }

  const banner=[0,0,1536,384],club=[0,392,728,244];
  const cards=[5,4,0,3,7,9,1,2],card=i=>[768+i%4*192,390+Math.floor(i/4)*281,186,273];
  const ad=i=>[i*108,970,102,550];
  const poster=[0,652,740,292],venue=[872,976,654,270],depart=[872,1258,654,263];
  screen(0,13.7,-18.475,15.77,3.98,0,banner);
  screen(0,6.41,20.23,9.79,3.28,Math.PI,club,true);
  for(const s of sides){
    const i=+(s>0);
    // Both Museum cabinets share the original card prints from the west facade.
    screen(-23.75+s*1.827,3.027,6.51,1.485,2.185,Math.PI,card(3-i));
    screen(s*5.44,3.48,-17.87,2.664,3.91,0,card(6+i));
    for(const dir of sides){
      screen(s*17.863,3.48,dir*5.44,2.665,3.91,-s*Math.PI/2,card(2+2*i+ +(dir>0)));
    }
    // Posters sit directly above the concrete awning, behind the track.
    screen(s*11.41,13.79,-20.3,5.08,7.44,0,card(i),true);
    for(const dir of sides){
      add('box',s*11.41+dir*1.52,12.05,-20.81,.16,8.15,.45,0x667785);
      add('box',s*11.41+dir*1.52,13.46,-22.76,.17,.18,4.92,0x86939d);
    }
    // Two perpendicular shop flags at each end of the square.
    screen(s*17.87,12.89,-9.6,1.76,9.51,-s*Math.PI/2,ad(i+2),true);
    screen(s*18.31,13.03,-11.64,1.54,8.3,0,ad(i),true);
    screen(s*17.79,9.49,5.86,1.23,6.65,-s*Math.PI/2,ad(i+6),true);
    screen(s*14.75,11.67,19.77,1.35,7.31,Math.PI,ad(i+4),true);
    for(const [u,z] of [[17.87,-9.6],[18.31,-11.64],[17.79,5.86]]){
      const y=z>0?9.49:12.98;
      for(const dy of [-2.57,2.57]){
        add('box',s*(u+1),y+dy,z,2.03,.094,.12,0x4d6379);
      }
    }
    const mid=s*120;
    for(const dir of sides){
      const x=mid+dir*10.47;
      screen(x,dir===s?17.42:13.33,-30.45,5.48,8.04,0,card((4+i+(dir===s?0:2))%8),true);
      if(dir===s)screen(x,23.48,-30.45,8.36,3.46,0,venue,true);
    }
  }
  screen(11.37,12.32,19.81,5.63,2.21,Math.PI,poster,true);
  screen(-10.52,10.64,19.82,5.91,2.46,Math.PI,venue,true);
  // Keep the entire backlit box on the shop side of the tracks. Both
  // directions of the tracking shot use the space alongside the train.
  screen(18.47,7.36,-10.54,4.23,1.79,-Math.PI/2,depart,true);
  screen(4.21,5.451,-14.635,2.61,1.052,0,depart);
  screen(-18.12,7.31,-10.54,4.23,1.71,Math.PI/2,poster,true);
  for(const s of sides)for(const z of [-12.16,-8.92]){
    add('box',s*18.98,7.33,z,1.38,.14,.12,0x405166);
  }

  shoreDisplays({screen,club,ad,card,poster});
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const surface=new T.MeshBasicMaterial({map:texture,toneMapped:false,alphaTest:.16});
  const displays=new T.Mesh(geometry,surface);
  displays.name='Cité · écrans du tournoi';
  scene.add(displays);
  let closed=false;
  const pending=new Set();
  onExhibitClose(texture,()=>{
    closed=true;
    for(const image of pending)image.onload=image.onerror=null;
    pending.clear();
  });
  const image=src=>new Promise(resolve=>{
    if(!src){resolve(null);return;}
    const el=new Image();
    pending.add(el);
    el.onload=el.onerror=()=>{
      pending.delete(el);
      resolve(el.naturalWidth?el:null);
    };
    el.src=src;
  });
  function background([x,y,w,h],color){
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  function text(str,x,y,size,color=paper,width=476,jp=false){
    ctx.fillStyle=color;
    ctx.font='700 '+size+'px '+(jp?districtFont+', ':'')+'sans-serif';
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.fillText(str,x,y,width);
  }
  function sash(x,y,w,h,slant,color){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x+w,y);
    ctx.lineTo(x+w+slant,y+h);ctx.lineTo(x+slant,y+h);
    ctx.closePath();ctx.fill();
  }
  function drawBrand(logo,x,y,w){
    if(logo)ctx.drawImage(logo,x,y,w,w/3);
    else text('DUEL',x+w*.5,y+w/6,w*.23,paper,w*.97);
  }
  const task=Promise.all([cityLetters(),image('/sealed/marque-fr.webp'),...cards.map(i=>image(posters[i]?.icon)),
    ...shoreImages.map(image)])
    .then(([jp,logo,...icons])=>{
      if(closed)return;
      background(banner,ink);
      for(const s of sides){
        const x=s>0?1536:0;
        sash(x,0,-s*392,384,-s*142,s>0?'#0068aa':red);
        for(let i=0;i<5;i++)sash(x-s*(16+i*29),1,-s*9,382,-s*142,'#ffffff3c');
        sash(x-s*406,0,-s*11,384,-s*142,paper);
        for(let i=0;i<2;i++)sash(x-s*(426+i*22),1,-s*9,382,-s*142,'#69caff');
      }
      drawBrand(logo,398,41,740);
      text(jp?'決闘者大会':'TOURNOI',768,332,51,'#f8e6bf',528,jp);
      text('DUEL',237,143,89,paper,302);
      text('ARENA',1291,143,86,paper,300);
      text(state.champion?'CHAMPION':state.semi?'FINALE':'QUALIFICATIONS',224,224,31,paper,313);
      text(state.stars+' / 10',1316,228,51,paper,247);
      background(club,ink);
      drawBrand(logo,0,392,728);
      background(poster,red);
      sash(467,652,153,292,-88,ink);
      text(jp?'カードショップ':'BOUTIQUE',234,725,64,paper,392,jp);
      text('CARD SHOP',196,841,68,paper,337);
      text('2F',613,789,102,paper,124);
      background(venue,ink);
      sash(901,976,100,270,104,blue);
      text(jp?'デュエル':'DUEL',1223,1063,82,paper,472,jp);
      text('TOURNOI',1254,1169,95,'#ffd663',481);
      background(depart,blue);
      text(jp?'中央駅':'CENTRE',1200,1331,83,paper,580,jp);
      text('MONORAIL',1200,1438,79,'#c7ffff',580);
      ads.forEach(([kanji,fallback,hue],i)=>{
        background(ad(i),hue);
        const chars=[...(jp?kanji:fallback)],height=Math.min(106,465/chars.length);
        const x=i*108+51;
        for(const [j,glyph] of chars.entries())text(glyph,x,1248+(j-(chars.length-1)*.5)*height,
          Math.min(87,height*.91),paper,86,jp);
        for(const y of [988,1497])background([x-33,y,66,5],paper);
      });
      paintShore({ctx,jp,text,background,icons:icons.slice(cards.length)});
      icons.slice(0,cards.length).forEach((art,i)=>{
        const area=card(i);
        if(art)ctx.drawImage(art,...area);
        else background(area,ink);
      });
      texture.needsUpdate=true;
    });
  exhibits.push(task);
}
