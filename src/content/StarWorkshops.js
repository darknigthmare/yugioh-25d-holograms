import { clubDeck } from './StarClub.js';

// Each demonstration begins in Main Phase 1. Only the cards in the
// exercise can be played. Every copy is drawn from the named Club list.
const dragon=89631139,elf=15025844,baby=88819587,celtic=91152256,kuriboh=40640057;
const vorse=14898066,axe=48305365,jinn=97590747,stone=13039848,tiger=49791927;
const soldier=5405694,ritual=55761792,poly=24094653,ultimate=23995346,reborn=83764718;
const tuner=63977008,time=71625222,saggi=66602787,stardust=44508094;
const utopia=84013237,lan=77637979;
const scenarios=[
  [
    {name:'Deux présences', hand:[dragon,reborn,baby], field:[elf], grave:[axe],
      prompt:'Faites venir le second monstre sans dépenser votre Invocation Normale.',
      hint:'Utilisez Monster Reborn sur le monstre au Cimetière. Le Dragon de Niveau 8 exige deux Sacrifices.',
      lesson:'L’Invocation Spéciale de Monster Reborn laisse votre Invocation Normale disponible. Les deux monstres ont pu être Sacrifiés.'},
    {name:'Sous les cartes posées',hand:[dragon,celtic],field:[-stone,baby,-elf],
      prompt:'Invoquez le Dragon en conservant un monstre sur le Terrain.',
      hint:'Choisissez le Dragon en main avant les Sacrifices. Vous pouvez aussi Sacrifier vos monstres face verso.',
      lesson:'Deux de vos trois monstres ont suffi. Leur position et leur Niveau ne changent pas le nombre de Sacrifices.'}
  ],
  [
    {name:'Du Cimetière au Rituel',hand:[soldier,ritual,reborn,stone],field:[axe],grave:[tiger,stone],
      prompt:'Préparez le Niveau manquant pour le Rituel du Lustre Noir.',
      hint:'Rappelez Hache du Tigre pour parvenir à 4 + 4. Inutile de Sacrifier le Soldat de Pierre Géant de votre main.',
      lesson:'La Magie Rituelle a utilisé des monstres de votre main ou de votre Terrain. Le Soldat du Lustre Noir a rejoint le Terrain.'},
    {name:'Le juste excédent',hand:[soldier,ritual,stone],field:[-stone,stone,elf],grave:[],
      prompt:'Réunissez assez de Niveaux sans ajouter un Sacrifice superflu.',
     hint:'Trois monstres de Niveau 3 fonctionnent. Avec un Niveau 4, deux Niveaux 3 restent nécessaires.',
     lesson:'Vous pouvez dépasser 8 si chaque Sacrifice est nécessaire pour atteindre ce seuil.'}
  ],
  [
    {name:'Le troisième Dragon',hand:[dragon,poly,dragon,reborn],field:[],grave:[dragon,baby],
      prompt:'Retrouvez le Dragon manquant puis réalisez la Fusion.',
      hint:'Rappelez le Dragon Blanc avec Monster Reborn. Activez ensuite Polymérisation et réunissez les trois exemplaires du nom demandé.',
      lesson:'Polymérisation peut utiliser les Dragons de votre main et de votre Terrain. Le troisième devait d’abord quitter le Cimetière.'},
    {name:'Le Dragon caché',hand:[poly,dragon,celtic],field:[-dragon,baby,dragon],grave:[kuriboh],
      prompt:'Fusionnez trois Dragons sans retourner le monstre posé au préalable.',
      hint:'Le Dragon Blanc posé vous appartient. Activez Polymérisation puis choisissez le Dragon de la main et les deux présents sur le Terrain.',
      lesson:'Le nom d’un de vos monstres face verso peut être vérifié pour la Fusion. Bébé Dragon n’a pas le nom demandé.'}
  ],
  [
    {name:'Le temps retrouvé',hand:[tuner,celtic],field:[saggi],grave:[time,kuriboh],
      prompt:'Réussissez une Synchro de Niveau 8 avec Robot Synchronique.',
      hint:'Invoquez Robot Synchronique normalement et utilisez son effet pour ramener Magicien du Temps. Les Niveaux font 3 + 2 + 3.',
      lesson:'Même avec ses effets annulés, Magicien du Temps a gardé son Niveau 2. Robot Synchronique est le seul Syntoniseur du groupe.'},
    {name:'Le dernier Niveau',hand:[kuriboh,axe],field:[elf,tuner],grave:[time],
      prompt:'Complétez la somme des Niveaux avec le bon monstre en main.',
      hint:'Invoquez Kuriboh pour ajouter 1 aux Niveaux 4 et 3. La Synchro demande exactement 8.',
      lesson:'Le Niveau 1 permet d’atteindre la somme exacte. Un second monstre de Niveau 4 aurait dépassé la cible.'}
  ],
  [
    {name:'Deux Niveaux identiques',hand:[jinn,stone],field:[vorse],grave:[elf],
      prompt:'Retrouvez une seconde carte de Niveau 4 pour Invoquer Utopie.',
      hint:'Invoquez La Jinn. Les Niveaux des Matériels Xyz doivent correspondre au Rang demandé.',
      lesson:'Les deux cartes sont attachées à Utopie comme Matériels. Elles n’ont pas été envoyées au Cimetière pour cette Invocation.'},
    {name:'Le Rang sous la pierre',hand:[reborn],field:[stone,axe],grave:[elf,stone],
      prompt:'Choisissez au Cimetière le monstre qui permettra une Invocation Xyz.',
      hint:'Utilisez Monster Reborn sur Elfe Mystique, de Niveau 4. Associez-la à Assaillant à la Hache.',
      lesson:'Seuls les deux Niveaux 4 ont été superposés. Le Soldat de Pierre Géant est resté sur le Terrain.'}
  ],
  [
    {name:'Une flèche libre',hand:[kuriboh],field:[celtic],grave:[baby],
      prompt:'Invoquez le second monstre puis placez LANphorhynchus dans une Zone Monstre Extra.',
      hint:'Commencez par Kuriboh. Pour ce Lien-2, les deux monstres n’ont pas besoin du même Niveau.',
      lesson:'Les deux monstres face recto ont fourni chacun un Matériel. Un monstre Lien arrive en Position d’Attaque.'},
    {name:'Un Lien en réserve',hand:[reborn],field:[-kuriboh,axe],grave:[baby,jinn],
      prompt:'Utilisez Monster Reborn puis formez un Lien avec le monstre rappelé.',
      hint:'Rappelez Bébé Dragon ou La Jinn et utilisez-le avec Assaillant à la Hache. Laissez Kuriboh face verso.',
      lesson:'Votre monstre posé ne pouvait pas servir directement de Matériel Lien. Les deux monstres face recto suffisent.'}
  ]
];
const decks=['tribute-investment','ritual-balance','three-dragons','synchronization','rank-four','link-exchange'];
const targets=[dragon,soldier,ultimate,stardust,utopia,lan];

export const workshops=scenarios.flatMap((rows,deck)=>{
  const {main,extra}=clubDeck(decks[deck]);
  const cards=[...main,...extra];
  return rows.map(({field,hand,grave=[],...copy},i)=>{
    const target=targets[deck],id=decks[deck]+'-'+(i+1);
    const lookup=code=>cards.find(c=>Number(c.id)===Math.abs(code));
    const pieces=[...field,...hand,...grave,...(deck>1?[target]:[])].map(Math.abs);
    for(const n of new Set(pieces)){
      if(!(pieces.filter(x=>x===n).length<=lookup(n)?.copies))throw new Error('Exemplaire manquant · '+id);
    }
    const reserve=main.find(c=>c.card_type==='monster'&&c.copies>pieces.filter(n=>Number(c.id)===n).length);
    return Object.freeze({...copy,deck,id,lookup,number:i+1,target:lookup(target),hand,field,grave,reserve:Number(reserve.id)});
  });
});
export const workshopIds=workshops.map(w=>w.id);
export const completedWorkshops=(s)=>s.workshops?.length||0;
export const workshopDone=(s,w)=>!!s.workshops?.includes(w.id);
export function markWorkshop(s,w){
  if(!workshops.includes(w)||workshopDone(s,w))return false;
  (s.workshops??=[]).push(w.id);
  return true;
}
