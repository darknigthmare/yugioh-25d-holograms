import * as T from 'three';
import { displays } from '../content/StarCircuit.js';
import { arcadeZ,schools,onArcade } from '../content/StarWalkways.js';
import { club, clubDeck, inClub } from '../content/StarClub.js';
import { trackExhibit } from './CampaignTable.js';
import { clubInterior } from './StarClubInterior.js';

const dark=0x142138,panel=0x263e59,copper=0xc38651,gold=0xffd389;
const colors=[0xffc448,0x80e8a4,0x7cc1ff,0xd1ffe5,0xc3a2ff,0x7affff];

function cardWall(scene,eco,exhibits) {
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return {};
  const w=eco?124:232,h=Math.round(w*391/268),step=w+6;
  canvas.width=step*6;
  canvas.height=h+6;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=eco?1:4;
  const positions=[],indices=[],uv=[];
  const sources=[];
  const material=new T.MeshBasicMaterial({map,toneMapped:false,transparent:true,alphaTest:.16});
  let disposed=false;
  displays.forEach(({x,z,deck},i)=>{
    const s=Math.sign(x), list=clubDeck(deck);
    const card=list.extra[0]||list.main[0];
    const image=new Image();
    trackExhibit(exhibits,image);
    sources.push(image);
    image.onload=()=>{
      if(disposed)return;
      ctx.drawImage(image,3+i*step,3,w,h);
      map.needsUpdate=true;
    };
    image.src=card.src;
    for(const dy of [-1,1])for(const dx of [-1,1]){
      positions.push(s*12.69,2.638+dy*1.976,z+s*dx*1.355);
      uv.push((3+i*step+(dx+1)*w*.5)/canvas.width,(3+(dy+1)*h*.5)/canvas.height);
    }
    const a=4*i;
    indices.push(a,a+1,a+2,a+2,a+1,a+3);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  const cards=new T.Mesh(g,material);
  cards.name='Six local tournament Decks';
  scene.add(cards);
  const badge=new Image(),logo=new T.Texture(badge);
  sources.push(badge);
  trackExhibit(exhibits,badge);
  badge.onload=()=>{if(!disposed)logo.needsUpdate=true;};
  badge.src='/sealed/marque-fr.webp';
  logo.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(10.47,3.5),
    new T.MeshBasicMaterial({map:logo,transparent:true,alphaTest:.05,toneMapped:false}));
  sign.position.set(0,5.04,46.84);
  sign.rotation.y=Math.PI;
  scene.add(sign);
  return {
    show(visible){sign.visible=cards.visible=visible;},
    dispose(){disposed=true;for(const img of sources)img.onload=null;}
  };
}

export function clubHall({scene,add,addLabel,eco,exhibits}) {
  add('box',0,-1.03,34,27.3,1.81,26.8,dark);
  for(let i=-6;i<=6;i++)for(let j=0;j<15;j++){
    if(j===0)continue;
    const main=i===0||j%4===3;
    add('tile',2*i,-.063,18.86+1.94*j,1.989,.119,1.926,main?0x4f7088:(i+j)%2?0x1d3448:panel);
  }
  for(const s of [-1,1]){
    const start=20.7,end=47.3;
    const gate=arcadeZ,opening=2.15;
    for(const [a,b] of [[start,gate-opening],[gate+opening,end]]){
      const z=(a+b)*.5;
      add('box',s*13.4,4.48,z,.59,9.21,b-a,panel);
      add('box',s*12.99,.5,z,.225,.21,b-a,copper);
      // The window grid wraps around both exterior faces of the gallery.
      add('box',s*13.72,4.38,z,.06,7.88,b-a-.2,dark);
      for(let edge=a+.38;edge<b;edge+=2.08){
        add('box',s*13.81,4.3,edge,.24,7.78,.17,copper);
        if(edge+1.9>b)continue;
        for(const y of [2.4,6.32]){
          add('box',s*13.817,y,edge+1.02,.087,3.54,1.84,0x106383);
          add('box',s*13.88,y+1.3,edge+1.02,.029,.13,1.86,gold,0,true);
          if(!eco)add('box',s*13.89,y,edge+1.02,.04,3.52,.038,copper);
        }
      }
      add('box',s*13.852,4.36,z,.33,.31,b-a,copper);
    }
    const hue=s<0?0xffbe6c:0x79f5fe;
    add('box',s*13.4,7.13,gate,.59,3.95,4.31,panel);
    add('box',s*13.4,5.23,gate,1.12,.23,4.57,copper);
    for(const d of [-1,1]){
      add('box',s*13.38,2.52,gate+d*2.28,.72,5.14,.28,copper);
      add('box',s*12.987,2.6,gate+d*2.28,.062,4.72,.083,hue,0,true);
    }
    add('box',s*13.35,-.19,gate,.71,.36,4.32,dark);
    for(const i of [-1,1])add('tile',s*13.35,-.061,gate+i*1.07,.71,.113,2.12,panel);
    addLabel(s*12.41,6.055,gate,3.38,.86,s<0?'ORIGINES':'EXTRA',hue,-s*Math.PI/2);
    addLabel(s*13.88,5.84,gate,4.23,1.02,'CLUB DE DUEL',hue,s*Math.PI/2);
    for(const y of [8.52,9.08]){
      add('box',s*13.74,y,34,.39,.39,26.83,copper);
      add('box',s*13.95,y,34,.043,.073,26.83,hue,0,true);
    }
    add('box',s*7.42,3.64,21.88,10.72,7.48,.21,panel);
    for(const y of [5.12,6.86,8.94])add('box',s*12.99,y,34.4,.225,.21,26.28,copper);
    for(const u of [1.32,1.48,10.82])add('box',s*u,.008,34.13,.061,.018,25,u===1.32?copper:gold,0,u!==1.32);
    for(let i=0;i<4;i++){
      if(i===1)continue;
      const z=22.04+i*8.15;
      add('column',s*12.87,4.31,z,.51,8.67,.51,dark);
      for(const y of [.54,5.36,8.03])add('column',s*12.87,y,z,.606,.27,.606,copper);
      add('box',s*12.29,3.08,z,.113,3.61,.14,gold,0,true);
    }
    for(let j=0;j<12;j++){
      const z=22.94+2.07*j;
      add('box',s*12.97,7.89,z,.19,1.59,1.81,0x0c7789);
      add('box',s*12.85,7.89,z,.09,.078,1.86,gold,0,true);
    }
  }
  for(let i=0;i<7;i++){
    const z=22.4+i*3.94;
    add('box',0,8.6,z,26.79,.386,.283,dark);
    add('box',0,8.396,z,17.94,.053,.31,gold,0,true);
    for(const s of [-1,1]){
      add('box',s*11.54,7.58,z,.34,3.73,.34,copper,Math.PI/2,false,-s*.938);
      add('star',s*8.48,7.69,z,.39,.39,.47,0x7eeaff,0,true);
    }
  }
  // The low roof is clear of the player camera. Skylight ribs also
  // give every elevated view a recognisable silhouette over the water.
  add('box',0,6.49,21.82,4.38,4.02,.37,panel);
  add('box',0,4.13,22.064,4.41,1.01,.26,copper);
  add('box',0,4.48,47.26,13.7,9.23,.56,panel);
  for(const s of [-1,1]){
    add('box',s*11.69,4.48,47.26,3.83,9.23,.56,panel);
    add('box',s*8.31,6.83,47.26,2.96,4.53,.56,panel);
    for(const x of [6.97,9.62]){
      add('box',s*x,2.28,47.26,.24,4.57,.96,copper);
      add('box',s*x,2.32,46.765,.11,4.48,.06,gold,0,true);
    }
    for(const facing of [-1,1]){
      addLabel(s*8.31,5.1,47.26+facing*.36,2.97,.78,facing<0?'PONTON':'CLUB',gold,facing<0?Math.PI:0);
    }
    for(const j of [0,1,2,3]){
      const x=s*(j+.5)*3.42;
      const roof=j===3?dark:0x145270;
      const height=11.36-j*.68;
      add('box',x,height,34.24,26.53,.21,3.51,roof,Math.PI*.5,false,s*.198);
      for(let i=0;i<8;i++){
        add('box',x,height+.11,21.04+i*3.77,.17,.16,3.53,copper,Math.PI*.5,false,s*.198);
      }
      for(const z of [21.36,47.51])add('box',x,(height+8.54)/2,z,3.41,height-8.42,.25,dark);
      add('box',s*(j+1)*3.42,height-.24,34.24,.146,.114,26.57,copper);
    }
  }
  add('box',0,11.76,34.24,.48,.21,26.54,copper);
  for(const u of [-12.64,-10.26,-4.13,0,4.13,10.26,12.64]){
    add('column',u,4.3,47.78,.32,9.67,.32,dark);
    add('column',u,8.62,47.78,.41,.19,.41,copper);
    add('star',u,6.26,47.96,.68,.68,.47,gold,0,true);
  }
  add('box',0,5,46.96,12.41,4.87,.17,dark);
  for(const y of [2.48,7.48])add('box',0,y,46.77,12.72,.17,.12,copper);
  for(const s of [-1,1]){
    add('box',s*6.28,5,46.77,.164,5.1,.12,copper);
    for(const u of [8.3,11.6])add('star',s*u,6.74,46.5,.69,.69,.66,gold,0,true);
  }
  addLabel(0,1.6,46.75,7.44,1,'LES SIX TECHNIQUES',gold,Math.PI);
  addLabel(0,4.13,22.26,3.82,.81,'PLACE CENTRALE',gold);
  for(const {x,z,number:i,name} of displays){
    const s=Math.sign(x),hue=colors[i],u=12.8*s;
    add('box',u,2.638,z,.173,4.41,3.18,dark);
    for(const y of [.49,4.77])add('box',u,y,z,.225,.11,3.19,hue,0,true);
    for(const d of [-1,1]){
      add('box',u,2.638,z+d*1.53,.225,4.3,.092,copper);
      if(Math.abs(z+d*2.35-arcadeZ)>2.49)add('star',u,2.638,z+d*2.35,.49,.49,.62,hue,-s*Math.PI/2,true);
    }
    addLabel(s*12.52,6.013,z,i%3===2?5.43:4.29,1.17,name.toUpperCase(),hue,-s*Math.PI/2);
    add('coin',x,.026,z,.88,.04,.88,hue,0,true);
    add('coin',x,.048,z,.79,.026,.79,dark);
    for(let j=0;j<4;j++)add('box',s*(4.44+j*1.55),.016,z,.37,.017,.089,hue,0,true);
  }
  const wall=cardWall(scene,eco,exhibits);
  const interior=clubInterior(scene,eco,displays,colors);
  const box=new T.Box3();
  return {
    pick(ray,p){
      if(onArcade(p)){
        const school=schools[+(p.x>0)];
        box.min.set(school.x-2,0,school.z-1.6);
        box.max.set(school.x+2,3.15,school.z+1.6);
        if(ray.intersectsBox(box))return school;
        return;
      }
      if(Math.abs(p.x)>15||p.z<9)return;
      if(p.z<22){
        box.min.set(-1.6,0,20.23);box.max.set(1.6,4.64,20.84);
        if(ray.intersectsBox(box))return club;
        return;
      }
      for(const item of displays){
        box.min.set(item.x-.98,0,item.z-1.64);
        box.max.set(item.x+.98,6.44,item.z+1.64);
        if(ray.intersectsBox(box))return item;
      }
    },
    camera(p,eye){
      if(inClub(p)||Math.abs(p.x)<4&&p.z>12&&eye.z>17.6){
        const door=Math.min(p.z,eye.z)<22||Math.max(p.z,eye.z)>46.2;
        eye.y=Math.min(door?2.74:Math.abs(eye.x)>10?4.65:7.89,eye.y);
      }
    },
    update(eye){
      wall.show?.(Math.abs(eye.x)<43&&eye.z>-16);
      interior(eye);
    },
    dispose(){wall.dispose?.();}
  };
}
