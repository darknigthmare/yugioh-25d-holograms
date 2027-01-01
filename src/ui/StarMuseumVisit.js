import { museumStone } from '../content/StarMuseum.js';
import { distance,locatorSites,unlocked } from '../content/StarCircuit.js';

const panels=[
  ['Le bracelet','À gauche, le duelliste présente une main ouverte. Des étoiles sont gravées sur son bracelet. Le gant du tournoi en reprend le motif.'],
  ['Le disque ailé','Deux tablettes se font face sur le socle. Le disque solaire suit la ligne qui les sépare. Dans la salle, la même ligne marque le centre du Terrain.'],
  ['La tablette','Le rival porte une main à son cœur. De l’autre, il avance une tablette vers le socle, comme un joueur qui s’apprête à poser sa carte.']
];
const overview=[museumStone.title,'La lumière rasante fait ressortir les deux profils et les traces de couleur dans la pierre. Examinez les trois motifs de la scène.'];

export function museumVisit({state,show,travel,button,layer,walk,has3D,face}){
  const venue=locatorSites.find(v=>v.index===3);
  function open(panel=-1){
    const detail=!!panels[panel];
    const [name,note]=panels[panel]||overview;
    const active=unlocked(state,venue);
    const tabs=[['Ensemble'],...panels].map(([label],i)=>
      `<button type="button" aria-pressed="${panel===i-1}" data-city="relic-${i}">${label}</button>`).join('');
    face(0);
    show('museum',`<aside class="museum-label">
      <small>Musée　 /　 Galerie égyptienne</small>
      <h2>${name}</h2><p>${note}</p>
      <nav aria-label="Détails de la stèle">${tabs}</nav>
      <nav>${active?button('loc-go-'+venue.locator.index,'Défier pour une carte','primary'):button('loc-map','Tournoi de la ville')}
        ${button('walk',has3D()?'Repartir':'Plan')}</nav>
      </aside>`,{detail,panel});
    layer.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  function command(id,view){
    if(id==='museum-stone'){
      if(distance(state.spot,museumStone)<3.15)open();
      else travel(museumStone);
      return true;
    }
    if(view!=='museum'||!/^relic-[0-3]$/.test(id))return false;
    open(Number(id.at(-1))-1);
    return true;
  }
  function keypress(key,focus){
    if(key!=='arrowright'&&key!=='arrowleft')return false;
    open((focus.panel+1+(key==='arrowright'?1:3))%4-1);
    return true;
  }
  function back(focus){
    if(focus.detail)open();
    else walk();
  }
  return {open,command,keypress,back};
}
