import { CLASSIC_FIELD_SPELLS } from '../core/ClassicFieldSpellEffects.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { basinCentres } from './StarWalkways.js';

const route=[
  ['59197169',0xc7a3ff,'Des lanternes tombent dans la crypte. La lumière faiblit à chaque pas des Elfes, tandis que les Magiciens et les Démons gagnent en force.'],
  ['22702055',0x66eeff,'L’eau monte dans les écluses. Un gardien a classé tous les monstres EAU au même endroit. Vérifie le Type sur chaque carte avant d’ouvrir les vannes.'],
  ['23424603',0xffad6a,'Les canalisations traversent une carrière à ciel ouvert. Au fond du ravin, un fossile incrusté dans la pierre indique le passage.'],
  ['86318356',0xffda73,'Les épis suivent le vent des moulins. Deux silhouettes traversent les prés. Guerrier et Bête-Guerrier portent le même sceau.'],
  ['87430998',0x96edb9,'Les racines retiennent les pierres de l’aqueduc. Une branche s’est glissée sous la plaque de Sogen. Les deux inscriptions se complètent.'],
  ['50913601',0xaecfff,'La foudre se déplace de crête en crête. Les trois tours du sommet répondent au passage des Dragons, des Bêtes Ailées et du Tonnerre.']
];

export const valleys=route.map(([id,hue,story],i)=>{
  const field=CLASSIC_FIELD_SPELLS.find(c=>c.id===id);
  const x=basinCentres[i];
  return {id,x,z:-71.5,stand:{x,z:-69.25},kind:'valley',title:field.name,hue,story,field,
    src:getLocalCardImagePath(id,'small'),steps:[1,2,3].map(n=>id+'-'+n)};
});
export const aqueduct={id:'aqueduct',x:0,z:-92,kind:'valley',stand:{x:0,z:-90.16},
  title:'Aqueduc des six sceaux',hue:0xffe59b};
export const valleyStops=[...valleys,aqueduct];
export const degrees=valleys.flatMap(d=>d.steps);
export const cleared=(state,place)=>place.steps.filter(id=>state.seals?.includes(id)).length;
export const litSeals=state=>new Set(valleys.filter(v=>cleared(state,v)===3).map(v=>v.id));
export function nextLand(state,spot=state.spot){
  const remaining=valleys.filter(v=>cleared(state,v)<3);
  const distance=v=>Math.abs(v.x-spot.x);
  return remaining.sort((a,b)=>distance(a)-distance(b))[0]||aqueduct;
}
export function validSeals(list){
  return Array.isArray(list)&&list.length<=degrees.length&&new Set(list).size===list.length&&list.every(id=>degrees.includes(id));
}
