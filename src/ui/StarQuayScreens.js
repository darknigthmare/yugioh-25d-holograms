import * as T from 'three';
import { apron } from '../content/StarLanding.js';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';

// One atlas and one draw for all three boards. The boarding side of the
// lift faces local -z. The two information panels face one another.
export function quayScreens(base,eco,exhibits){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return;
  const scale=eco?.5:1;
  canvas.width=1024*scale;canvas.height=768*scale;
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.name='Tableaux du quai';
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  const geo=new T.BufferGeometry(),xyz=[],uv=[],tri=[];
  const h=apron.y-84,mid=(apron.low+apron.high)*.5;
  function panel(x,y,z,angle,w,height,a,b,u,v){
    const c=Math.cos(angle),s=Math.sin(angle),i=xyz.length/3;
    for(const sy of [-1,1])for(const sx of [-1,1]){
      const dx=sx*w*.5;
      xyz.push(x+c*dx,h+y+sy*height*.5,z-s*dx);
      uv.push((a+u*.5+(u*.5-1)*sx)/1024,1-(b+v*.5-(v*.5-1)*sy)/768);
    }
    tri.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  panel(0,4.91,apron.back-.965,Math.PI,6.52,1.56,0,0,1024,248);
  for(const s of [-1,1])panel(s*(apron.end-.302),1.63,mid,-s*Math.PI/2,1.73,1.71,s>0?0:512,256,512,512);
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);
  const signs=new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  signs.name='Accès aux nacelles · panneaux';
  base.add(signs);
  let live=true;
  onExhibitClose(texture,()=>{live=false;});
  const gold='#ffd472',cyan='#79ecff',white='#eafaff';
  function type(text,x,y,size,color,max,jp=false){
    ctx.fillStyle=color;
    ctx.font=`700 ${size}px ${jp?'CityJP':'Inter'},sans-serif`;
    ctx.fillText(text,x,y,max);
  }
  function line(color,width,...points){
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function paint(jp=false){
    const dark=ctx.createLinearGradient(0,0,0,768);
    dark.addColorStop(0,'#1c3460');dark.addColorStop(.33,'#061935');dark.addColorStop(1,'#0e3250');
    ctx.fillStyle=dark;ctx.fillRect(0,0,1024,768);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';
    type(jp?'決闘塔　頂上':'F I N A L E S',512,82,88,white,628,jp);
    type('ASCENSEUR',512,187,64,gold,610);
    for(const x of [126,898]){
      for(let j=0;j<3;j++){
        const y=43+j*53;
        line(j?cyan:white,19,x-54,y+39,x,y,x+54,y+39);
      }
    }
    for(const d of [0,1]){
      const light=d?gold:cyan;
      ctx.save();
      ctx.translate(256+512*d,256);
      ctx.strokeStyle=light;ctx.lineWidth=4;
      ctx.strokeRect(-244,11,488,478);
      ctx.fillStyle=light;ctx.fillRect(-244,12,488,69);
      type(d?'02   /   SERVICE':'01   /   TOURNOI',0,50,37,'#06233d',429);
      for(let i=0;i<17;i++){
        const x=i*27-216;
        line('#23486d',1,x,96,x,352);
      }
      if(d){
        line(white,15,-97,338,-65,168,34,168,66,338);
        line(white,13,-159,167,154,167,-37,105,-160,163);
        line(light,8,121,168,121,272);
        line(light,10,-129,344,147,344);
        ctx.strokeStyle=light;ctx.strokeRect(101,271,40,33);
        line(cyan,7,-206,311,-138,311,-120,274,-114,240,97,240);
      }else{
        line(white,14,-53,334,0,235,53,334);
        ctx.beginPath();ctx.arc(0,215,16,0,Math.PI*2);ctx.fillStyle=gold;ctx.fill();
        for(const s of [1,-1])for(let i=1;i<=3;i++){
          const a=s===1?0:Math.PI;
          ctx.beginPath();ctx.arc(0,215,24+i*40,a-.82,a+.82);
          ctx.lineWidth=i===3?10:14;ctx.strokeStyle=i===1?white:light;ctx.stroke();
        }
      }
      type(d?'QUAI':'RADIO',0,405,78,white,428);
      type(jp?(d?'桟橋':'大会案内'):(d?'JETÉE':'INFORMATION'),0,462,33,light,400,jp);
      ctx.restore();
    }
    texture.needsUpdate=true;
  }
  paint();
  exhibits.push(cityLetters().then(jp=>{if(jp&&live)paint(true);}));
}
