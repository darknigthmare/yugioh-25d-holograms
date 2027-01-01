// Attested Pegasus cards, adapted to forty-card TCG lists. Quantities are
// design choices; the anime never reveals three complete forty-card lists.
const C=Object.freeze({world:'15259703',blue:'53183600',manga:'38369349',mermaid:'65458948',skull:'91842653',archer:'65570596',rabbit:'99261403',parrot:'62762898',alligator:'59383041',faceless:'28546905',needle:'88979991',ryuran:'2964201',shine:'82878489',jar:'50045299',gorgon:'52648457',relinquished:'64631466',ritual:'41426869',idol:'27125110',restrict:'63519819',poly:'24094653',piper:'55763552',illusionist:'38247752'});
const source='https://yugipedia.com/wiki/Maximillion_Pegasus%27_Decks';
const rows=[
 {id:'solomon',title:'Pegasus · Le livre des Toons',focus:'toon',
  main:{world:3,mermaid:3,blue:3,manga:3,skull:3,archer:3,rabbit:3,alligator:3,needle:3,parrot:3,faceless:2,ryuran:2,piper:2,illusionist:2,shine:1,gorgon:1},extra:{},
  opponentPlan:'Pegasus ouvre Toon World pour libérer ses Toons. Les premiers Toons attendent un tour avant d’attaquer et paient leurs attaques. Les effets sont ceux des cartes TCG.'},
 {id:'mokuba',title:'Pegasus · Illusions et Rituel',focus:'ritual',
  main:{world:3,mermaid:3,skull:3,blue:3,relinquished:3,ritual:3,archer:3,rabbit:3,alligator:3,illusionist:3,piper:3,faceless:3,parrot:2,jar:1,shine:1},extra:{},
  opponentPlan:'Le noyau Toon accompagne Relinquished et Black Illusion Ritual. Le Rituel et l’équipement d’un monstre adverse sont résolus par le moteur, avec les conditions TCG.'},
 {id:'kaiba',title:'Pegasus · Le regard aux mille yeux',focus:'fusion',
  main:{world:3,mermaid:3,blue:3,skull:3,relinquished:3,idol:3,poly:3,ritual:3,archer:3,rabbit:3,alligator:3,illusionist:3,piper:2,gorgon:1,shine:1},extra:{restrict:3},
  opponentPlan:'Thousand-Eyes Restrict exige réellement Relinquished, Thousand-Eyes Idol et une Fusion légale. Ses restrictions et son absorption suivent son texte TCG, avec les Toons comme seconde menace.'}
];
const expand=counts=>Object.freeze(Object.entries(counts).flatMap(([name,n])=>Array(n).fill(C[name])));
export const PEGASUS_TOON_VERSION=1;
export const pegasusToonProfiles=Object.freeze(rows.map(({main,extra,...entry})=>Object.freeze({...entry,
 source,canon:'Cartes attestées chez Pegasus dans la série. Noyau du Royaume des Duellistes, épisodes 26–27 et 35–39.',
 adaptation:'Composition et quantités adaptées au TCG à partir des cartes attestées du Royaume. Aucune liste anime complète de 40 cartes n’est prétendue.',
 sources:Object.freeze([source,'https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_026','https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_035','https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_038','https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_039']),
 laterSupport:Object.freeze([]),opponentDeck:expand(main),opponentExtraDeck:expand(extra)
})));
export const pegasusToonCardIds=Object.freeze([...new Set(pegasusToonProfiles.flatMap(p=>[...p.opponentDeck,...p.opponentExtraDeck]))]);
export const getPegasusToonProfile=id=>pegasusToonProfiles.find(p=>p.id===id)||null;
