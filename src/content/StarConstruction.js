// Club conditions supplement the Advanced list. They describe the Deck
// at registration, never a guaranteed opening hand or an automatic win.
const copies=(label,minimum,test,section='mainDeck')=>({label,minimum,section,
  count:deck=>deck[section].filter(test).length,
  accepts:test});
const named=(id,label,minimum=1,section)=>copies(label,minimum,c=>Number(c.id)===id,section);
const types=(label,test,minimum=1)=>({label,minimum,section:'extraDeck',
  count:deck=>new Set(deck.extraDeck.map(test).filter(Boolean)).size,
  accepts:(card,deck)=>!!test(card)&&!deck.extraDeck.some(c=>test(c)===test(card))});
const low=c=>c.level>0&&c.level<=4;
const level4=minimum=>copies('Monstres de Niveau 4',minimum,c=>c.level===4);
const traps=minimum=>copies('Pièges',minimum,c=>c.card_type==='trap');
const terrain=c=>c.isFieldSpell||c.race==='Field';
const attacker=c=>low(c)&&c.atk>=1700;
const extra=(id,label)=>named(id,label,1,'extraDeck');

export const constructionTrials=[
  {
    id:'start',name:'Première ligne',product:'starter',cover:14898066,mission:'first-formation',
    goal:'Bâtissez un premier Deck autour de monstres faciles à Invoquer.',
    tests:[copies('Monstres Normaux',24,c=>c.type==='Normal Monster'),level4(18)]
  },
  {
    id:'wall',name:'Tenir le choc',product:'duo',cover:13039848,mission:'hold-the-line',
    goal:'Tenez face à une entrée agressive avec des défenseurs et des Pièges.',
    tests:[copies('Niveau 1 à 4 et 1 700 DEF ou plus',5,c=>low(c)&&c.def>=1700),traps(5),named(40640057,'Kuriboh')]
  },
  {
    id:'soil',name:'Sous le même ciel',product:'duo',lot:1,cover:86318356,mission:'terrain-reading',
    goal:'Combinez un Terrain avec des monstres dont il renforce les caractéristiques.',
    tests:[named(86318356,'Sogen',2),copies('Guerriers ou Bêtes-Guerriers',12,c=>['Warrior','Beast-Warrior'].includes(c.race)),copies('Niveau 1 à 4 et 1 700 ATK ou plus',8,attacker)]
  },
  {
    id:'tribute',name:'La relève',product:'reinforced',cover:46986414,mission:'tribute-investment',
    goal:'Prévoyez des monstres à Sacrifier et des menaces de plusieurs Niveaux.',
    tests:[copies('Niveau 1 à 4',16,low),copies('Niveau 5 ou 6',2,c=>c.level===5||c.level===6),copies('Niveau 7 ou plus',4,c=>c.level>=7)]
  },
  {
    id:'ritual',name:'L’appel du Rituel',product:'tuck',cover:5405694,mission:'ritual-balance',
    goal:'Préparez le Soldat et sa Magie. Deux Niveaux 4 peuvent fournir les huit Niveaux nécessaires.',
    tests:[named(5405694,'Soldat du Lustre Noir',2),named(55761792,'Rituel du Lustre Noir',2),level4(12)]
  },
  {
    id:'fusion',name:'Trinité blanche',product:'legendary',cover:23995346,mission:'three-dragons',
    goal:'Rassemblez les trois Dragons Blancs et leur Fusion dans les bonnes sections.',
    tests:[named(89631139,'Dragon Blanc aux Yeux Bleus',3),named(24094653,'Polymérisation',2),extra(23995346,'Dragon Ultime dans l’Extra Deck')]
  },
  {
    id:'synchro',name:'Accord parfait',product:'structure',cover:44508094,mission:'synchronization',
    goal:'Associez votre Syntoniseur de Niveau 3 à des Niveaux 2 et 3 pour atteindre 8.',
    tests:[named(63977008,'Robot Synchronique',2),copies('Niveau 2',2,c=>c.level===2),copies('Non-Syntoniseurs de Niveau 3',3,c=>c.level===3&&!c.type.includes('Tuner')),extra(44508094,'Dragon Poussière d’Étoile dans l’Extra Deck')]
  },
  {
    id:'xyz',name:'Deux par deux',product:'legendary',lot:1,cover:84013237,mission:'rank-four',
    goal:'Multipliez les paires de Niveau 4 et prévoyez un moyen de rappeler un Matériel.',
    tests:[level4(20),named(83764718,'Monster Reborn'),extra(84013237,'Numéro 39 dans l’Extra Deck')]
  },
  {
    id:'link',name:'Deux flèches',product:'legendary',lot:2,cover:77637979,mission:'link-exchange',
    goal:'Variez les Niveaux en vue d’une Invocation Lien à deux Matériels.',
    tests:[copies('Niveau 1 à 3',6,c=>low(c)&&c.level<4),level4(14),extra(77637979,'LANphorhynchus dans l’Extra Deck')]
  },
  {
    id:'scales',name:'Entre les échelles',product:'structure-r',cover:94415058,mission:'pendulum-window',
    goal:'Deux échelles éloignées ouvrent la voie à plusieurs types d’Invocation.',
    tests:[copies('Échelle Pendule 1',2,c=>c.isPendulumMonster&&c.pendulumScale===1),
      copies('Échelle Pendule 8',2,c=>c.isPendulumMonster&&c.pendulumScale===8),level4(14),
      types('Types de monstres Extra',c=>c.extra_type,2)]
  },
  {
    id:'reserve',name:'Plan de secours',product:'duo',cover:44095762,mission:'measured-resistance',
    goal:'Préparez une réserve offensive distincte de votre défense. Le Side est contrôlé, puis mis de côté pour le Duel unique.',
    tests:[traps(4),copies('Niveau 1 à 4 et 1 700 DEF ou plus',4,c=>low(c)&&c.def>=1700),
      copies('Monstres de 1 700 ATK ou plus en Side',3,c=>c.card_type==='monster'&&c.atk>=1700,'sideDeck'),
      copies('Magies en Side',2,c=>c.card_type==='spell','sideDeck')]
  },
  {
    id:'final',name:'Trois voies',product:'expert',cover:31924889,mission:'adaptive-finale',
    goal:'Affrontez l’Examinateur avec plusieurs options dans l’Extra Deck.',
    tests:[copies('Magies de Terrain',2,terrain),level4(10),named(63977008,'Robot Synchronique',2),types('Types de monstres Extra',c=>c.extra_type,3)]
  }
].map((x,i)=>Object.freeze({...x,number:i+1}));
export const constructionIds=constructionTrials.map(x=>x.id);
export const constructionTrial=id=>constructionTrials.find(x=>x.id===id);

// These optional marks belong to training only. No tournament stakes,
// opponent unlocks, stars or campaign medals are attached to a Club Duel.
export function markConstruction(state,id,winner){
  if(!state||!constructionTrial(id))return false;
  const list=winner==='player'?'clubWins':'construction';
  if(winner!=null&&(winner!=='player'||!state.construction?.includes(id)))return false;
  if(state[list]?.includes(id))return false;
  (state[list]??=[]).push(id);
  return true;
}
