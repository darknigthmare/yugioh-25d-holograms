import { artworkInfo, mountArtwork } from './LocalArtwork.js';

// Only the catalogue and resolved, public Fields reach this renderer. Keep
// IndexedDB records and object URLs out of native state and environment URLs.
export const personalFieldIds = Object.freeze(['24056179', '101403056', '101403059', '101403062', '101403071']);

export function personalField(id) {
  return personalFieldIds.includes(String(id)) ? artworkInfo(id) : undefined;
}

export function paintPersonalField(layer, id) {
  layer.querySelector?.('.personal-field')?.remove();
  if (!personalField(id)) return;
  const frame = layer.ownerDocument.createElement('span');
  frame.className = 'personal-field';
  layer.appendChild(frame);
  mountArtwork(frame, id);
}
