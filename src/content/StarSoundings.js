import { beacons, arrivedMark } from './StarSea.js';
import { lessons } from './StarValleyLab.js';
import { getContinuousFieldSpellStatModifier } from '../core/ClassicFieldSpellEffects.js';

// These are the six existing boards with two Field Spells. The receiver
// reads a face-up monster's *current* DEF. The minimum applies to the
// sum, and a second copy of Sogen is a separate continuous effect.
const assignments=[
  [0,'Une valeur négative allume le feu au minimum.'],
  [0,'L’Attribut EAU et le Type Aqua interviennent séparément.'],
  [1,'Ce Dinosaure bénéficie des deux Terrains.'],
  [4,'Chaque joueur contrôle son propre exemplaire de Sogen.'],
  [4,'Une Bête-Guerrier appartient aux deux listes de Types.'],
  [3,'Le premier Terrain agit sur le Type, le second sur l’Attribut.']
];
export function sounding(v){
  if(!beacons.includes(v))return null;
  const [offset,hint]=assignments[v.index];
  const lesson=lessons.find(x=>x.step===2&&x.fieldId===v.id);
  const slot=lesson.slots[offset];
  const c=slot.card,fields=[lesson.field,lesson.opponentField];
  const delta=fields.map(f=>getContinuousFieldSpellStatModifier(c,f).def);
  const result=Math.max(0,c.def+delta[0]+delta[1]);
  const values=new Set([result]);
  for(const n of [c.def,c.def+delta[1],c.def+delta[0],result+200,result+400]){
    if(n>=0)values.add(n);
    if(values.size===3)break;
  }
  const opts=[...values],shift=[0,2,1,1,2,0][v.index];
  const labels=opts.slice(shift).concat(opts.slice(0,shift));
  const terms=delta.map(n=>n<0?'− '+(-n):'+ '+n);
  return {lesson,offset,slot,fields,hint,options:labels,result,
    detail:`${c.def} ${terms.join(' ')} = ${c.def+delta[0]+delta[1]}.`+(c.def+delta[0]+delta[1]<0?' La DEF ne peut pas descendre sous 0.':'')};
}
export function lockSignal(state,sea,v,answer){
  if(!v||v.kind!=='buoy'||arrivedMark(sea)!==v||sounding(v)?.result!==answer)return false;
  if(!state.sounding?.includes(v.id))(state.sounding??=[]).push(v.id);
  return true;
}
