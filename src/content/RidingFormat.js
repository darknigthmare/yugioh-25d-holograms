// Lightweight city/menu contract. These are existing cards, not reconstructed Decks from an episode.
export const ridingAnimeProfiles=Object.freeze([1,2].map(version=>Object.freeze({
  version,key:'riding-anime-'+version,worldCode:version===1?511600373:511600374,
  title:'Riding Duel · Speed World'+(version===2?' 2':''),startingLP:4000,
  brief:version===1?'Les dommages retirent un compteur par tranche de mille. Les Magies autres que les Speed Spells vous font subir deux mille dommages.':
    'Dépense quatre, sept ou dix compteurs pour les effets du Terrain. Les dommages ne retirent plus les compteurs.',
  rules:'Règles anime, cinq colonnes, procédures MR1. Compteurs dès le deuxième tour. Aucun XYZ, Lien ou Pendule. Pool libre, trois copies ; aucune liste Advanced datée revendiquée.',
  loans:Object.freeze(['synchron','resonator'])
})));
const three=ids=>ids.flatMap(id=>[id,id,id]);
const traps=[98427577,98427577,12607053,12607053,36361633,97077563,44095762];
const spells=[513000145,513000145,513000145,513000158,513000158,513000154,513000152];
export const ridingAnimeDecks=Object.freeze({
  synchron:Object.freeze({name:'Prêt Synchro · Synchron',
    main:Object.freeze([...three([63977008,9365703,23571046,28859794,36472900,92676637,14943837,20932152]),4906301,4906301,...spells,...traps]),
    extra:Object.freeze([60800381,44508094,2322421,18013090,46195773,19974580])}),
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
