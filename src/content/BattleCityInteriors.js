import {clipFloor} from './WalkSegments.js';
import {boardFlight,deckStep} from './StarFlight.js';

export const battleInteriorAltitude=768;
export const battleInteriors=Object.freeze({
 kame:Object.freeze({id:'kame',kind:'shop',subtitle:'Boutique de Solomon',entryLabel:'Entrer dans la boutique',title:'Kame Game Store · Intérieur',width:6.8,depth:9,height:3.35,entry:{x:0,z:3.25},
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
 }),
 museum:Object.freeze({id:'museum',kind:'museum',subtitle:'Exposition égyptienne · DM',entryLabel:'Visiter l’exposition',title:'Musée de Domino · La tablette',width:18,depth:19,height:7.6,entry:{x:0,z:7.8},
  source:'https://yugipedia.com/wiki/Domino_City_Museum',reference:'https://img.yugipedia.com/9/97/Yugioh_episode_52.png',
  description:'La salle de la tablette où Ishizu rencontre Kaiba, puis le Pharaon. Le sol vert clair et le grand support de pierre reprennent les vues de la série. La face de la stèle conserve son illustration originale.',
  obstacles:[{id:'tablet',left:-3.5,right:3.5,top:-8.1,bottom:-5.5},{id:'ishizu',left:-3.05,right:-2.35,top:-4.75,bottom:-4.05},
   ...[-6.4,6.4].flatMap(x=>[-5,1,6].map(z=>({id:'lamp-'+x+'-'+z,left:x-.275,right:x+.275,top:z-.275,bottom:z+.275})))],
  stations:[
   {id:'tablet',title:'La tablette des souvenirs',x:0,z:-2.7,camera:{x:0,y:2.2,z:2.9},look:{x:0,y:3,z:-6.6},text:'Ishizu montre à Kaiba une tablette qui réunit Seto, le Pharaon, le Dragon Blanc et le Magicien Sombre. La stèle relie les personnages actuels à leur passé égyptien.'},
   {id:'seto',title:'La lecture de Kaiba',x:-4.7,z:-4.1,camera:{x:-5.8,y:2.6,z:1},look:{x:-.7,y:3.2,z:-6.6},text:'Kaiba reconnaît sur la pierre une figure semblable à lui et le Dragon Blanc aux Yeux Bleus. Ishizu lui confie Obelisk et l’incite à organiser Battle City.'},
   {id:'pharaoh',title:'Le souvenir du Pharaon',x:4.7,z:-4.1,camera:{x:5.8,y:2.6,z:1},look:{x:.7,y:3.2,z:-6.6},text:'Yugi et Téa visitent ensuite cette exposition. Ishizu explique au Pharaon que les trois Dieux Égyptiens et les Objets du Millénium sont liés à ses souvenirs.'},
   {id:'ishizu',title:'Ishizu et les souvenirs',x:-2.7,z:-2.6,look:{x:-2.7,y:1.5,z:-4.4},text:'Ishizu est à l’origine de cette exposition. Elle cherche à réunir les trois Dieux Égyptiens et à aider le Pharaon à retrouver son passé. Cette rencontre rappelle son rôle dans Battle City.'},
   {id:'room',title:'La salle de l’exposition',x:0,z:3.5,look:{x:0,y:3,z:-6.6},text:'Ce parcours présente l’exposition de Battle City. Les autres collections, le musée du Caire et l’exposition du film Pyramid of Light ne sont pas confondus avec cette salle.'},
   {id:'exit',title:'Parvis du musée',x:0,z:8.7,look:{x:0,y:1.4,z:9.45},text:'Revenir sur le parvis du musée à la position conservée avant l’entrée.'}
  ]
 }),
 aquarium:Object.freeze({id:'aquarium',kind:'aquarium',subtitle:'Ocean World · DM',entryLabel:'Rejoindre Ocean World',title:'Aquarium · Îlot d’Ocean World',width:12,depth:10,height:12,entry:{x:0,z:3.4},openRoof:true,
  source:'https://yugipedia.com/wiki/Domino_Aquarium',reference:'https://img.yugipedia.com/f/fd/Dominoaquarium.png',
  description:'L’îlot de béton du bassin extérieur où Joey affronte Mako. Le public regarde depuis les gradins, de l’autre côté de l’eau. La circulation à pied est limitée à l’îlot.',
  obstacles:[],
  stations:[
   {id:'mako',title:'Côté de Mako',x:0,z:-3.4,look:{x:0,y:1.3,z:3.4},text:'Mako remplace Sachiko au spectacle Ocean World, puis accepte le défi de Joey. Chacun met deux cartes de localisation en jeu.'},
   {id:'joey',title:'Côté de Joey',x:0,z:2.5,look:{x:0,y:1.3,z:-3.4},text:'Joey et Mako se font face sur l’île de béton au milieu du bassin. Les règles particulières montrées à l’écran ne remplacent pas les règles TCG des exhibitions disponibles sur le parvis.'},
   {id:'water',title:'Le bassin extérieur',x:-4.8,z:0,look:{x:-11,y:.3,z:0},text:'L’eau entoure la plateforme. Le bassin et les gradins sont ceux d’un spectacle marin ; ils ne constituent pas une salle de Duel intérieure inventée.'},
   {id:'stands',title:'Les gradins d’Ocean World',x:4.8,z:0,look:{x:13,y:2.3,z:0},text:'Téa, Tristan et Solomon assistent au Duel depuis les tribunes. La quantité et la position des spectateurs ne sont pas simulées ici.'},
   {id:'exit',title:'Entrée de l’Aquarium',x:0,z:4.2,look:{x:0,y:1.4,z:9.5},text:'Quitter la visite du bassin et revenir au point conservé devant l’Aquarium.'}
  ]
 }),
 kaibacorp:Object.freeze({id:'kaibacorp',kind:'arena',subtitle:'Siège de Domino · DM épisode1',entryLabel:'Visiter l’arène KC',title:'KaibaCorp · Arène holographique',width:24,depth:32,height:10,entry:{x:3.3,z:14},
  source:'https://yugipedia.com/wiki/KaibaCorp_head_office',reference:'https://img.yugipedia.com/4/4e/DMx001_Holographic_technology.jpg',
  description:'La première arène holographique du siège de Domino : Terrain vert, gradins rouges, accès bleus et pupitres jaunes. Les bureaux américains et les versions GX restent des lieux distincts.',
  obstacles:[
   {id:'west-stands',left:-12,right:-7.1,top:-16,bottom:16},
   {id:'east-stands',left:7.1,right:12,top:-16,bottom:16},
   {id:'north-cockpit',left:-1.6,right:1.6,top:-16,bottom:-10},
   {id:'south-cockpit',left:-1.6,right:1.6,top:10,bottom:16},
   ...[-1,1].flatMap(x=>[-1,1].map(z=>({id:'projector-'+x+'-'+z,left:x*5.8-.5,right:x*5.8+.5,top:z*10-.5,bottom:z*10+.5})))
  ],
  stations:[
   {id:'field',title:'Le Terrain holographique',x:0,z:5,look:{x:0,y:1.4,z:-2},text:'Dans le premier épisode, les cartes de Yugi et Kaiba prennent forme dans cette arène. L’effet holographique transforme la présentation du Duel sans créer de nouvelles cartes.'},
   {id:'console',title:'Le poste du duelliste',x:0,z:-8.6,camera:{x:0,y:4.8,z:-6.5},look:{x:0,y:3,z:-10.4},text:'Les duellistes commandent le système depuis des postes surélevés. Les passerelles bleues et les pupitres jaunes sont visibles dans la première démonstration de la technologie.'},
   {id:'projector',title:'Le projecteur de l’arène',x:4.9,z:-8.4,look:{x:5.8,y:2.6,z:-10},text:'Les grands éléments de projection encadrent la zone des monstres. La visite garde ces volumes hors des passages à pied.'},
   {id:'stands',title:'Les gradins du siège',x:-5.8,z:0,look:{x:-9.8,y:3,z:0},text:'Les tribunes rappellent un stade antique. Cette arène appartient au siège de Domino ; elle ne reproduit ni la salle américaine de la saison Doma ni le toit de GX.'},
   {id:'exit',title:'Parvis de KaibaCorp',x:3.3,z:14.8,look:{x:3.3,y:1.4,z:15.9},text:'Revenir devant KaibaCorp, près des trois statues du Dragon Blanc, au point conservé avant l’entrée.'}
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
export function battleInteriorEntrance(id){const room=battleInteriors[id];return room?{...boardFlight(),...room.entry,room:id,selection:null,destination:null}:null;}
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
