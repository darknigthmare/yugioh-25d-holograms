import { clubDeck } from './StarClub.js';

// Fixed, public teaching positions. The target is shown separately. A slot
// is one physical card, even when two slots share a passcode and picture.
const blue=89631139, dark=46986414, skull=70781052, stone=13039848, baby=88819587;
const elf=15025844, celtic=91152256, axe=48305365, vorse=14898066, jinn=97590747;
const ox=5053103, tiger=49791927, gator=64428736, beaver=32452818, imp=41392891;
const kuriboh=40640057, time=71625222, junk=63977008, saggi=66602787;
const mirror=44095762, trap=4206964, raigeki=12580477, reborn=83764718;
const ritual=55761792, soldier=5405694, poly=24094653, ultimate=23995346;
const yami=59197169, forest=87430998, sogen=86318356;
const arcanite=31924889, stardust=44508094, utopia=84013237, lan=77637979;

const hand=code=>[code,'Main'];
const monster=(code,n)=>[code,'Monstre '+n];
const set=(code,n)=>[code,'Monstre '+n+' · verso'];
const enemy=code=>[code,'Monstre adverse 1'];
const resolving=code=>[code,'Magie activée'];
const field=code=>[code,'Terrain'];
const grave=code=>[code,'Cimetière'];
const extra=code=>[code,'Zone Extra 1'];

function lesson(deck,number,target,slots,goal,setup,hint,explanation) {
  const {main,extra}=clubDeck(deck);
  const cards=[...main,...extra];
  const copy=code=>{
    const card=cards.find(c=>Number(c.id)===code);
    if(!card?.src)throw new Error('Carte absente du club · '+deck+' · '+code);
    return Object.freeze({...card});
  };
  return Object.freeze({
    id:deck+'-'+number, deck, target:copy(target), goal, setup, hint, explanation,
    slots:Object.freeze(slots.map(([code,zone])=>Object.freeze({card:copy(code),zone})))
  });
}

export const exercises=Object.freeze([
  lesson('tribute-investment',1,skull,
    [hand(vorse),monster(celtic,1),enemy(jinn),set(stone,3),hand(trap)],
    'Choisissez le Sacrifice pour Invoquer Crâne Invoqué.',
    'Crâne Invoqué est en main. Votre Invocation Normale est disponible.',
    'Vous pouvez Sacrifier un de vos monstres face verso.',
    'Au Niveau 6, un seul Sacrifice suffit. Vous pouvez choisir Gardien Celtique ou le Soldat de Pierre Géant posé.'),
  lesson('tribute-investment',2,blue,
    [monster(dark,1),hand(raigeki),monster(baby,2),enemy(axe),monster(elf,4)],
    'Choisissez les Sacrifices pour le Dragon Blanc aux Yeux Bleus.',
    'Le Dragon est en main. Vous pouvez encore effectuer votre Invocation Normale.',
    'Comptez les monstres que vous contrôlez, indépendamment de leur Niveau.',
    'Au Niveau 8, il faut deux Sacrifices. Magicien Sombre ne compte que pour un. Toute paire de vos trois monstres convient.'),

  lesson('ritual-balance',1,soldier,
    [monster(ox,2),resolving(ritual),field(sogen),hand(stone),hand(tiger)],
    'Choisissez les monstres à Sacrifier pour le Soldat du Lustre Noir.',
    'Le Soldat est en main. Rituel du Lustre Noir est en cours de résolution.',
    'Additionnez les Niveaux des monstres de votre main et de votre Terrain. Il faut atteindre 8.',
    'Bœuf de Combat et Hache du Tigre donnent 4 + 4. Le Niveau 3 ferait un Sacrifice superflu. Sogen ne change pas les Niveaux.'),
  lesson('ritual-balance',2,soldier,
    [hand(stone),set(stone,1),resolving(ritual),monster(axe,3),monster(stone,5),grave(elf)],
    'Trouvez un groupe de Sacrifices pour Invoquer le Soldat du Lustre Noir.',
    'Le Soldat est en main. Rituel du Lustre Noir est déjà activé.',
    'Vous pouvez dépasser 8 si chaque monstre choisi reste nécessaire.',
    'Trois Niveaux 3 donnent 9. Deux Niveaux 3 avec le Niveau 4 donnent 10. Dans les deux cas, en retirer un ramènerait le total sous 8.'),

  lesson('three-dragons',1,ultimate,
    [hand(blue),monster(baby,1),resolving(poly),hand(blue),monster(blue,4),field(forest)],
    'Sélectionnez les Matériels du Dragon Ultime aux Yeux Bleus.',
    'Polymérisation est en cours de résolution. Le Dragon Ultime attend dans votre Extra Deck.',
    'Cherchez le nom exact demandé par la Fusion dans votre main et sur votre Terrain.',
    'Les trois Dragons Blancs aux Yeux Bleus sont requis. Bébé Dragon partage leur Type, mais son nom est différent.'),
  lesson('three-dragons',2,ultimate,
    [enemy(blue),monster(blue,1),hand(imp),set(blue,3),resolving(poly),hand(blue)],
    'Choisissez les Dragons Blancs à utiliser pour la Fusion.',
    'Polymérisation est déjà activée. Un autre Dragon Blanc se trouve en face.',
    'Vous pouvez vérifier le nom de votre propre monstre face verso pour une Fusion.',
    'Utilisez les deux Dragons de votre Terrain, dont celui posé, et celui en main. Polymérisation ne donne pas accès au Terrain adverse.'),

  lesson('synchronization',1,arcanite,
    [monster(time,1),monster(junk,2),monster(vorse,3),monster(elf,4),monster(time,5),field(yami)],
    'Choisissez les Matériels Synchro du Magicien des Arcanes.',
    'Votre Syntoniseur est face recto. Yami est actif.',
    'Il faut un Syntoniseur et des non-Syntoniseurs de Type Magicien pour un total exact de 7.',
    'Robot Synchronique donne 3. Ajoutez Elfe Mystique ou les deux Magiciens du Temps. Vorse Raider a le bon Niveau, mais le mauvais Type.'),
  lesson('synchronization',2,stardust,
    [monster(kuriboh,1),monster(saggi,2),monster(celtic,3),monster(junk,4),monster(time,5),hand(reborn)],
    'Choisissez les Matériels du Dragon Poussière d’Étoile.',
    'Robot Synchronique vient de ramener Magicien du Temps en Défense, effets annulés.',
    'Les effets annulés ne retirent pas les Niveaux. Cherchez un complément de 5 au Syntoniseur.',
    'Robot Synchronique donne 3. Complétez avec 4 + 1 ou 3 + 2 pour atteindre exactement 8.'),

  lesson('rank-four',1,utopia,
    [monster(gator,1),hand(ox),monster(stone,2),monster(tiger,4),hand(mirror)],
    'Superposez les bons Matériels pour Numéro 39 : Utopie.',
    'Vous voulez effectuer une Invocation Xyz depuis votre Extra Deck.',
    'Il faut deux monstres face recto que vous contrôlez, chacun de Niveau 4.',
    'Épée de l’Alligator et Hache du Tigre ont le Niveau 4. Le Bœuf de Combat est encore en main.'),
  lesson('rank-four',2,utopia,
    [monster(utopia,1),monster(beaver,2),set(elf,3),monster(jinn,4),monster(axe,5)],
    'Préparez les Matériels d’un second exemplaire d’Utopie.',
    'Vous contrôlez déjà Utopie. Elfe Mystique est posée.',
    'Utopie possède un Rang. Cherchez deux monstres face recto avec un Niveau.',
    'Choisissez deux monstres parmi Guerrier Castor, La Jinn et Assaillant à la Hache. Utopie a un Rang et Elfe Mystique est face verso.'),

  lesson('link-exchange',1,lan,
    [monster(kuriboh,1),enemy(jinn),set(vorse,2),monster(beaver,4),hand(baby)],
    'Choisissez les Matériels Lien de LANphorhynchus.',
    'La Zone Monstre Extra est libre. Les monstres ont des Niveaux différents.',
    'Le texte demande deux monstres. Ils doivent être face recto sur votre Terrain.',
    'Kuriboh et Guerrier Castor comptent chacun pour 1. Leurs Niveaux et leurs Types peuvent différer.'),
  lesson('link-exchange',2,lan,
    [hand(axe),extra(lan),monster(celtic,2),monster(kuriboh,4),grave(baby)],
    'Choisissez les Matériels du deuxième LANphorhynchus.',
    'Un LANphorhynchus occupe votre Zone Monstre Extra et pointe vers deux zones libres.',
    'Un Monstre Lien peut compter pour 1. Il vous faut tout de même deux monstres.',
    'Avec Gardien Celtique et Kuriboh, utilisez une zone pointée. Avec le premier LANphorhynchus et un autre monstre, vous libérez la Zone Monstre Extra.')
]);

// These tests apply only to the twelve prepared boards. A live Duel uses
// the core, which may change the procedure or available zones via effects.
export function solves(exercise,indices) {
  const position=exercises.find(item=>item.id===exercise?.id);
  if(!position || !(Array.isArray(indices)||indices instanceof Set))return false;
  const picks=[...indices];
  if(!picks.length || new Set(picks).size!==picks.length ||
    picks.some(i=>!Number.isInteger(i)||i<0||i>=position.slots.length))return false;
  const chosen=picks.map(i=>position.slots[i]);
  if(chosen.some(s=>s.card.card_type!=='monster'))return false;
  const own=s=>/^Monstre [1-5]/.test(s.zone)||s.zone==='Zone Extra 1';
  const faceUp=s=>own(s)&&!s.zone.endsWith('verso');
  const heldOrOwn=s=>s.zone==='Main'||own(s);
  const level=chosen.reduce((total,s)=>total+s.card.level,0);
  switch(position.deck){
    case 'tribute-investment':
      return chosen.every(own)&&chosen.length===(position.target.level>=7?2:1);
    case 'ritual-balance':
      return level>=8 && chosen.every(s=>heldOrOwn(s)&&level-s.card.level<8);
    case 'three-dragons':
      return chosen.length===3&&chosen.every(s=>heldOrOwn(s)&&Number(s.card.id)===blue);
    case 'synchronization': {
      const tuner=s=>Number(s.card.id)===junk;
      return level===position.target.level && chosen.every(faceUp) && chosen.filter(tuner).length===1
        && (Number(position.target.id)!==arcanite || chosen.every(s=>tuner(s)||s.card.race==='Spellcaster'));
    }
    case 'rank-four':
      return chosen.length===2&&chosen.every(s=>faceUp(s)&&s.card.level===4);
    case 'link-exchange':
      return chosen.length===2&&chosen.every(faceUp);
    default:return false;
  }
}
