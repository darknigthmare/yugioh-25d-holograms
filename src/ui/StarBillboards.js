import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { trackExhibit } from './CampaignTable.js';
import { posters } from '../content/StarPosters.js';
import { allVenues } from '../content/StarCircuit.js';

const dark=0x142034,bronze=0xb87a45,ice=0x94f8ff,amber=0xffd382,glass=0x185575;

// Twelve cropped, local Deck illustrations share one texture. The displays
// remain static whenever motion is reduced, including the outer facades.
export function billboards({add,addLabel,scene,eco,exhibits}){
  const front=[],uv=[],indices=[];
  const sides=[-1,1];
  function board(index,x,y,z,size,yaw,frameColor,caption){
    const c=Math.cos(yaw),s=Math.sin(yaw),v=allVenues[index];
    const box=(u,h,depth,w,height,d,color,lit=false)=>
      add('box',x+u*c+s*depth,y+h,z-u*s+c*depth,w,height,d,color,yaw,lit);
    box(0,0,-.099,size+.273,size+.273,.15,dark);
    for(const dir of sides){
      box((size*.5+.025)*dir,0,-.056,.086,size+.14,.12,bronze);
      box(0,(size*.5+.025)*dir,-.031,size+.12,.081,.093,frameColor,true);
    }
    const a=front.length/3,ix=index%4,iy=Math.floor(index/4);
    for(const dy of [-1,1])for(const dx of [-1,1]){
      const u=size*dx*.5;
      front.push(x+u*c,y+size*dy*.5,z-u*s);
      uv.push((ix+.5+dx*.4875)/4,1-(iy+.5-dy*.4875)/3);
    }
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
    if(caption){
      addLabel(x+s*.02,y-size*.5-.603,z+c*.02,size+.47,.79,v.opponent.opponentName.toUpperCase(),frameColor,yaw);
    }
  }

  for(const s of sides){
    const hue=s<0?amber:ice, sign=s*Math.PI/2;
    // In the museum, two of its Deck cards flank the founding glove.
    board(s<0?0:3,-28.544,3.913,-s*4.71,2.139,Math.PI/2,amber,false);
    // The sea faces of the museum and the clock tower are visible both
    // from the monorail and the outer approaches. Keep the track clear.
    for(const z of [-19.9,-12.1,-7.41,7.36]){
      const x=s*(z< -8?28.35:29.59);
      add('box',x,3.54,z,.55,7.28,.55,bronze);
      add('box',x+s*.28,3.54,z,.067,6.41,.141,hue,0,true);
    }
    for(const y of [.23,1.53,6.71,7.19]){
      add('box',s*29.57,y,0,.37,.186,14.48,bronze);
      add('box',s*29.79,y+.04,0,.04,.054,14.47,hue,0,true);
    }
    for(const j of [-3,-2,-1,0,1,2,3]){
      const z=2.02*j;
      add('box',s*29.566,4.14,z,.127,4.89,1.89,glass);
      add('box',s*29.648,4.91,z,.084,.093,1.9,bronze);
      add('box',s*29.73,5.97,z,.083,.32,1.49,hue,0,true);
      add('box',s*29.667,.97,z,.17,.63,1.79,dark);
    }
    board(s<0?3:4,s*29.922,4.39,0,5.14,sign,hue,true);
    for(const y of [2.77,4.49]){
      add('box',s*28.28,y,-13.6,.089,1.27,11.02,glass);
      add('box',s*28.34,y,-13.6,.037,.089,10.81,hue,0,true);
    }
    for(let i=0;i<5;i++){
      const z=-18.7+2.55*i;
      add('box',s*28.448,2.77,z,.31,5.73,.26,bronze);
    }
    // A fan of banners beside the city scoreboard. Their lower edge is
    // above the crowd, clear of the main walking lanes.
    const d=s<0?5:6;
    board(d,s*18.13,5.32,-8.13,2.77,-sign,hue,false);
    board(s<0?1:2,s*15.32,6.54,20.05,3.44,Math.PI,hue,false);
    board(s<0?0:7,s*4.29,4.01,22.43,3.86,0,hue,true);
    // Hang the portraits from the outside shoulder of each grandstand.
    // This leaves its centre aisle and rows of seated spectators visible.
    for(const j of [0,1]){
      const x=s*138.53,z=j?15.49:-11.49;
      for(const a of sides){
        add('box',x,5.67,z+a*1.904,.24,4.93,.18,dark);
        add('box',x-s*.135,5.67,z+a*1.904,.062,4.91,.09,hue,0,true);
        add('box',x+2.06*s,8.07,z+a*1.904,4.42,.19,.15,0x82919b);
      }
      board((s<0?8:10)+j,x-s*.28,6.11,z,3.61,-sign,hue,true);
    }
  }
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return;
  const cell=eco?128:256;
  canvas.width=cell*4;canvas.height=cell*3;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(front,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const surface=new T.MeshBasicMaterial({map:texture,toneMapped:false,alphaTest:.5});
  const group=new T.Mesh(geometry,surface);
  group.name='Tournament Deck exhibits';
  scene.add(group);
  const pending=new Set();
  posters.forEach((card,i)=>{
    if(!card?.src)return;
    const image=new Image();
    pending.add(image);
    image.onload=()=>{
      if(!pending.delete(image))return;
      ctx.drawImage(image,cell*(i%4),cell*Math.floor(i/4),cell,cell);
      texture.needsUpdate=true;
    };
    image.onerror=()=>pending.delete(image);
    trackExhibit(exhibits,image);
    image.src=card.src;
  });
  onExhibitClose(texture,()=>{
    for(const img of pending)img.onload=img.onerror=null;
    pending.clear();
  });
}
