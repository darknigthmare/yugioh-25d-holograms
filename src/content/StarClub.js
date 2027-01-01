import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { buildMissionDecks, getMission } from './SoloCampaign.js';

export const club={kind:'club',title:'Club de Duel',x:0,z:27.5,id:'club'};
export const entrance={...club,x:0,z:19.8};
export { inClub } from './StarWalkways.js';

export function displaysFor(loadouts) {
  return loadouts.map(([deck,name],i)=>{
    const s=i<3?-1:1;
    return {kind:'display',id:deck,deck,title:'Galerie · '+name,name,number:i,
      x:s*11.74,z:25.85+8*(i%3),stand:{x:s*9.54,z:25.85+8*(i%3)}};
  });
}

function cardsIn(pile) {
  const ids=new Map();
  for(const card of pile) {
    if(ids.has(card.id))ids.get(card.id).copies++;
    else ids.set(card.id,{...card,src:getLocalCardImagePath(card.id,'small'),copies:1});
  }
  return [...ids.values()];
}

// The guide and the Duel always use the same local templates. Grouping by
// card code here is only for the catalogue and never mutates the Deck.
export function clubDeck(id) {
  const decks=buildMissionDecks(id);
  if(!decks)return null;
  const {mainDeck,extraDeck}=decks.player;
  const mission=getMission(id);
  return {main:cardsIn(mainDeck),extra:cardsIn(extraDeck),mainCount:mainDeck.length,
    extraCount:extraDeck.length,briefing:mission.briefing,strategy:mission.strategy};
}
