export const speedWorldReferences=Object.freeze([
  'https://yugipedia.com/wiki/Speed_World_(anime)',
  'https://yugipedia.com/wiki/Speed_World_2_(anime)'
]);

// Numerical exercises only. These values never enter a native Duel,
// create a card, validate an activation or resolve a Chain.
export function speedWorldExample(version=1,counters=[0,0],lp=[4000,4000]){
  if(![1,2].includes(version)||counters.length!==2||lp.length!==2||
    counters.some(n=>!Number.isInteger(n)||n<0||n>12)||lp.some(n=>!Number.isSafeInteger(n)||n<0))throw new RangeError('Invalid lesson values');
  return {version,counters:[...counters],lp:[...lp]};
}
const copy=s=>speedWorldExample(s.version,s.counters,s.lp);
const side=p=>{if(p!==0&&p!==1)throw new RangeError('Invalid example side');return p;};
export function speedStandby(s,turn=2){
  if(!Number.isSafeInteger(turn)||turn<1)throw new RangeError('Invalid example turn');
  const next=copy(s);
  if(turn>1)next.counters=next.counters.map(n=>Math.min(12,n+1));
  return next;
}
export function speedDamage(s,player,amount){
  side(player);if(!Number.isSafeInteger(amount)||amount<0)throw new RangeError('Invalid example damage');
  const next=copy(s);next.lp[player]=Math.max(0,next.lp[player]-amount);
  if(s.version===1)next.counters[player]=Math.max(0,next.counters[player]-Math.floor(amount/1000));
  return next;
}
export function speedOrdinarySpell(s,player){return speedDamage(s,side(player),2000);}
export function speedWorld2Math(s,player,cost,handSpeedSpells=0){
  side(player);
  if(s.version!==2||![4,7,10].includes(cost)||s.counters[player]<cost||
    !Number.isSafeInteger(handSpeedSpells)||handSpeedSpells<0||handSpeedSpells>Math.floor(Number.MAX_SAFE_INTEGER/800))throw new RangeError('Invalid exercise cost');
  const next=copy(s);next.counters[player]-=cost;
  if(cost===4)return {next:speedDamage(next,1-player,handSpeedSpells*800),pending:'damage',amount:handSpeedSpells*800};
  return {next,pending:cost===7?'draw-one':'choose-card-to-destroy',amount:1};
}

const question=(id,version,title,prompt,start,options,answer,explanation)=>Object.freeze({
  id,version,title,prompt,start,options:Object.freeze(options),answer,explanation
});
export const speedWorldLessons=Object.freeze([
  question('standby',1,'Deux réserves, une Standby Phase','Les réserves affichent 11 et 12 compteurs. Une Standby Phase commence après le premier tour. Quelles valeurs obtient-on ?',
    [11,12],['12 et 12','12 et 13','11 et 12'],0,'À partir du deuxième tour, les deux joueurs gagnent un compteur pendant chaque Standby Phase. Chaque réserve est plafonnée à douze.'),
  question('damage-floor',1,'Un dommage de 2 500','Vous avez six compteurs et subissez 2 500 dommages. Combien de compteurs reste-t-il ?',
    [6,4],['3','4','6'],1,'Speed World retire un compteur par tranche complète de mille points dans ce dommage. Deux compteurs sont retirés.'),
  question('first-turn',1,'Le tout premier tour','Les deux réserves commencent à zéro. Combien de compteurs affichent-elles à la première Standby Phase du Duel ?',
    [0,0],['1 et 1','1 et 0','0 et 0'],2,'Dans les deux versions de l’anime, les compteurs commencent à arriver au deuxième tour. La première Standby Phase laisse les réserves à zéro.'),
  question('ordinary-spell-one',1,'Une autre Magie sous Speed World','Une Magie qui n’est pas un Speed Spell est jouée. Avec cinq compteurs et 4 000 LP d’exemple, quel résultat obtient-on ?',
    [5,4],['3 compteurs et 2 000 LP','5 compteurs et 2 000 LP','3 compteurs et 4 000 LP'],0,'La pénalité vaut deux mille dommages. Sous Speed World, ce dommage retire aussi deux compteurs.'),
  question('damage-two',2,'Le même dommage, un autre Terrain','Sous Speed World 2, vous avez six compteurs et subissez 2 500 dommages. Combien de compteurs reste-t-il ?',
    [6,4],['4','6','3'],1,'Speed World 2 ne reprend pas la réduction automatique des compteurs liée aux dommages de Speed World.'),
  question('ordinary-spell-two',2,'La pénalité existe encore','Une Magie qui n’est pas un Speed Spell est jouée sous Speed World 2. Vous aviez cinq compteurs et 4 000 LP d’exemple.',
    [5,4],['3 compteurs et 2 000 LP','5 compteurs et 4 000 LP','5 compteurs et 2 000 LP'],2,'La pénalité de deux mille dommages demeure. Les cinq compteurs restent en place sous Speed World 2.'),
  question('cost-four',2,'Dépenser quatre compteurs','Le calcul annoncé utilise quatre de vos huit compteurs et trois Speed Spells en main. L’adversaire avait 4 000 LP d’exemple.',
    [8,4],['4 compteurs restants et 1 600 LP adverses','8 compteurs restants et 1 600 LP adverses','4 compteurs restants et 3 200 LP adverses'],0,'Le coût laisse quatre compteurs. Trois fois huit cents vaut deux mille quatre cents dommages, soit mille six cents LP restants.'),
  question('cost-seven',2,'Dépenser sept compteurs','Vous avez huit compteurs. Quel calcul correspond au coût de l’effet qui demande de piocher ?',
    [8,4],['2 compteurs restants, une pioche','1 compteur restant, une pioche','8 compteurs restants, une pioche'],1,'Sept compteurs sont dépensés, il en reste un. La résolution demanderait ensuite de piocher une carte.'),
  question('cost-ten',2,'Dépenser dix compteurs','Vous avez douze compteurs. Quel calcul correspond au coût de l’effet de destruction ?',
    [12,4],['12 compteurs restants','0 compteur restant','2 compteurs restants'],2,'Le coût laisse deux compteurs. Une vraie résolution devrait encore choisir une carte valide et traiter les réponses éventuelles.'),
  question('insufficient',2,'Une réserve insuffisante','Avec neuf compteurs, pouvez-vous payer un coût de dix ?',
    [9,4],['Non, la réserve reste à neuf','Oui, la réserve tombe à zéro','Oui, un compteur apparaît ensuite'],0,'Un coût de dix demande au moins dix compteurs. Une réserve insuffisante ne permet pas de le payer.')
]);
