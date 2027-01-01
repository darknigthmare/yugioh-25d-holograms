import { clipFloor,covered } from './WalkSegments.js';
import { deckStep,boardFlight } from './StarFlight.js';

// A connected adaptation of seven documented locations, not a surveyed
// map of Domino: the anime supplies no distances between these façades.
export const battleCityAltitude=256;
export const battleCityDoorways=Object.freeze([
 {id:'kame',x:-42,z:-2.99,width:1.66,low:.05,high:3.05},
 {id:'museum',x:-42,z:-94.89,width:5,low:1,high:4.8},
 {id:'aquarium',x:42,z:-69.85,width:4.4,low:.1,high:5.8},
 {id:'kaibacorp',x:42.5,z:-122.79,width:8.35,low:.1,high:6.1}
].map(Object.freeze));
export const battleCityBounds=Object.freeze({left:-69,right:69,top:-142,bottom:18});
export const battleCityPlaces=Object.freeze([
 {id:'kame',title:'Kame Game Store',x:-42,z:0,kind:'shop',source:'Kame_Game',
  text:'La boutique de jeux de Solomon Muto et la maison de Yugi. Son enseigne en forme de tortue surmonte la porte.',
  detail:'Deux niveaux, façade jaune et verte, entrée arrondie et toit vert à plusieurs pans.'},
 {id:'school',title:'Lycée de Domino',x:-42,z:-36,kind:'school',source:'Domino_High_School',
  text:'Le lycée fréquenté par Yugi, ses amis et Seto Kaiba. La tour jaune porte une horloge au-dessus des salles de classe.',
  detail:'La visite présente la façade et la cour. Le toit et les salles restent fermés.'},
 {id:'clock',title:'Place de l’Horloge',x:0,z:-28,kind:'square',source:'Clock_Tower_Square',duel:'seeker',
  text:'Kaiba y annonce les règles de Battle City. Yugi y affronte le Chasseur Rare Seeker au début du tournoi.',
  detail:'L’horloge sur son mât se trouve au milieu de la fontaine, entre les façades vitrées.'},
 {id:'museum',title:'Musée de Domino',x:-42,z:-82,kind:'museum',source:'Domino_Museum',
  text:'Ishizu Ishtar y présente les trésors égyptiens et la tablette du pharaon. Kaiba puis Yugi et Téa visitent cette exposition.',
  detail:'Façade néoclassique, fronton triangulaire, colonnade et escalier central. La visite donne accès à la salle de la tablette ; les autres collections restent fermées.'},
 {id:'aquarium',title:'Aquarium de Domino',x:42,z:-60,kind:'aquarium',source:'Domino_Aquarium',duel:'mako',
  text:'Joey et Mako disputent ici deux cartes de localisation chacun. Leur Duel se déroule sur une île de béton du bassin Ocean World.',
  detail:'L’entrée vitrée et le bassin extérieur sont visibles. Ocean World permet de visiter l’îlot de béton et de regarder les gradins. L’exhibition TCG reste sur le parvis ; les règles particulières de l’épisode ne sont pas simulées.'},
 {id:'kaibacorp',title:'Siège de KaibaCorp',x:42,z:-117,kind:'office',source:'KaibaCorp_head_office',
  text:'Le siège de la société de Seto Kaiba se trouve à Domino. Le bâtiment abrite ses bureaux et une arène de Duel.',
  detail:'La tour vitrée courbe, le cube KC rouge et le portail jaune reprennent une vue de l’anime. Trois statues du Dragon Blanc entourent le siège ; leurs poses et la position de la troisième restent interprétées. La première arène holographique est visitable ; les bureaux et les versions américaines restent fermés.'},
 {id:'pier',title:'Jetée de Domino',x:0,z:-151,kind:'pier',source:'Domino_Pier',duel:'joey',
  text:'Point de départ vers le Royaume des Duellistes. Pendant Battle City, Marik y force Yugi et Joey à s’affronter.',
  detail:'Le quai, son eau et la charpente à chaînes reprennent la mise en scène visible. L’exhibition reste un Duel TCG ; le piège de Marik et les chaînes attachées aux duellistes ne sont pas simulés.'}
].map(Object.freeze));
export const battleCitySouls=Object.freeze({solomon:{x:-40,z:0},kaiba:{x:42,z:-112},mokuba:{x:48,z:-112}});
export const battleCityTrees=Object.freeze([[-64,-52],[-64,-108],[63,-80],[29,-133],[-64,-7]]);
export const battleCityKCStatues=Object.freeze([[29.5,-119.5,-.17],[55.5,-119.5,.17],[25.5,-132,0]]);
export const battleCityBuildings=Object.freeze([
 {id:'kame',left:-47,right:-37,top:-13,bottom:-3,height:8.1},
 {id:'school',left:-60,right:-24,top:-65,bottom:-46,height:12},
 {id:'museum',left:-60,right:-24,top:-115,bottom:-94,height:11.5},
 {id:'museum-steps',left:-50,right:-34,top:-94,bottom:-88,height:1},
 {id:'aquarium',left:27,right:58,top:-88,bottom:-70,height:9},
 {id:'pool',left:34,right:57,top:-102,bottom:-90,height:1.2},
 {id:'kaibacorp',left:32,right:53,top:-139,bottom:-123,height:43},
 ...battleCityKCStatues.map(([x,z])=>({id:'kc-statue',left:x-1.625,right:x+1.625,top:z-1.625,bottom:z+1.625,height:8.9})),
 {id:'fountain',left:-3.8,right:3.8,top:-41.8,bottom:-34.2,height:1},
 // Buildings at the square's edges preserve two routes around the clock.
 {id:'square-west',left:-24,right:-16,top:-44,bottom:-20,height:24},
 {id:'square-east',left:16,right:24,top:-44,bottom:-20,height:27},
 ...Object.entries(battleCitySouls).map(([id,p])=>({id:'soul-'+id,left:p.x-.945,right:p.x+.945,top:p.z-.595,bottom:p.z+.595,height:2.39})),
 ...battleCityTrees.map(([x,z],i)=>({id:'tree-'+i,left:x-.2,right:x+.2,top:z-.2,bottom:z+.2,height:3.3})),
 ...[-1,1].flatMap(s=>[-143,-148,-153,-158,-163].map(z=>({id:'pier-post',left:s*11.4-.07,right:s*11.4+.07,top:z-.07,bottom:z+.07,height:1.15})))
].map(Object.freeze));
const floor=[battleCityBounds,{left:-12,right:12,top:-166,bottom:-140}];
const shrink=(r,n)=>({left:r.left+n,right:r.right-n,top:r.top+n,bottom:r.bottom-n});
const grow=(r,n)=>shrink(r,-n);
const inside=(r,p)=>p.x>=r.left&&p.x<=r.right&&p.z>=r.top&&p.z<=r.bottom;
export function battleCityWalkable(p,radius=.28){
 return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&floor.some(r=>inside(shrink(r,radius),p))&&
  !battleCityBuildings.some(r=>inside(grow(r,radius),p));
}
export function battleCitySegment(a,b,radius=.28){
 if(!battleCityWalkable(a,radius)||!battleCityWalkable(b,radius))return false;
 const dx=b.x-a.x,dz=b.z-a.z;
 return covered(floor.map(r=>clipFloor(a,dx,dz,shrink(r,radius))).filter(Boolean))&&
  !battleCityBuildings.some(r=>clipFloor(a,dx,dz,grow(r,radius)));
}
export function battleCityPoint(x,z,last){
 const q={x,z};
 if(!Number.isFinite(x)||!Number.isFinite(z))return last?{x:last.x,z:last.z}:battleCityEntrance();
 if(last&&battleCitySegment(last,q))return q;
 if(!last&&battleCityWalkable(q))return q;
 if(last){
  for(const p of [{x,z:last.z},{x:last.x,z}])if(battleCitySegment(last,p))return p;
  return {x:last.x,z:last.z};
 }
 return {x:-42,z:6};
}
const vertices=battleCityBuildings.flatMap(r=>{
 const a=grow(r,.31);
 return [{x:a.left,z:a.top},{x:a.right,z:a.top},{x:a.left,z:a.bottom},{x:a.right,z:a.bottom}];
}).filter(p=>battleCityWalkable(p));
// The two pier corners are real floor transitions, not a bridge over water.
vertices.push({x:-11.6,z:-141},{x:11.6,z:-141});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const links=vertices.map((p,i)=>vertices.map((q,j)=>i===j?0:battleCitySegment(p,q)?distance(p,q):Infinity));
export function battleCityRoute(from,to){
 if(!battleCityWalkable(from)||!battleCityWalkable(to))return [];
 if(battleCitySegment(from,to))return [{...to}];
 const nodes=[...vertices,from,to],n=nodes.length,start=n-2,end=n-1;
 const costs=Array(n).fill(Infinity),previous=Array(n).fill(-1),visited=new Set();costs[start]=0;
 for(let k=0;k<n;k++){
  let at=-1;
  for(let i=0;i<n;i++)if(!visited.has(i)&&(at<0||costs[i]<costs[at]))at=i;
  if(at<0||costs[at]===Infinity)return [];
  if(at===end)break;visited.add(at);
  for(let next=0;next<n;next++){
   if(visited.has(next)||at===next)continue;
   const gap=at<start&&next<start?links[at][next]:battleCitySegment(nodes[at],nodes[next])?distance(nodes[at],nodes[next]):Infinity;
   if(costs[at]+gap<costs[next]){costs[next]=costs[at]+gap;previous[next]=at;}
  }
 }
 const path=[];
 for(let i=end;i!==start;i=previous[i]){if(i<0)return [];path.unshift({...nodes[i]});}
 return path;
}
export function battleCityEntrance(){return {...boardFlight(),x:-42,z:6,bearing:Math.PI,yaw:0};}
export function battleCityTarget(p,goal){
 p.selection=null;p.destination=null;p.route=battleCityRoute(p,goal);p.aim=p.route.shift()||null;
 if(p.aim)p.destination=goal;
 return !!p.aim;
}
export function battleCityStep(p,dt,guided,keys,stick,reduced){
 if(keys.size||stick?.x||stick?.z){p.destination=null;p.route=[];}
 const aim=p.aim;
 const foot=deckStep(p,Math.min(.1,dt),Math.min(.45,guided),keys,stick,reduced,battleCityPoint);
 if(aim&&!p.aim){
  if(distance(p,aim)<.002){p.aim=p.route?.shift()||null;if(!p.aim){p.selection=p.destination;p.destination=null;}}
  else{p.destination=null;p.route=[];}
 }
 return foot;
}
export function battleCityNearest(p,max=4){
 const place=battleCityPlaces.slice().sort((a,b)=>distance(a,p)-distance(b,p))[0];
 return distance(place,p)<=max?place:null;
}
export const battleCityReferences=battleCityPlaces.map(p=>'https://yugipedia.com/wiki/'+p.source);
