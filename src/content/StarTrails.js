import { allLoadouts, beaten, displays, hasFinish, nextVenue, outposts, techniques, trailIds, unlocked, valleyVenues } from './StarCircuit.js';
import { schools } from './StarWalkways.js';
import { summit } from './StarTransit.js';
import { aqueduct,cleared,degrees,nextLand } from './StarValley.js';

// The notebook only reads the results. A pin keeps the story thread
// through a transfer, without storing coordinates or trusting a total.
export function itinerary(state) {
  const trails=[];
  function append(title,count,total,place,task,ending){
    const done=count===total;
    trails.push({id:trailIds[trails.length],title,count,total,place:done?null:place,
      caption:done?ending:task,done});
  }
  const main=nextVenue(state);
  append('Les dix étoiles',state.fragments.length+Number(state.semi)+Number(state.champion),8,main,
    state.fragments.length<6?'Remportez le Duel pour inscrire un fragment du plan sur votre gant.':
    state.stars<10?'Il manque '+(10-state.stars)+' ★. Rejouez une qualification avec une mise adaptée.':
    state.semi?'Montez au Dôme pour disputer la finale.':'La rame de nuit vous attend pour la demi-finale.',
    'Le Dôme a proclamé votre victoire. La Tour du dernier train est ouverte.');
  for(const district of [1,2]){
    const duels=outposts.filter(v=>v.district===district);
    const v=duels.find(q=>!beaten(state,q));
    const place=v&&(unlocked(state,v)?v:v.site);
    const count=duels.reduce((n,q)=>n+Number(unlocked(state,q))+Number(beaten(state,q)),0);
    append(district===1?'Les sceaux du Port':'Les reflets des Jardins',count,4,place,
      v&&(v===place?'Présentez le souvenir « '+v.site.souvenir+' » et gagnez le Duel sans mise.':
        'Trouvez le souvenir « '+v.site.souvenir+' » pour accéder à '+v.title+'.'),
      district===1?'Le billet est poinçonné. Le sceau tient dans le creux du gant.':
        'Une feuille de l’herbier filtre la lumière du prisme.');
  }
  const lesson=allLoadouts.findIndex(([id])=>[1,2].some(n=>!state.practice.includes(id+'-'+n)));
  append('Les deux cours',state.practice.length,12,schools[+(lesson>=3)],
    lesson<0?'':'Réussissez l’exercice '+allLoadouts[lesson][1]+' '+(state.practice.includes(allLoadouts[lesson][0]+'-1')?'2':'1')+' sur le Terrain d’entraînement.',
    'Toutes les configurations des deux cours sont résolues.');
  const pending=displays.filter(d=>!hasFinish(state,d.deck));
  append('Les six techniques',6-pending.length,6,pending[0],
    pending.length?'Consultez le Deck du Club. Gagnez après une Invocation '+techniques[pending[0].deck].action+
      (pending[0].number>=3?' en revanche.':'.'):'',
    'Vos six finitions sont disponibles à l’Atelier du gant.');
  const titles=trails.slice(0,3);
  const missing=titles.find(t=>!t.done);
  append('La première rame',Number(state.champion)+outposts.filter(v=>beaten(state,v)).length+Number(!!state.dawn),
    6,missing?.place||summit,
    missing?'Gagnez la finale et les quatre défis de quartier. '+missing.caption:
      'Réunissez les quatre souvenirs au pied de la Tour et allumez le signal du matin.',
    'Le premier train a quitté le Port. La ville est ouverte à l’aube.');
  const land=nextLand(state);
  append('Le retour des eaux',state.seals.length+Number(!!state.sluice),degrees.length+1,land,
    land===aqueduct?'Les six sceaux sont allumés. Ouvrez la vanne sur le belvédère au nord de la Vallée.':
      land.title+' · '+cleared(state,land)+'/3. Comparez les Types, les effets des deux Terrains et les dégâts de combat.',
    'L’eau court des six arches jusqu’aux fontaines du marché. Les épreuves restent accessibles dans la Vallée.');
  const missingStones=valleyVenues.filter(v=>!beaten(state,v));
  // Follow the next playable invitation first. If every lit seal already
  // has its stone, guide the player to the nearest unlit seal.
  const next=missingStones.filter(v=>unlocked(state,v))
    .sort((a,b)=>Math.abs(a.x-state.spot.x)-Math.abs(b.x-state.spot.x))[0];
  append('Les pierres du gant',6-missingStones.length,6,next||land,
    next?'Défiez '+next.opponent.opponentName+' sur le Terrain « '+next.valley.title+' ». La première victoire sertit une pierre.':
      land.title+' · Terminez les trois épreuves pour inviter un adversaire sur ce Terrain.',
    'Votre gant porte les six couleurs de la Vallée. Le carnet garde la cérémonie de chaque victoire.');
  return trails;
}

export function tracked(state){
  return state.trail?itinerary(state).find(t=>t.id===state.trail):null;
}

export function setTrail(state,id) {
  const trail=itinerary(state).find(v=>v.id===id);
  if(!trail?.place)return;
  state.trail=id;
  return trail.place;
}

export const dawnScenes=[
  {title:'Les quatre témoins',text:'Sur le billet, le sceau de cuivre s’emboîte dans la marque du poinçon. Le prisme éclaire les nervures de l’herbier. Un trajet apparaît.'},
  {title:'Un arrêt de plus',text:'Une ligne d’or traverse les Jardins. À chaque arrêt, une étoile répond au signal du gant. Les quais se remplissent.'},
  {title:'Au-delà de minuit',text:'Le Dôme renvoie la lumière vers le Port. Au tableau des départs, la mention « dernier train » s’efface.'},
  {title:'La première rame',text:'À l’aube, la rame ouvre ses portes à tous les duellistes. Le gant brille toujours. Au Club, on mélange déjà les Decks.'}
];
export const sceneTime=5;
export const dawnDuration=dawnScenes.length*sceneTime;
export const sceneAt=t=>Math.max(0,Math.min(dawnScenes.length-1,Math.floor(t/sceneTime)));
