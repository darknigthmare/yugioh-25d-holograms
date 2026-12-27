import { validateCampaignProgress } from './SoloCampaign.js';
import { TRAVEL_KEY, travelState } from './BeaconStory.js';

export const travelFileLimit = 1_500_000;
const format='ygo-archipelago';

export function encodeVoyage(state,campaign) {
  return JSON.stringify({format,version:1,travel:travelState(state,campaign),campaign});
}

// A local notebook can recover individual fields. A transfer must be complete.
// Compare with the canonical shape so an invalid position, missing mission or
// fabricated discovery cannot silently turn into a reset on another device.
function sameValues(value,expected) {
  if(value===expected) return true;
  if(!expected || typeof expected!=='object' || !value || typeof value!=='object'
    || Array.isArray(value)!==Array.isArray(expected)) return false;
  const keys=Object.keys(expected);
  return keys.length===Object.keys(value).length && keys.every(k=>Object.hasOwn(value,k) && sameValues(value[k],expected[k]));
}
export function readVoyage(text) {
  if(typeof text!=='string' || text.length>travelFileLimit) return null;
  let raw;
  try {raw=JSON.parse(text);} catch {return null;}
  if(raw?.format!==format || raw.version!==1 || !raw.campaign || !raw.travel) return null;
  const {valid,progress}=validateCampaignProgress(raw.campaign);
  if(!valid) return null;
  const travel=travelState(raw.travel,progress);
  if(!sameValues(raw,{format,version:1,travel,campaign:progress})) return null;
  return {travel,progress};
}

export function restoreVoyage({travel,progress}, {solo,hasActiveDuel}, storage, confirm) {
  if(hasActiveDuel()) return 'blocked';
  const results=Object.values(progress.missions);
  const wins=results.filter(entry=>entry.wins).length;
  const medals=results.reduce((n,entry)=>n+entry.bestMedal,0);
  const rewards=Object.values(travel.letters??{}).filter(letter=>letter.delivered).length;
  if(!confirm(`Remplacer votre carnet ET les résultats du parcours solo ?\n\nCe voyage contient ${wins}/12 victoires, ${medals}/36 médailles, ${travel.found.length}/3 archives et ${rewards}/3 souvenirs.\n\nLes Decks, la collection et les autres modes de jeu restent inchangés.`)) return 'cancelled';
  if(hasActiveDuel()) return 'blocked';

  const previous=storage.getItem(TRAVEL_KEY);
  const {progress:oldProgress,storageBlocked,message}=solo;
  storage.setItem(TRAVEL_KEY,JSON.stringify(travel));
  // Keep the existing solo controller as the only writer of the medal save.
  // If that write fails, put the original notebook and controller back.
  let saved=false;
  try {
    solo.progress=progress;
    solo.storageBlocked=false;
    saved=solo.persist();
  } finally {
    if(!saved) {
      Object.assign(solo,{progress:oldProgress,storageBlocked,message});
      if(previous===null) storage.removeItem(TRAVEL_KEY);
      else storage.setItem(TRAVEL_KEY,previous);
    }
  }
  return saved?'saved':'failed';
}
