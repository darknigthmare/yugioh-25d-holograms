import {clipFloor} from './WalkSegments.js';
import {boardFlight,deckStep} from './StarFlight.js';

export const battleInteriorAltitude=768;
export const battleInteriors=Object.freeze({
 kame:Object.freeze({id:'kame',title:'Kame Game Store · Intérieur',width:6.8,depth:9,height:3.35,
  source:'https://yugipedia.com/wiki/Kame_Game',reference:'https://img.yugipedia.com/6/6c/Kame_inside.jpg',
  description:'La boutique de Solomon : comptoir au fond, vitrines latérales, jeux en boîte et carrelage vert. Le bâtiment comprend aussi le logement familial ; la porte du fond reste fermée.',
  obstacles:[
   {id:'left',left:-3.4,right:-2.3,top:-3.7,bottom:3.1},
   {id:'right',left:2.3,right:3.4,top:-3.7,bottom:3.1},
   {id:'counter',left:-2.3,right:1.35,top:-3.65,bottom:-2.75},
   {id:'staff',left:-3.4,right:1.35,top:-4.5,bottom:-3.65}
  ],
  stations:[
   {id:'counter',title:'Comptoir de Solomon',x:-.55,z:-2.05,look:{x:-.55,y:1.43,z:-3.84},text:'Solomon tient cette boutique et habite au-dessus avec sa famille. Yugi y réunit ses amis dans le premier épisode. Les vitrines du comptoir présentent les jeux du magasin.'},
   {id:'left',title:'Vitrines de gauche',x:-1.55,z:.5,look:{x:-2.7,y:.9,z:.5},text:'Des vitrines basses longent l’allée. Des boîtes de jeux reposent sur leurs dessus et sur le présentoir biseauté du fond. Aucun nouveau nom de carte n’est ajouté aux jeux disponibles.'},
   {id:'right',title:'Vitrines de droite',x:1.55,z:.6,look:{x:2.7,y:.9,z:.6},text:'Les boîtes et les petits rangements reprennent la disposition visible dans l’intérieur de la série. Cette visite permet de circuler entre les meubles sans modifier la collection.'},
   {id:'family',title:'Porte du fond',x:1.75,z:-3.65,look:{x:2.35,y:1.4,z:-4.47},text:'La boutique et la résidence de la famille Muto occupent le même bâtiment. La partie privée et l’étage restent fermés dans cette visite.'},
   {id:'exit',title:'Rue de Domino',x:0,z:3.9,look:{x:0,y:1.3,z:4.49},text:'La porte rouge ramène devant la boutique, à la position où la visite a commencé.'}
  ]
 })
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inside=(r,p)=>p.x>=r.left&&p.x<=r.right&&p.z>=r.top&&p.z<=r.bottom;
const expanded=(r,n)=>({left:r.left-n,right:r.right+n,top:r.top-n,bottom:r.bottom+n});
export function battleInteriorWalkable(id,p,r=.28){
 const room=battleInteriors[id];
 return !!room&&Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&Math.abs(p.x)<room.width/2-r&&Math.abs(p.z)<room.depth/2-r&&
  !room.obstacles.some(o=>inside(expanded(o,r),p));
}
export function battleInteriorSegment(id,a,b,r=.28){
 const room=battleInteriors[id];if(!battleInteriorWalkable(id,a,r)||!battleInteriorWalkable(id,b,r))return false;
 return !room.obstacles.some(o=>clipFloor(a,b.x-a.x,b.z-a.z,expanded(o,r)));
}
export function battleInteriorPoint(id,x,z,last){
 const q={x,z};if(battleInteriorSegment(id,last,q))return q;
 for(const p of [{x,z:last.z},{x:last.x,z}])if(battleInteriorSegment(id,last,p))return p;
 return {x:last.x,z:last.z};
}
const graph=new Map();
function mesh(id){
 if(graph.has(id))return graph.get(id);
 const room=battleInteriors[id];
 const points=room.obstacles.flatMap(o=>{const r=expanded(o,.31);return [{x:r.left,z:r.top},{x:r.right,z:r.top},{x:r.left,z:r.bottom},{x:r.right,z:r.bottom}];}).filter(p=>battleInteriorWalkable(id,p));
 const links=points.map((a,i)=>points.map((b,j)=>i===j?0:battleInteriorSegment(id,a,b)?distance(a,b):Infinity));
 const value={points,links};graph.set(id,value);return value;
}
export function battleInteriorRoute(id,from,to){
 if(!battleInteriorWalkable(id,from)||!battleInteriorWalkable(id,to))return [];
 if(battleInteriorSegment(id,from,to))return [{...to}];
 const {points,links}=mesh(id),nodes=[...points,from,to],n=nodes.length,start=n-2,end=n-1;
 const cost=Array(n).fill(Infinity),prev=Array(n).fill(-1),seen=new Set();cost[start]=0;
 for(let k=0;k<n;k++){
  let at=-1;for(let i=0;i<n;i++)if(!seen.has(i)&&(at<0||cost[i]<cost[at]))at=i;
  if(at<0||cost[at]===Infinity)return [];if(at===end)break;seen.add(at);
  for(let j=0;j<n;j++){if(seen.has(j)||at===j)continue;const gap=at<start&&j<start?links[at][j]:battleInteriorSegment(id,nodes[at],nodes[j])?distance(nodes[at],nodes[j]):Infinity;
   if(cost[at]+gap<cost[j]){cost[j]=cost[at]+gap;prev[j]=at;}}
 }
 const path=[];for(let i=end;i!==start;i=prev[i]){if(i<0)return [];path.unshift({...nodes[i]});}return path;
}
export function battleInteriorEntrance(id){return {...boardFlight(),x:0,z:3.25,room:id,selection:null,destination:null};}
export function battleInteriorTarget(p,goal){
 p.selection=null;p.destination=null;p.route=battleInteriorRoute(p.room,p,goal);p.aim=p.route.shift()||null;
 if(p.aim)p.destination=goal;return !!p.aim;
}
export function battleInteriorStep(p,dt,guided,keys,stick,reduced){
 if(keys.size||stick?.x||stick?.z){p.destination=null;p.route=[];}
 const aim=p.aim;
 const foot=deckStep(p,Math.min(.1,dt)*.62,Math.min(.45,guided)*.62,keys,stick,reduced,(x,z,last)=>battleInteriorPoint(p.room,x,z,last));
 if(aim&&!p.aim){if(distance(p,aim)<.002){p.aim=p.route?.shift()||null;if(!p.aim){p.selection=p.destination;p.destination=null;}}else{p.destination=null;p.route=[];}}
 return foot;
}
export function battleInteriorNearest(id,p){
 const stations=battleInteriors[id]?.stations;if(!stations)return null;
 const station=stations.slice().sort((a,b)=>distance(a,p)-distance(b,p))[0];return distance(station,p)<1.8?station:null;
}
