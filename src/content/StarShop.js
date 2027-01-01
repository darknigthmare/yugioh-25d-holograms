import { boardFlight,deckStep } from './StarFlight.js';

const clamp=(v,b)=>Math.max(-b,Math.min(b,v));
export const shopHeight=64;
export const shopBounds={x:7.02,z:5.08};
export const shopPoint=(x,z)=>({x:clamp(x,shopBounds.x),z:clamp(z,shopBounds.z)});
const pi=Math.PI;
const sizes={
  booster:[.588,.826,.072],deck:[.691,.912,.324],tuck:[.586,.841,.368],
  box:[.977,.791,.462],blister:[.659,.957,.216],display:[.871,.661,.741],
  tin:[.994,.682,.624],calendar:[1.041,.762,.159]
};
const sections=[
  ['booster',0,-4.65,-6.56,7,.868,.79,1.052],
  ['booster',0,4.65,-6.56,7,.868,.79,1.052],
  ['deck',pi/2,-8.094,3.349,5,.85,1.449,0],
  ['box',pi/2,-8.094,-2.62,4,1.186,.863,1.121],
  ['tin',-pi/2,8.094,-3.488,2,1.266,.928,1.101],
  ['display',-pi/2,8.094,.364,3,1.066,1.436,0],
  ['blister',-pi/2,8.094,3.596,2,.924,1.571,0]
];
export const shelfNames=['Classiques','Tournois','Decks','Coffrets','Tins et calendrier','Présentoirs','Blisters'];
export const serviceNames=['Collection','Monstres','Jetons','Éditions','Terrains','Magies et Pièges'];
export const services=['packs','monsters','tokens','art','fields','sigils'].map((id,i)=>({
  id,x:(i<3?1:-1)*(2.77+1.794*(i%3)),z:6.45,angle:pi,y:1.55,w:1.45,h:2.08,d:.264,
  title:serviceNames[i],kind:'service'
}));
export const staff={id:'staff',title:'Comptoir du Club',kind:'service',
  x:0,z:-5.51,y:1.178,angle:0,w:2.786,h:2.305,d:.118};
export const door={id:'exit',title:'Sortie vers la place',kind:'service',
  x:0,z:6.428,y:1.426,angle:pi,w:2.763,h:2.85,d:.131};

export function shelfLayout(products){
  const packs=products.filter(p=>p.kind==='booster');
  const groups=[packs.slice(0,14),packs.slice(14),...[
    ['deck','tuck'],['box'],['tin','calendar'],['display'],['blister']
  ].map(kinds=>products.filter(p=>kinds.includes(p.kind)))];
  const items=[];
  for(const [shelf,list] of groups.entries()){
    const [,angle,x,z,cols,stride,y,dy]=sections[shelf];
    for(const [i,p] of list.entries()){
      const [w,h,d]=sizes[p.kind];
      const u=(i%cols-(cols-1)/2)*stride;
      items.push({id:p.id,kind:'product',title:p.format,product:p,
        x:x+Math.cos(angle)*u,y:y+Math.floor(i/cols)*dy,z:z-Math.sin(angle)*u,angle,w,h,d,
        index:items.length,shelf});
    }
  }
  return items;
}

// Local coordinates only. Nothing here changes the campaign bookmark,
// collection, prize eligibility or the positions of the duellists outside.
export function shopEntrance(place='packs'){
  return {...boardFlight(),x:place==='packs'?-1.018:1.018,z:3.383,from:place,selection:null};
}
export function approachShelf(item,step=1.862){
  return shopPoint(item.x+Math.sin(item.angle)*step,item.z+Math.cos(item.angle)*step);
}
export function shelfScore(p,item){
  const dx=item.x-p.x,dz=item.z-p.z,dist=Math.hypot(dx,dz);
  if(dist>3.74)return Infinity;
  const forward=-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz;
  if(forward<.44*dist)return Infinity;
  return dist+.766*(dist-forward)+.218*Math.abs(item.y-(1.732-dist*p.pitch));
}
export function nearestShelf(p,items){
  let score=Infinity,best=null;
  for(const item of items){
    const value=shelfScore(p,item);
    if(value<score){best=item;score=value;}
  }
  return best;
}
export function shopStep(p,dt,guided,keys,stick,reduced){
  const prior=p.aim;
  const landed=deckStep(p,dt,guided,keys,stick,reduced,shopPoint);
  if(!prior?.item||p.aim||Math.hypot(p.x-prior.x,p.z-prior.z)>.003)return landed;
  p.yaw=prior.item.angle;
  p.pitch=0;
  p.bearing=p.yaw+Math.PI;
  p.selection=prior.item;
  return landed;
}
