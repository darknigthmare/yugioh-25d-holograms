import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { allVenues,playableDecks,loadouts } from './StarCircuit.js';

const featured=[91152256,70781052,6368038,13039848,46986414,89631139,
  77637979,44508094,40640057,84013237,48305365,14898066];

// Feature cards already present in the opponent's public tournament list.
// The billboard and the conversation refer to the same physical Deck entry.
export const posters=allVenues.map(({index})=>{
  const {opponent}=playableDecks('city-'+index+'-'+loadouts[0][0]);
  const cards=[...opponent.mainDeck,...opponent.extraDeck||[]];
  const card=cards.find(c=>Number(c.id)===featured[index]);
  if(!card)return null;
  return {card,copies:cards.filter(c=>c.id===card.id).length,
    icon:getLocalCardImagePath(card.id,'small'),src:getLocalCardImagePath(card.id,'cropped')};
});
