import { getTokenMonsterModelProfile } from './TokenMonsterModelProfiles.js';
import { REVIEWED_TOKEN_VISUAL_REFERENCES } from './ReviewedTokenVisualReferences.js';

// Only direct Token references are eligible. No generated image or creator art.
export function tokenFace(id) {
  if (!['string', 'number'].includes(typeof id) || !/^\d{1,9}$/.test(String(id))) return;
  const model = getTokenMonsterModelProfile(id);
  if (!model) return;
  const printed = REVIEWED_TOKEN_VISUAL_REFERENCES[model.tokenCode];
  if (printed?.referenceKind === 'printed-token' && printed.referenceArtPath === '/tokens/reviewed/' + model.tokenCode + '.png') {
    return { path: printed.referenceArtPath };
  }
  const imageId = model.tokenVisual.referenceImageId;
  if (/^\d{1,9}$/.test(String(imageId))) return { path: '/tokens/reference/' + imageId + '.jpg' };
}

export function applyTokenFace(node, id) {
  const face = tokenFace(id);
  if (!face) {
    // Recycled elements must not keep the previous Token's image.
    if (node.dataset.tokenFace) {
      delete node.dataset.tokenFace;
      node.style.backgroundImage = '';
      node.style.backgroundSize = '';
      node.style.backgroundPosition = '';
    }
    return false;
  }
  node.style.backgroundImage = 'url("' + face.path + '")';
  node.style.backgroundSize = 'contain';
  node.style.backgroundPosition = 'center';
  node.style.backgroundRepeat = 'no-repeat';
  node.dataset.tokenFace = 'illustration';
  return true;
}
