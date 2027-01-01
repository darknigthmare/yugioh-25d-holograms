import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../cards.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { CLASSIC_FIELD_SPELLS, getContinuousFieldSpellStatModifier } from '../core/ClassicFieldSpellEffects.js';
import { calculateBattleOutcome } from '../core/BattleEngine.js';

const cards=new Map([...STARTER_CARDS,...EXTRA_DECK_CARDS].map(c=>[Number(c.id),c]));
const types={Spellcaster:'Magicien',Fiend:'Démon',Fairy:'Elfe',Warrior:'Guerrier',Insect:'Insecte',
  Beast:'Bête','Beast-Warrior':'Bête-Guerrier',Rock:'Rocher',Dinosaur:'Dinosaure'};
const attributes={EARTH:'TERRE',WATER:'EAU',WIND:'VENT',DARK:'TÉNÈBRES',LIGHT:'LUMIÈRE'};
function copy(code){
  const card=cards.get(Number(code));
  const src=getLocalCardImagePath(card?.id,'small');
  if(!src)throw new Error('Carte absente de la Vallée · '+code);
  return Object.freeze({...card,src});
}
const dark=46986414,elf=15025844,sphere=39552864,skull=70781052,saggi=66602787;
const baby=88819587,blue=89631139,red=74677422,curse=28279543,ultimate=23995346,stardust=44508094;
const slime=68638985,giga=43793530,rock=13039848,dino=81823360,bug=54652250;
const celtic=91152256,axe=48305365,ox=5053103,vorse=14898066,tiger=49791927,beaver=32452818;
const gator=64428736,utopia=84013237,junk=63977008,time=71625222,spark=20721928;
const yami=59197169,umi=22702055,forest=87430998,mountain=50913601,sogen=86318356,waste=23424603;
const light=81777047,sea=82999629,wind=45778932,wetlands=2084239,jurassic=10080320,gaia=56594520;

// First and second rows each have three public monsters per side. The
// third row is an attack declared after replacing our own Field Spell.
const boards=new Map([
  [yami,{
    one:[sphere,elf,blue,skull,saggi,axe],
    tip:'Elfe Mystique est un Magicien. Vérifiez le Type sous chaque carte.',
    note:'Les Magiciens et les Démons gagnent 200 ATK/DEF. Sphère Mystique Lumineuse, de Type Elfe, perd 200 ATK/DEF.',
    two:[sphere,time,skull,elf,spark,dark],other:light,gain:700,
    clue:'Éclat Lumineux ajoute 500 ATK aux monstres LUMIÈRE. Vérifiez ensuite le signe du bonus de Yami.',
    why:'Les deux Magiciens LUMIÈRE gagnent 700 ATK mais perdent 200 DEF. La Sphère gagne 300 ATK au total, car Yami lui retire 200.',
    fight:[time,sphere],old:light,
    hint:'Éclat Lumineux quitte votre Zone Terrain. Yami renforce l’attaquant et affaiblit la cible.',
    detail:'Le Magicien du Temps gagne 200 ATK. La Sphère en perd 200.',
    amounts:[400,200]
  }],
  [umi,{
    one:[giga,slime,dino,baby,rock,slime],
    tip:'Umi cite des Types. L’Attribut EAU ne suffit pas.',
    note:'Les deux Crapauds Slime sont Aqua. Giga Gagagigo est un Reptile et Mégalobroyeur X un Dinosaure, même si les deux sont EAU.',
    two:[slime,rock,giga,dino,slime,elf],other:sea,gain:500,
    clue:'Umiiruka ajoute 500 ATK aux monstres EAU. Écartez ceux qui reçoivent aussi les 200 ATK d’Umi.',
    why:'Giga Gagagigo et Mégalobroyeur X ne gagnent que les 500 ATK d’Umiiruka. Chaque Crapaud Slime atteint 1400 ATK grâce aux deux Terrains.',
    fight:[slime,baby],old:wetlands,
    hint:'Crapaud Slime perd les 1200 ATK des Plaines Marécageuses avant de recevoir le bonus d’Umi.',
    detail:'Crapaud Slime retombe à 700 ATK puis gagne 200. Bébé Dragon conserve son ATK imprimée.',
    amounts:[700,300]
  }],
  [forest,{
    one:[gator,celtic,bug,beaver,baby,ox],
    tip:'Une Bête-Guerrier profite de la Forêt. Un Guerrier seul en est exclu.',
    note:'La Bête, l’Insecte et les deux Bêtes-Guerriers gagnent 200 ATK/DEF. Gardien Celtique et Bébé Dragon gardent leurs valeurs.',
    two:[beaver,bug,axe,gator,vorse,rock],other:sogen,gain:400,
    clue:'Cherchez le Type cité à la fois par Forêt et par Sogen.',
    why:'Guerrier Castor et Vorse Raider sont des Bêtes-Guerriers. Chacun reçoit deux bonus de 200 ATK/DEF, même en étant dans des camps différents.',
    fight:[gator,axe],old:sogen,
    hint:'Sogen est envoyé au Cimetière sans être détruit. L’Assaillant perd son bonus.',
    detail:'Épée de l’Alligator gagne 200 ATK. Assaillant à la Hache retrouve son ATK imprimée.',
    amounts:[400,200]
  }],
  [mountain,{
    one:[blue,dino,baby,giga,red,ultimate],
    tip:'Distinguez le Type Dragon des Types Dinosaure et Reptile. Une Fusion peut aussi être un Dragon.',
    note:'Les quatre Dragons gagnent 200 ATK/DEF, y compris le Dragon Ultime. Ni l’apparence ni le Niveau ne déterminent ce bonus.',
    two:[blue,baby,skull,stardust,curse,elf],other:wind,gain:700,
    clue:'Courant d’Air Ascendant ajoute 500 ATK aux monstres VENT. Montagne renforce tous les Dragons.',
    why:'Bébé Dragon et Dragon Poussière d’Étoile sont deux Dragons VENT. Chacun gagne 700 ATK et perd au total 200 DEF.',
    fight:[curse,elf],old:yami,defense:true,
    hint:'Comparez la nouvelle ATK du Dragon à la DEF d’Elfe Mystique après le départ de Yami.',
    detail:'La Montagne renforce le Dragon. Elfe Mystique perd les 200 DEF de Yami. L’attaquant ne perce pas la défense.',
    amounts:[200,200]
  }],
  [sogen,{
    one:[tiger,elf,junk,utopia,gator,vorse],
    tip:'Un Syntoniseur ou un monstre Xyz conserve son Type. Comparez Guerrier, Bête et Bête-Guerrier.',
    note:'Robot Synchronique et Utopie sont des Guerriers. Hache du Tigre et Vorse Raider sont des Bêtes-Guerriers. La Bête seule reste inchangée.',
    two:[rock,axe,gator,tiger,celtic,saggi],other:sogen,gain:400,
    clue:'Chaque joueur peut contrôler son propre exemplaire de Sogen. Les deux s’appliquent aux deux camps.',
    why:'Les deux Sogen ajoutent chacun 200 ATK/DEF à Assaillant à la Hache, Hache du Tigre et Gardien Celtique.',
    fight:[celtic,beaver],old:forest,defense:true,
    hint:'Les deux monstres bénéficient de Sogen. Comparez votre ATK à la DEF adverse.',
    detail:'Gardien Celtique gagne 200 ATK. Guerrier Castor passe d’un bonus de 200 DEF à un autre, sans les cumuler.',
    amounts:[300,100]
  }],
  [waste,{
    one:[giga,rock,curse,dino,gator,rock],
    tip:'Vérifiez le Type de Malédiction du Dragon et de Giga Gagagigo avant de les inclure.',
    note:'Les deux Soldats de Pierre et le Dinosaure gagnent 200 ATK/DEF. Les Types Dragon, Reptile et Bête ne changent pas.',
    two:[rock,dino,blue,dino,giga,rock],other:jurassic,gain:500,
    clue:'Monde Jurassique accorde 300 ATK/DEF aux Dinosaures. Les Rochers profitent uniquement de Terre Dévastée.',
    why:'Chaque Mégalobroyeur X gagne 200 puis 300 ATK/DEF, pour atteindre 2500 ATK et 500 DEF. Les deux Rochers gagnent 200 ATK/DEF.',
    fight:[rock,beaver],old:gaia,defense:true,
    hint:'Retirez les modifications d’ATK et de DEF de Puissance de Gaïa, puis appliquez Terre Dévastée.',
    detail:'Soldat de Pierre Géant gagne 200 ATK sur sa valeur imprimée. Guerrier Castor retrouve ses 1500 DEF.',
    amounts:[200,700]
  }]
]);

function slot(code,side,defense=false){
  const card=copy(code);
  const zone=(side?'Adversaire':'Vous')+' · '+(defense?'DEF':'ATK');
  return Object.freeze({card,zone,side,position:defense?'defense':'attack',
    attribute:attributes[card.attribute],race:types[card.race]||card.race});
}

function stats({card,position},fields){
  const mods=fields.map(field=>getContinuousFieldSpellStatModifier(card,field));
  const stat=key=>Math.max(0,mods.reduce((value,m)=>value+m[key],card[key]));
  return {position,getAtk:()=>stat('atk'),getDef:()=>stat('def')};
}

const solutions=new Map();
function makeLesson(fieldId,step){
  const b=boards.get(Number(fieldId));
  const id=fieldId+'-'+step,field=copy(fieldId);
  const opponentField=step===2?copy(b.other):null,replacedField=step===3?copy(b.old):null;
  const fields=opponentField?[field,opponentField]:[field];
  const row=step===1?b.one:step===2?b.two:b.fight;
  const slots=Object.freeze(row.map((code,i)=>slot(code,Number(i>=row.length/2),step===3&&i===1&&b.defense)));
  const base={id,fieldId,step,field,opponentField,replacedField,slots};
  const values=slots.map(monster=>stats(monster,fields));
  if(step!==3){
    const gain=step===1?200:b.gain;
    const correct=slots.flatMap(({card},i)=>values[i].getAtk()-card.atk===gain?[i]:[]);
    solutions.set(id,correct);
    return Object.freeze({...base,title:step===1?'Les Types favorisés':'Deux Terrains actifs',
      setup:(opponentField?'Vous contrôlez « '+field.name+' » et votre adversaire « '+opponentField.name+' ».':
        'Votre Terrain « '+field.name+' » est actif.')+' Les six monstres sont face recto.',
      goal:step===1?'Sélectionnez tous les monstres qui reçoivent le bonus de ce Terrain.':
        'Sélectionnez tous les monstres qui gagnent exactement '+gain+' ATK par rapport à leur ATK imprimée.',
      hint:step===1?b.tip:b.clue,explanation:step===1?b.note:b.why,choices:Object.freeze([])});
  }
  const [a,d]=values,defense=d.position==='defense';
  const result=calculateBattleOutcome(a,d);
  const damage=result.attackerDamage||result.defenderDamage;
  const actual=result.attackerDestroyed&&result.defenderDestroyed?'Deux monstres détruits · 0 dommage':
    result.defenderDestroyed?'Cible détruite · '+(damage?'adversaire −'+damage+' LP':'0 dommage'):
    result.attackerDestroyed?'Attaquant détruit · vous −'+damage+' LP':
    damage?'Aucun monstre détruit · vous −'+damage+' LP':'Aucun monstre détruit · 0 dommage';
  const [u,v]=b.amounts;
  const choices=defense?['Cible détruite · adversaire −'+u+' LP','Cible détruite · 0 dommage',
    'Aucun monstre détruit · vous −'+v+' LP','Aucun monstre détruit · 0 dommage']:
    ['Cible détruite · adversaire −'+u+' LP','Attaquant détruit · vous −'+v+' LP',
      'Deux monstres détruits · 0 dommage','Aucun monstre détruit · 0 dommage'];
  const index=choices.indexOf(actual);
  if(index<0)throw new Error('Issue de combat manquante · '+id);
  solutions.set(id,[index]);
  return Object.freeze({...base,title:'Changer de Terrain',choices:Object.freeze(choices),
    setup:'Vous remplacez « '+replacedField.name+' » par « '+field.name+' ». Après résolution, votre monstre attaque la cible en '+(defense?'Défense.':'Attaque.'),
    goal:'Quelle est l’issue du combat, sans autre effet ?',hint:b.hint,
    explanation:b.detail+' '+a.getAtk()+' ATK contre '+(defense?d.getDef()+' DEF':d.getAtk()+' ATK')+'. '+actual+'.'});
}

export const lessons=Object.freeze(CLASSIC_FIELD_SPELLS.flatMap(({id})=>[1,2,3].map(step=>makeLesson(id,step))));

export function solveLesson(lesson,indices){
  const expected=solutions.get(lesson?.id);
  if(!expected||!(Array.isArray(indices)||indices instanceof Set))return false;
  const picks=[...indices];
  return picks.length===expected.length&&expected.every(i=>picks.includes(i));
}
