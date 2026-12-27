import * as T from 'three';
import { onExhibitClose } from './CampaignResources.js';
import { trackExhibit } from './CampaignTable.js';
import { islands, bridges, posts } from '../content/BeaconStory.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';

const sides=[-1,1], brass=0xf1b761, ink=0x17223d, iron=0x334762;
const enamel=[0xaa3732,0x0d8078,0x713ba3];
const width=1.48,height=width*391/268;

// One card from the loaned Deck of each lesson. If a Deck changes, do not
// advertise a card the player no longer has or request an external image.
const codes=['14898066','44095762','89631139','87430998',
  '23995346','44508094','84013237','77637979',
  '05405694','94415058','40640057','31924889'];
export function lessonCard({mission,index}){
  const pool=mission.playerDeck.concat(mission.playerExtraDeck||[]);
  const card=pool.find(id=>id===codes[index]) || pool.find(id=>getLocalCardImagePath(id,'small'));
  return getLocalCardImagePath(card,'small');
}

// Put both faces of the twelve displays into one draw call.
// Leave an empty brass frame while a local JPEG is unavailable.
function showCards(scene,panels,eco,exhibits){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return;
  const w=eco?134:268,h=Math.round(w*391/268),step=w+8,row=h+8;
  canvas.width=4*step;
  canvas.height=3*row;
  const map=new T.CanvasTexture(canvas),images=[];
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=eco?1:4;
  const vertices=[],uv=[],indices=[];
  for(const {post,x,y,z,angle} of panels){
    const src=lessonCard(post);
    if(!src)continue;
    const image=new Image(),u=post.index%4*step+4,v=Math.floor(post.index/4)*row+4;
    images.push(image);
    image.onload=()=>{
      ctx.drawImage(image,u,v,w,h);
      map.needsUpdate=true;
    };
    trackExhibit(exhibits,image);
    image.src=src;
    for(const dir of sides){
      const offset=vertices.length/3,cos=dir*Math.cos(angle),sin=dir*Math.sin(angle);
      for(const dy of sides)for(const dx of sides){
        vertices.push(x+cos*dx*width/2+sin*.237,y+dy*height/2,z-sin*dx*width/2+cos*.237);
        uv.push((u+(dx+1)*w/2)/canvas.width,1-(v+(1-dy)*h/2)/canvas.height);
      }
      indices.push(offset,offset+1,offset+2,offset+2,offset+1,offset+3);
    }
  }
  onExhibitClose(map,()=>{for(const image of images)image.onload=null;});
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:.24}));
  mesh.name='Les douze leçons du détroit';
  scene.add(mesh);
}

export function passages({scene,add,label,obstacles,eco,wins,exhibits}){
  const panels=[];
  for(const [index,{x,z,length,angle}] of bridges.entries()){
    const s=Math.sin(angle),c=Math.cos(angle),span=length-29;
    const at=(u,h,v)=>[x+c*u+s*v,h,z-s*u+c*v];
    const part=(kind,color,u,h,v,w,t,d,lit=false,tilt=0,roll=0)=>
      add(kind,color,...at(u,h,v),w,t,d,angle,tilt,roll,lit);
    const box=(...args)=>part('box',...args);
    const support=(u,v,r)=>{
      const [x,,z]=at(u,0,v);
      obstacles.push({x,z,r});
    };
    // Two faces of the same high cross-beam point towards different shores.
    box(ink,0,5.99,0,6.54,1.08,.44);
    for(const side of sides){
      box(brass,0,5.99+side*.54,0,6.82,.095,.64);
      box(iron,side*2.83,1.65,0,.45,9.1,.48);
      support(2.83*side,0,.46);
      box(brass,side*2.83,4.52,0,.55,.19,.59);
      box(brass,side*2.53,5.11,0,.14,1.21,.19,false,0,side*.75);
      part('shard',0xffd385,side*2.89,6.94,0,.229,.42,.229,true);
      // The abutment is anchored to the island it represents.
      const region=(side===-1?index:index+1)%islands.length;
      const island=islands[region],accent=island.color;
      label(...at(0,5.99,-side*.242),6.28,1.01,island.title.toUpperCase(),accent,angle+(side===1?Math.PI:0));
      const v=side*(span*.5-3.54);
      for(const dir of sides){
        const u=dir*3.35;
        const id=region*4+(side===1?0:2)+(dir===1?1:0);
        const post=posts[id],lit=id<wins?0x74ffce:id===wins?0xffde79:accent;
        support(u,v,1.04);
        box(iron,u,-.92,v,1.35,4.71,1.22);
        box(ink,u,.07,v,1.95,.49,1.58);
        box(enamel[region],u,.69,v,1.81,.81,1.21);
        box(brass,u,1.12,v,1.99,.16,1.31);
        box(ink,u,2.44,v,1.84,2.52,.43);
        for(const q of sides){
          box(brass,u+q*.818,2.44,v,.072,2.46,.51);
          box(brass,u,2.44+q*1.155,v,1.68,.083,.51);
        }
        const [px,y,pz]=at(u,2.44,v);
        panels.push({post,x:px,y,z:pz,angle});
        part('shard',lit,u,.664,v,.25,.31,.83,true);
        box(brass,u,3.71,v,1.97,.115,.98);
        part('cone',enamel[region],u,4.05,v,1.19,.69,.76);
        part('shard',lit,u,4.53,v,.153,.33,.153,true);
        // Suspended cable joins each display to the middle of the span.
        const reach=Math.abs(v),rise=1.98;
        part('box',ink,dir*3.09,5.33,v*.5,.062,Math.hypot(reach,rise,.52),.062,false,
          -side*Math.atan2(reach,rise),dir*.52/Math.hypot(reach,rise));
        box(accent,dir*1.68,.002,side*span*.25,.043,.018,span*.5,true);
        // Brass chevrons continue the radial compass inlay out to each exit.
        for(let j=0;j<3;j++){
          const a=angle-dir*side*.53;
          add('box',j===1?accent:brass,...at(dir*.481,.014,side*(span*.5+.52+j*.75)),
            1.13,.018,.114,a,0,0,j===1);
        }
      }
    }
  }
  showCards(scene,panels,eco,exhibits);
}
