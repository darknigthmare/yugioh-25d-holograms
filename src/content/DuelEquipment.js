// Each entry describes one screen-used design. Character-specific repaintings
// and later revisions remain separate work and are not counted as covered.
export const duelEquipment = Object.freeze([
  {id:'kingdom',label:'Gant à étoiles',series:'Royaume des Duellistes',kind:'glove',lifeStyle:'classic',reference:'https://yugipedia.com/wiki/Dueling_Glove',description:'Dix emplacements pour les étoiles gagnées dans le Royaume des Duellistes.'},
  {id:'battle-city',label:'Disque de Duel de Battle City',series:'Yu-Gi-Oh!',kind:'disk',lifeStyle:'classic',reference:'https://yugipedia.com/wiki/Duel_Disk',description:'Boîtier rouge, lame argentée articulée et cinq emplacements de monstres.'},
  {id:'academy',label:'Disque de la Duel Academy',series:'Yu-Gi-Oh! GX',kind:'disk',lifeStyle:'academy',reference:'https://yugipedia.com/wiki/Duel_Disk#Academy_Duel_Disk',description:'Coque rouge et blanche, plateau large et compteur intégré.'},
  {id:'chaos',label:'Disque du Chaos',series:'Éveil des Dragons',kind:'disk',lifeStyle:'classic',reference:'https://yugipedia.com/wiki/Chaos_Duel_Disk',description:'Coque mauve, griffes dorées et cœur rouge du modèle de Doma.'},
  {id:'yusei',label:'Disque de Yusei',series:'Yu-Gi-Oh! 5D’s',kind:'disk',lifeStyle:'5ds',reference:"https://yugipedia.com/wiki/Duel_Disk#Yusei's_Duel_Disk",description:'Coque blanche bordée de rouge et segments de lame profilés.'},
  {id:'zexal',label:'D-Pad de Yuma',series:'Yu-Gi-Oh! ZEXAL',kind:'disk',lifeStyle:'zexal',reference:'https://yugipedia.com/wiki/D-Pad',description:'Centre violet, protection rouge et lame bleue du D-Pad.'},
  {id:'arc-v',label:'Disque standard ARC-V',series:'Yu-Gi-Oh! ARC-V',kind:'disk',lifeStyle:'arc-v',reference:'https://yugipedia.com/wiki/Duel_Disk#Standard_Dimension',description:'Boîtier gris et lame lumineuse orange.'},
  {id:'vrains',label:'Disque de Playmaker',series:'Yu-Gi-Oh! VRAINS',kind:'disk',lifeStyle:'vrains',reference:'https://yugipedia.com/wiki/Duel_Disk#New_Model',description:'Terminal violet et noir, interface tactile et œil de l’IA.'},
  {id:'dimensions',label:'Disque de Kaiba · Dimensions',series:'The Dark Side of Dimensions',kind:'disk',lifeStyle:'dimensions',reference:'https://yugipedia.com/wiki/Duel_Disk',description:'Boîtier noir et bleu, secteurs holographiques et Deck virtuel.'},
  {id:'prototype',label:'Prototype du Royaume',series:'Royaume des Duellistes',kind:'disk',lifeStyle:'classic',zones:5,reference:'https://yugipedia.com/wiki/Duel_Disk#Duel_Disk_(version_1)',description:'Un disque relié au poignet par un câble, une carte centrale et quatre cartes périphériques. La sélection visuelle n’active pas les anciennes règles Expert.'},
  {id:'sevens',label:'Disque Goha · SEVENS',series:'Yu-Gi-Oh! SEVENS',kind:'disk',lifeStyle:'classic',zones:3,reference:'https://yugipedia.com/wiki/Duel_Disk#Yu-Gi-Oh!_SEVENS',description:'Corps blanc hexagonal, lame rouge en forme de 7 et trois zones en mode Rush. Le choix du modèle ne transforme pas les règles TCG en Rush Duel.'},
  {id:'go-rush',label:'Disque en G · GO RUSH!!',series:'Yu-Gi-Oh! GO RUSH!!',kind:'disk',lifeStyle:'classic',zones:3,reference:'https://yugipedia.com/wiki/Duel_Disk#Yu-Gi-Oh!_GO_RUSH!!',description:'Corps blanc, lame bleue sortant de l’arrière et silhouette en G à trois zones. Les règles Rush nécessitent un mode de jeu dédié.'}
].map(item=>Object.freeze({foldable:!['kingdom','yusei','vrains','prototype'].includes(item.id),zones:item.kind==='glove'||item.id==='vrains'?0:5,...item})));
export const duelEquipmentKey='ygo_city_equipment_v1';
export const defaultDuelEquipment='battle-city';
export function equipmentProfile(id){return duelEquipment.find(item=>item.id===id)||null;}
export function readDuelEquipment(win=globalThis.window){
  try{return equipmentProfile(win?.localStorage?.getItem(duelEquipmentKey))?.id||defaultDuelEquipment;}
  catch{return defaultDuelEquipment;}
}
export function saveDuelEquipment(win,id){
  if(!equipmentProfile(id))return false;
  try{win?.localStorage?.setItem(duelEquipmentKey,id);return !!win?.localStorage;}
  catch{return false;}
}
