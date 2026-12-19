import { restoreAlbum } from './Album.js';
import { getSealedCard } from './Products.js';
import { createFoilCard } from './Finishes.js';
import './Finishes.css';

let selected = new Map();
export function useCollection(album) {
  selected = album.equipped;
}

export function restoreFinishes(raw) {
  useCollection(restoreAlbum(raw));
}

// Read the static card face only. The game object, including location or
// hidden information, must never be copied into a collection renderer.
export function wearFinish(front, id) {
  const key = selected.get(Number(id));
  if (!front || !key) return;
  const template = getSealedCard(id);
  if (!template || front.firstElementChild?.classList.contains('foil-card')) return;
  const layer = createFoilCard(template,key);
  layer.setAttribute('aria-hidden','true');
  front.prepend(layer);
}
