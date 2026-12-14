import { TokenModelAtlasPreview } from '../ui/TokenModelAtlasPreview.js';
import { createHologramMonsterModel } from '../ui/HologramMonsterModels.js';
import { getSealedCard } from './Products.js';

// Share the atlas camera, controls and renderer lifetime. Resolve only public
// printed monsters and never request avatar assets or a scene from a duel.
export class CollectionPreview extends TokenModelAtlasPreview {
  setAvatar(id) {
    const card = getSealedCard(id);
    if (this.disposed || card?.card_type !== 'monster') throw new Error('Monstre indisponible');
    this._disposeCurrentModel();
    this.presentationId = id;
    this.model = createHologramMonsterModel(card, { defense:this.defense });
    this.frameModel();
    this.renderer.domElement.setAttribute('aria-label', 'Modèle 3D de ' + card.name);
    this.host.dataset.tokenPose = this.defense ? 'defense' : 'attack';
    this.recenter();
    return true;
  }
}
