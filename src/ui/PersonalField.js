import { nativeArtworkId } from './CardIdentity.js';
import { artworkInfo, mountArtwork } from './LocalArtwork.js';

// Only the catalogue and resolved, public Fields reach this renderer. Keep
// IndexedDB records and object URLs out of native state and environment URLs.
export const personalFieldIds = Object.freeze(['24056179', '101403056', '101403059', '101403062', '101403071']);

export function personalField(id) {
  const native = nativeArtworkId(id);
  return personalFieldIds.includes(String(native)) ? artworkInfo(native) : undefined;
}

export function paintPersonalField(layer, id) {
  layer.querySelector?.('.personal-field')?.remove();
  if (!personalField(id)) return;
  const frame = layer.ownerDocument.createElement('span');
  frame.className = 'personal-field';
  layer.appendChild(frame);
  mountArtwork(frame, nativeArtworkId(id));
}
