import { pairing,replayAscent } from './StarAscent.js';

// Piece order on both the street displays and the pocket map.
export const locatorSlots=[5,4,0,3,1,2];

// The city tournament uses its own ante. The glove, collection and the
// exhibition score never take part. Each entry is reconstructed on import.
export const stages=[
  [0,'Place de l’Horloge','Qualification',
    'La cloche donne le départ. Ta première carte indique cette place. Tiens la mienne face au soleil, on y distingue une autre rue. Le vainqueur emporte les deux.',
    'Un trait traverse le bassin. Quatre autres duellistes détiennent les quartiers manquants.'],
  [1,'Marché de nuit','Qualification',
    'Depuis le toit des halles, je vois chaque Duel dans la rue. Un emplacement sur ton disque est encore libre. On joue pour le remplir ?',
    'Les rues du marché apparaissent au creux de ta main.'],
  [3,'Hall du musée','Qualification',
    'Sur cette stèle, les deux adversaires se défient déjà. Mon morceau du plan porte le même dessin que l’entrée du musée.',
    'Le contour du musée rejoint les lignes du monorail.'],
  [8,'Quai des départs','Qualification',
    'La mer efface les traces, sauf celles que l’on grave sur nos cartes. Je mise le tracé du port.',
    'Un rayon bleu relie les quais au centre-ville.'],
  [2,'Place des fontaines','Qualification',
    'Les reflets changent suivant l’angle. Essaie de tenir les cartes dans l’axe du jet d’eau. Prêt pour le Duel ?',
    'La dernière ligne de tram apparaît au bord du bassin.'],
  [5,'Pont du dirigeable','Quart de finale',
    'Huit places à bord. Le pont sert d’arène pendant la traversée. On nous attend sur l’île au lever du jour.',
    'Le dirigeable entame sa descente. Au bout de l’île, quatre nacelles s’élèvent au-dessus des ruines.'],
  [6,'Tour de Duel','Demi-finale',
    'Au niveau de la mer, on ne distingue même plus les tribunes. Garde les yeux sur le Terrain. Celui qui gagne reste au sommet.',
    'Les nacelles sont en place. Il ne reste que deux disques en ligne, dont le tien.'],
  [7,'Sommet de la tour','Finale',
    'On se retrouve enfin. Nous avons tous les deux commencé avec un seul morceau de carte. Il est temps de savoir qui ramènera le titre en ville.',
    'La tour transmet ton nom aux écrans de la ville. Sous l’horloge, la foule salue ta victoire.']
].map(([host,title,label,brief,after],index)=>Object.freeze({
  host,title,label,brief,after,index,key:'locator-'+(index+1)+'-',air:index===5,tower:index>5
}));

export const otherStages=stages.slice(6).flatMap(stage=>[4,6,7].filter(i=>i!==stage.host)
  .map(host=>Object.freeze({...stage,host,key:stage.key+'r'+host+'-'})));

// Two entrants on four pieces each can stake the pair. The two missing
// locations are derived from the route, never supplied by a save file.
export const oceanStage=Object.freeze({
  index:-1,host:2,key:'locator-aquarium-',double:true,label:'Qualification · Mise double',
  title:'Arène de l’aquarium',
  brief:'Quatre cartes chacun. Tu veux finir les qualifications ici, devant les tribunes ? Mes deux cartes complètent ton plan. Je les mise contre les deux dernières que tu as gagnées.',
  after:'Les deux fragments de la baie se rejoignent. Le plan révèle la gare aérienne du Centre.'
});
export const remainingLocations=record=>stages.slice(1,5).filter(s=>!record.pieces.includes(s.index+1));

export function eligible(record,stage){
  const n=record.pieces.length;
  if(stage===oceanStage)return n===4&&remainingLocations(record).length===2;
  if(stage.index<5)return n<6&&!record.pieces.includes(stage.index+1)&&(stage.index===0||n>1);
  const host=stage.index>=6&&record.draw?record.draw[stage.index-6]:stages[stage.index].host;
  return n===6&&stage.index===5+record.knockout&&stage.host===host;
}

// Stake the last acquired piece. Losing the registration card eliminates
// the entrant. The next appearance must be a new start at the clock.
export function accountForDuel(record,stage,winner){
  const {pieces}=record;
  if(!pieces.length)pieces.push(0);
  if(winner==='draw')return 'Égalité. La rencontre est à rejouer. Tu conserves tes cartes.';
  if(stage===oceanStage){
    if(winner==='opponent'){
      const lost=pieces.splice(-2);
      return 'Deux cartes perdues · '+lost.map(i=>stages[i-1].title).join(' et ')+'. Il te reste deux cartes. Retrouve les duellistes en ville.';
    }
    pieces.push(...remainingLocations(record).map(s=>s.index+1));
    return stage.after;
  }
  if(stage.index<5){
    if(winner==='opponent'){
      const lost=pieces.pop();
      if(!lost){
        record.eliminations++;
        return 'Ta dernière carte revient à ton adversaire. Tu es éliminé de cette édition. Inscris-toi à la prochaine sous l’horloge.';
      }
      return 'Carte perdue · '+stages[lost-1].title+'. Tu peux la récupérer dans un nouveau Duel.';
    }
    pieces.push(stage.index+1);
    return pieces.length===6?'Les six cartes s’illuminent. Le plan révèle le point de rendez-vous des huit finalistes.':stage.after;
  }
  if(winner==='opponent')return 'Défaite. Reprends cette manche depuis ton dernier point de contrôle.';
  record.knockout++;
  return stage.after;
}

export function locatorRecord(state){
  const record={pieces:[0],knockout:0,eliminations:0};
  if(state.ascent){
    const match=replayAscent(state.ascent);
    record.draw=match&&pairing(match)||[];
  }
  for(const row of state.history){
    if(!row.id.startsWith('locator-'))continue;
    const stage=row.id.startsWith(oceanStage.key)?oceanStage:stages.find(s=>row.id.startsWith(s.key));
    if(stage)accountForDuel(record,stage,row.winner);
  }
  return record;
}
