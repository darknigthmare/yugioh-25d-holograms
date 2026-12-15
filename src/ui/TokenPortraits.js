import portraits from './TokenPortraits.json' with { type: 'json' };
import { getTokenMonsterModelProfile } from './TokenMonsterModelProfiles.js';
import { REVIEWED_TOKEN_VISUAL_REFERENCES } from './ReviewedTokenVisualReferences.js';

// Keep direct illustrations and game renders separate from generator art.
// The latter illustrates the card creating a Token, not the Token itself.
const renders = new Map();
for (const { file, ids } of portraits.sheets) {
  ids.forEach((id, index) => renders.set(String(id), { path: '/tokens/portraits/' + file, index }));
}

export function tokenFace(id) {
  if (!['string', 'number'].includes(typeof id) || !/^\d{1,9}$/.test(String(id))) return;
  const model = getTokenMonsterModelProfile(id);
  if (!model) return;
  const printed = REVIEWED_TOKEN_VISUAL_REFERENCES[model.tokenCode]?.referenceArtPath;
  const imageId = model.tokenVisual.referenceImageId;
  if (printed) return { path: printed };
  if (imageId) return { path: '/tokens/reference/' + imageId + '.jpg' };
  return renders.get(model.tokenCode);
}

export function applyTokenFace(node, id) {
  const cell = tokenFace(id);
  if (!cell) return false;
  const { cols } = portraits;
  node.style.backgroundImage = 'url("' + cell.path + '")';
  if (cell.index == null) {
    node.style.backgroundSize = 'cover';
    node.style.backgroundPosition = 'center';
    node.dataset.tokenFace = 'illustration';
  } else {
    const step = 100 / (cols - 1);
    node.style.backgroundSize = cols * 100 + '% ' + cols * 100 + '%';
    node.style.backgroundPosition = cell.index % cols * step + '% ' + Math.floor(cell.index / cols) * step + '%';
    node.dataset.tokenFace = 'portrait';
  }
  return true;
}
