import { allVenues, displays, unlocked, valleyVenues } from '../content/StarCircuit.js';
import { club } from '../content/StarClub.js';
import { districts, railStops, summit } from '../content/StarTransit.js';
import { docks, schools, terraces } from '../content/StarWalkways.js';
import { valleyStops } from '../content/StarValley.js';
import { terminal } from '../content/StarFlight.js';
import { aquarium,aquariumWindow,aquariumLagoon } from '../content/StarAquarium.js';
import { clockSquare,clockScreen } from '../content/StarClockSquare.js';
import { museumStone } from '../content/StarMuseum.js';
import { shopPortal } from './StarStores.js';

export function previewStops(state,stores,visits=[]){
  return [
    ...allVenues, ...valleyStops, ...districts.flatMap(d=>d.sites),
    ...(state.champion?[summit]:[]), club, ...schools, ...displays,
    ...terraces, ...docks, ...railStops.map(d=>d.station), ...stores,
    ...valleyVenues.filter(v=>unlocked(state,v)),...visits,terminal,
    museumStone,shopPortal,clockSquare,clockScreen,aquarium,aquariumWindow,aquariumLagoon
  ];
}

// Reopening the map during the approach to a station should retain the
// ultimate destination, not the temporary boarding waypoint.
export function previewGoal(stops,destination,objective){
  let goal=destination?.next||destination;
  if(goal?.kind==='boarding')goal=railStops[goal.to]?.station;
  if(goal?.kind==='embark')goal=goal.to;
  if(!goal?.title)goal=objective;
  if(goal?.locator?.double)goal=aquarium;
  if(goal?.locator?.index===0)goal=clockSquare;
  if(goal?.combos&&goal.kind==='school')return goal;
  return stops.includes(goal)?goal:goal?.valley||stops[0];
}

const reasons={
  valley:'Chemin direct dans la Vallée',
  pier:'Accès direct au ponton',
  'same-pier':'Même ponton',
  'same-station':'Même gare',
  promenade:'Accès par les passerelles',
  shorter:'Le trajet direct évite un détour'
};
export function directions(route,walking=true){
  if(!route)return 'Ce lieu est actuellement inaccessible.';
  const {mode,ride,metres,reason}=route;
  const length=Math.round(metres)+'\u00a0m';
  if(!ride){
    if(metres<.55)return 'Sur place';
    if(!walking)return 'Visite directe · '+length+' sur la carte';
    return length+' à pied'+(reason?' · '+reasons[reason]:'');
  }
  return (mode==='sea'?'Navette':'Monorail')+' · '+ride.from+' → '+ride.to+
    '\n'+ride.seconds+'\u00a0s à bord'+(metres<.55?'':' · '+length+' à pied');
}

const labels={
  airship:'Gare aérienne',
  'museum-stone':'Galerie égyptienne','clock-square':'Place de l’Horloge','clock-screen':'Place de l’Horloge',
  aquarium:'Aquarium','aquarium-window':'Aquarium','aquarium-lagoon':'Aquarium',
  valley:'Terrains et aqueduc',site:'Sites du Port et des Jardins',club:'Club de Duel',
  school:'Cours d’entraînement',display:'Decks du Club',vista:'Promenades',
  dock:'Pontons',station:'Monorail',store:'Boutiques du Centre',meeting:'Combats de rue'
};
function category(v){
  return labels[v.kind]||(v.valley?'Invités de la Vallée':v.site?'Défis de quartier':'Tournoi des dix étoiles');
}

export function destinationMenu(stops,route,walking){
  const groups=[];
  const target=route?.place;
  for(const [i,v] of stops.entries()){
    const label=category(v);
    if(groups.at(-1)?.label!==label)groups.push({label,options:[]});
    const selected=v===target||(target?.combos&&v.kind==='school'&&v.id===target.id);
    groups.at(-1).options.push(`<option value="${i}"${selected?' selected':''}>${v.title}</option>`);
  }
  return `<div class="city-trip">
    <select aria-label="Destination sur le plan" aria-describedby="city-steps" name="city-destination">
      ${groups.map(g=>`<optgroup label="${g.label}">${g.options.join('')}</optgroup>`).join('')}
    </select>
    <output id="city-steps" aria-live="polite">${directions(route,walking)}</output>
    <button class="primary" data-city="follow-route"${route?'':' disabled'}>${walking?'Y aller':'Visiter'}</button>
  </div>`;
}
