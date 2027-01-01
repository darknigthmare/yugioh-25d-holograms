import { inValley } from './StarWalkways.js';
export const transitDuration = 6;
export const districts = [
  { title:'Centre', x:0, sites:[] },
  { title:'Port des lanternes', x:-120, sites:[
    { id:'harbour', x:-12, z:2, title:'Jetée des lanternes', text:'Sous les lampions, un vieux panneau annonce le départ du dernier train. Quelqu’un a remplacé l’heure par dix petites étoiles.', souvenir:'Billet de nuit' },
    { id:'mill', x:0, z:24, title:'Atelier des marées', text:'La roue entraîne un métier à sertir. Chaque tour dépose une étoile de cuivre dans le moule d’un gant. Au revers, le nom de la gare.', souvenir:'Sceau de cuivre' }
  ]},
  { title:'Jardins de verre', x:120, sites:[
    { id:'garden', x:12, z:2, title:'Belvédère des lucioles', text:'Les lucioles tracent six courbes dans les feuilles. Lorsque la rame passe, elles se rejoignent et dessinent le plan de la ville.', souvenir:'Herbier lumineux' },
    { id:'prism', x:0, z:24, title:'Serre des prismes', text:'Les grandes vitres séparent la lumière du Dôme. À tes pieds, les couleurs des six qualifications se rassemblent en un seul faisceau.', souvenir:'Prisme du Dôme' }
  ]}
].map(({title,x,sites},index)=>({
  title,index,x,z:0,
  station:{kind:'station',id:'station-'+index,x:x+(index?0:6),z:-15,title:'Station · '+title,district:index},
  sites:sites.map(site=>({...site,kind:'site',district:index,x:x+site.x}))
}));

export const summit={kind:'site',district:1,id:'summit',title:'Tour du dernier train',x:-95,z:0,
  text:'Au pied du réflecteur, les dix étoiles s’allument une à une. Au loin, le Dôme répond. Les rames de nuit s’arrêtent désormais pour tous les duellistes.'};

const siteIds = new Set(districts.flatMap(d=>d.sites.map(s=>s.id)));
// The two new stops use the existing line. The four district keepsakes
// remain tied to their original districts and saved identifiers.
export const railStops=[...districts,...['Vallée ouest','Vallée est'].map((title,i)=>{
  const index=i+3,x=i?54:-54;
  return {index,x,title,sites:[],station:{kind:'station',id:'station-'+index,x,z:-15,title:'Station · '+title,district:index}};
})];
export const railZone=spot=>inValley(spot)?railStops[spot.x<0?3:4]:districtOf(spot);
export function validDiscoveries(list) {
  return Array.isArray(list) && list.length<=siteIds.size && list.every(id=>siteIds.has(id)) && new Set(list).size===list.length;
}
export function districtOf(spot) {
  return districts[spot.x < -60 ? 1 : spot.x > 60 ? 2 : 0];
}
export function localStops(spot,champion=false) {
  if(inValley(spot))return [railZone(spot).station];
  const d=districtOf(spot);
  return champion&&d.index===1?[d.station,...d.sites,summit]:[d.station,...d.sites];
}
export function railArrival(index) {
  const {x,z}=railStops[index].station;
  return {x,z:z+2.25};
}
