// Lightweight city/menu contract. These are existing cards, not reconstructed Decks from an episode.
export const ridingAnimeProfiles=Object.freeze([1,2].map(version=>Object.freeze({
  version,key:'riding-anime-'+version,worldCode:version===1?511600373:511600374,
  title:'Riding Duel · Speed World'+(version===2?' 2':''),startingLP:4000,
  brief:version===1?'Les dommages retirent un compteur par tranche de mille. Les Magies autres que les Speed Spells vous font subir deux mille dommages.':
    'Dépense quatre, sept ou dix compteurs pour les effets du Terrain. Les dommages ne retirent plus les compteurs. Une Magie autre qu’une Speed Spell inflige toujours 2 000 dommages à son utilisateur.',
  rules:'Règles anime, cinq colonnes, procédures MR1. Compteurs dès le deuxième tour. Aucun XYZ, Lien ou Pendule. Pool libre, trois copies ; aucune liste Advanced datée revendiquée.',
  loans:Object.freeze(['synchron','resonator','overdrive','recovery','impact'])
})));
const three=ids=>ids.flatMap(id=>[id,id,id]);
const traps=[98427577,98427577,12607053,12607053,36361633,97077563,44095762];
const spells=[513000145,513000145,513000145,513000158,513000158,513000154,513000152];
const synchronLoan=(name,magic)=>Object.freeze({name,
  main:Object.freeze([...three([63977008,9365703,23571046,28859794,36472900,92676637,14943837,20932152]),4906301,4906301,...magic,...traps]),
  extra:Object.freeze([60800381,44508094,2322421,18013090,46195773,19974580])});
export const ridingAnimeDecks=Object.freeze({
  // Preserve the original Synchron and Resonator card order for existing saves.
  synchron:synchronLoan('Prêt Synchro · Synchron',spells),
  overdrive:synchronLoan('Accélération',[513000146,511000093,513000148,513000150,513000153,513000154,511000977]),
  recovery:synchronLoan('Retour Synchro',[511000780,511600294,513000149,513000158,100100525,32441317,513000145]),
  impact:synchronLoan('Contre-attaque',[511000972,513000159,513000155,513000156,511000978,513000147,513000157]),
  resonator:Object.freeze({name:'Prêt Synchro · Resonator',
    main:Object.freeze([...three([97021916,13708425,51925772,94664694,22754505,58843503,40225398,54343893]),19665973,19665973,...spells,...traps]),
    extra:Object.freeze([70902743,40529384,19974580])})
});
export function buildRidingAnimeDeck(id='synchron',resolve=code=>({id:String(code)})){
  const deck=ridingAnimeDecks[id];
  if(!deck)throw new Error('Unknown Riding loan Deck');
  const card=code=>{const value=resolve(code);if(!value)throw new Error('Missing Riding card '+code);return value;};
  return {main:deck.main.map(card),extra:deck.extra.map(card)};
}
