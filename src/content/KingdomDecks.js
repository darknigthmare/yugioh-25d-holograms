import {STARTER_CARDS} from '../cards.js';
import {kingdomCards} from './KingdomCards.js';
import {kingdomProfiles} from './KingdomProfiles.js';

const starter=new Map(STARTER_CARDS.map(c=>[c.id,c]));
export function buildKingdomDeck(id){
  const profile=kingdomProfiles[id];
  const clone=code=>{
    const card=kingdomCards[code]??starter.get(code);
    if(!card)throw new RangeError('Missing Kingdom card '+code);
    return {...card};
  };
  return {mainDeck:profile.opponentDeck.map(clone),extraDeck:profile.opponentExtraDeck.map(clone),sideDeck:[]};
}
