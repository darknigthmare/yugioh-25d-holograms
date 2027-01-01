import { getMission } from './SoloCampaign.js';

// The two lights are the two branches of the existing ticket quest.
// Every round uses a public strict list. The pilot and the cadet still
// meet at their own posts, even when they borrow the other's cards.
const routes={
  lamp:{
    title:'La rame des revenants',souvenir:'Le poinçon solaire',
    heats:[
      {island:false,list:'ritual-balance',title:'La lampe du quai',
        intro:'Le verre du fanal chauffe, mais la rame repart dans trois minutes. Si tu gagnes, je la retiens ici. Mon frère saura où descendre.',
        outro:'Le départ est suspendu. Un faisceau passe au-dessus du toit du train et file vers les quais d’ambre. Le Cadet t’attend sur l’autre rive.'},
      {island:true,list:'adaptive-finale',title:'Le passager sans nom',
        intro:'La lampe projette un prénom sur le billet. C’est celui de mon frère. Le dernier Duel doit garder la lumière allumée jusqu’à son arrivée.',
        outro:'Dans le halo, deux frères se reconnaissent avant même que la passerelle ne touche le quai. Le Cadet te tend le poinçon. Sur la tranche, tu lis enfin les deux prénoms.'}
    ]
  },
  lanterns:{
    title:'Sous la ligne de flottaison',souvenir:'La rose des profondeurs',
    heats:[
      {island:true,list:'link-exchange',title:'La première balise',
        intro:'Les balises transmettent des intervalles, comme les flèches d’un Monstre Lien. Je dois en retrouver le rythme. Jouons, je compte sur toi.',
        outro:'Trois éclats, une pause, deux éclats. Le pilote a reconnu le code des bâtisseurs. Porte la séquence au Quai des départs, dans la Cité.'},
      {island:false,list:'pendulum-window',title:'La route invisible',
        intro:'Mon frère est à la barre. J’ai deux fréquences pour la dernière écluse, et je dois trouver le bon intervalle avant la marée haute. Prêt pour le dernier Duel ?',
        outro:'Le bac franchit l’écluse, phares éteints. À quai, le pilote rend à son frère la moitié d’étoile perdue. Ils gravent ensemble le tracé du chenal sur ta boussole.'}
    ]
  }
};
export const finals=Object.entries(routes).flatMap(([signal,{heats,title,souvenir}])=>heats.map((round,i)=>{
  const opponent=getMission(round.list);
  return Object.freeze({...round,signal,leg:i+1,souvenir,series:title,
    rival:getMission(round.island?'first-formation':'three-dragons').opponentName,
    location:round.island?'Quais d’ambre':'Quai des départs',opponent,
    firstPlayerId:i?'opponent':'player',key:'strait-'+signal+'-'+(i+1)+'-'});
}));
export const finalFor=(signal,leg)=>finals.find(h=>h.signal===signal&&h.leg===leg);

export function seriesProgress(state){
  const signal=state?.passage;
  const first=finalFor(signal,1);
  if(!first)return null;
  const second=finalFor(signal,2);
  const heats=[first,second];
  let tally=0;
  for(const entry of state.history){
    if(entry.winner!=='player'||!entry.id.startsWith(heats[tally].key))continue;
    tally++;
    if(tally===2)break;
  }
  return {signal,heats,tally,next:heats[tally],title:first.series,
    souvenir:tally===2?first.souvenir:null};
}
