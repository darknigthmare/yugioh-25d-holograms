import {pegasusToonCards} from './PegasusToonCards.js';
import {getPegasusToonProfile} from './PegasusToonProfiles.js';
export {PEGASUS_TOON_VERSION,pegasusToonProfiles,pegasusToonCardIds,getPegasusToonProfile} from './PegasusToonProfiles.js';
export {pegasusToonCdbSha256} from './PegasusToonCards.js';
export const getPegasusToonCard=id=>pegasusToonCards[String(id).replace(/^0+(?=\d)/,'')]||null;
// Native projections own mutable duel state. Keep the printed source frozen.
export function buildPegasusToonDeck(id){
 const profile=getPegasusToonProfile(id);if(!profile)throw new RangeError('Unknown Pegasus memory: '+id);
 const clone=code=>{const card=getPegasusToonCard(code);if(!card)throw new RangeError('Missing canonical Pegasus card: '+code);return {...card};};
 return {mainDeck:profile.opponentDeck.map(clone),extraDeck:profile.opponentExtraDeck.map(clone),sideDeck:[]};
}
