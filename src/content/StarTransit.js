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
export function validDiscoveries(list) {
  return Array.isArray(list) && list.length<=siteIds.size && list.every(id=>siteIds.has(id)) && new Set(list).size===list.length;
}
export function districtOf(spot) {
  return districts[spot.x < -60 ? 1 : spot.x > 60 ? 2 : 0];
}
export function localStops(spot,champion=false) {
  const d=districtOf(spot);
  return champion&&d.index===1?[d.station,...d.sites,summit]:[d.station,...d.sites];
}
export function railArrival(index) {
  const {x,z}=districts[index].station;
  return {x,z:z+2.25};
}

// The concourse is a rectangle. Both outlying buildings have a single
// pedestrian doorway to the south of it. The railway never carries foot traffic.
export function districtWalkable(p,d,champion=false) {
  const dx=Math.abs(p.x-d.x);
  if(champion && d.index===1 && p.x>d.x+17.6) {
    return p.x<=-91 && Math.abs(p.z)<=(p.x < -101 ? 3.2 : 6.4);
  }
  return (dx<=17.6 && Math.abs(p.z)<=17.6)
    || (p.z>=17 && p.z<=28.5 && dx<=(p.z<19?3.2:6.4));
}
export function districtPath(p,q,d) {
  const onTower=spot=>d.index===1 && spot.x>d.x+17.6;
  if(onTower(p)&&onTower(q)&&Math.min(p.x,q.x)>=-101) return [q];
  const doors=spot=>onTower(spot)?[{x:spot.x,z:0},{x:d.x+16,z:0}]:spot.z>17.6?[{x:d.x,z:spot.z},{x:d.x,z:16}]:[];
  if(Math.min(p.z,q.z)>=19) return [q];
  return [...doors(p),...doors(q).reverse(),q];
}
