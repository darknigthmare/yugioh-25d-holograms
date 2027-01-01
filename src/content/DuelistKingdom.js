// Adapted solo campaign. The invitation includes Glory of the King's
// Opposite Hand. No collectible card, city star or Locator is wagered.
// https://yugipedia.com/wiki/Star_Chip
// https://yugipedia.com/wiki/Duelist_Kingdom
export const kingdomStages=Object.freeze([
  ['weevil','Weevil Underwood','Forêt',4],
  ['mako','Mako Tsunami','Rivage',1],
  ['rex','Rex Raptor','Terre Dévastée',2],
  ['mai','Mai Valentine','Demi-finale'],
  ['joey','Joey Wheeler','Finale'],
  ['pegasus','Maximillion Pegasus','Duel pour le titre']
].map(([id,name,title,terrain],index)=>Object.freeze({
  id,name,title,terrain,playoff:index<3?null:index-3,key:'kingdom-v1-'+id+'-'
})));

export function kingdomEligible(record,stage){
  if(!stage||record.victory)return false;
  return record.stars<10?stage.playoff===null:stage.playoff===record.round;
}

export function kingdomStakes(record,stage){
  if(!kingdomEligible(record,stage))return [];
  if(stage.playoff!==null)return [0];
  const balance=record.stars||2;
  return Array.from({length:Math.min(balance,10-balance)},(_,index)=>index+1);
}

// Only the circuit ledger is durable. A disqualification leaves zero on
// display until the first Duel of the next edition supplies a fresh glove.
export function accountKingdomDuel(record,stage,row){
  const {stake,winner,resultId}=row;
  if(!kingdomStakes(record,stage).includes(stake)||!['player','draw','opponent'].includes(winner))return null;
  if(!record.stars)record.stars=2;
  record.last={stage:stage.id,winner,stake};
  if(winner==='draw')return 'Égalité. Gant et place dans le tournoi conservés.';
  if(stage.playoff===null){
    record.stars+=winner==='player'?stake:-stake;
    if(record.stars===10)return 'Dix étoiles au gant. Le château s’ouvre pour la demi-finale.';
    if(record.stars)return (winner==='player'?'Mise remportée. ':'Mise perdue. ')+record.stars+'/10 ★ au Royaume.';
  }else if(winner==='player'){
    record.round++;
    if(stage.id==='pegasus'){
      record.victory=resultId;
      return 'Pegasus vaincu. Les trois âmes sont libres.';
    }
    return stage.id==='mai'?'Demi-finale gagnée. Joey t’attend en finale.':'Tournoi remporté. Présente ton invitation pour affronter Pegasus.';
  }else if(stage.id==='pegasus'){
    return 'Le titre reste à Pegasus. Tu peux reprendre ce Duel.';
  }
  record.eliminations++;record.stars=0;record.round=0;
  return 'Élimination. La prochaine édition commencera avec deux étoiles.';
}

export function kingdomRecord(circuit){
  const record={stars:2,round:0,eliminations:0,victory:null,last:null};
  for(const row of circuit?.history??[]){
    if(!row?.id?.startsWith?.('kingdom-v1-'))continue;
    const stage=kingdomStages.find(s=>row.id.startsWith(s.key));
    if(stage)accountKingdomDuel(record,stage,row);
  }
  return record;
}
