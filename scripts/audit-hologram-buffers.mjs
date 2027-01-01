/** Compare the same existing models in two builds, independently of storage type. */
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';
import { getCardImageUrl } from '../src/cards.js';
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };

const allReferences = process.argv.includes('--references');
const cards = [
  '89631139','74677422','46986414','91152256','70781052','40640057','71625222','63977008',
  '10000000','10000010','10000020','70095154','89943723','97165977','14558127','23995346'
].map(id => ({ id }));
const tokens = Object.keys(TOKEN_MONSTER_MODEL_PROFILES)
  .filter((id, index) => allReferences ? tokenFace(id) : index % 30 === 0)
  .map(id => ({ id, type: 'Token Monster', isToken: true }));

if (allReferences) {
  const { resources } = await loadNativeAuditInputs();
  const unique = new Map();
  for (const code of resources.cards.keys()) {
    const row = createNativeCardTemplate(resources,code);
    if (!row || row.card_type !== 'monster' || unique.has(row.id)) continue;
    const url = getCardImageUrl(row.id);
    const path = url === '/custom-card-back.png' ? bundled[row.id] : url;
    if (path && existsSync(new URL('../public'+path,import.meta.url))) unique.set(row.id, row);
  }
  cards.splice(0, cards.length, ...unique.values());
}

function inspect(card, defense) {
  const model = createHologramMonsterModel(card, { defense });
  let rowRef;
  if (allReferences) {
    const path = card.isToken ? tokenFace(card.id)?.path : bundled[card.id] || getCardImageUrl(card.id);
    if (!path || !existsSync(new URL('../public'+path,import.meta.url))) throw Error('Missing reference '+card.id);
    rowRef = path;
  }
  const sha = createHash('sha256');
  const row = { id: card.id, token: !!card.isToken, defense, bytes: 0, jointBytes: 0, triangles: 0 };
  sha.update(JSON.stringify([model.userData.profile.id, model.userData.partNames, model.matrix.elements]));
  if (rowRef) {
    row.reference = rowRef;
    model.updateMatrixWorld(true);
    sha.update(JSON.stringify(model.matrixWorld.elements));
    const { pose, life } = model.userData.poseRig;
    row.samples = 0;
    for (const kind of ['summon','casting','attack','recoil']) {
      const action = createHologramPoseAnimation(model, {kind});
      for (const t of [.2,.5,.75]) {
        if (!action.update(t)) throw Error('Pose failed '+card.id);
        const sample = [...pose.value.toArray(),...life.value.toArray()];
        if (!sample.every(Number.isFinite) || !(life.value.y > 0)) throw Error('Invalid pose '+card.id);
        sha.update(JSON.stringify(sample));
        row.samples++;
      }
      action.dispose();
      if (pose.value.lengthSq() || life.value.x !== 0 || life.value.y !== 1 || life.value.z !== 0 || life.value.w !== 0) throw Error('Pose leaked '+card.id);
    }
  }
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { geometry, material } = mesh;
    row.triangles += (geometry.index || geometry.attributes.position).count / 3;
    sha.update(JSON.stringify([mesh.name, material.color?.getHex(), material.emissive?.getHex(), material.opacity]));
    for (const [name, attr] of Object.entries({ ...geometry.attributes, index: geometry.index })) {
      if (!attr) continue;
      if (rowRef && !attr.array.every(Number.isFinite)) throw Error('Invalid '+name+' for '+card.id);
      row.bytes += attr.array.byteLength;
      if (name === 'hologramJoint') row.jointBytes += attr.array.byteLength;
      if (name === 'uv') continue; // All materials use vertex colours, no textures.
      sha.update(name);
      sha.update(name === 'hologramJoint' ? new Float32Array(attr.array) : attr.array);
    }
    geometry.dispose();
    material.dispose();
  });
  return { ...row, sha256: sha.digest('hex') };
}

const rows = cards.concat(tokens).flatMap(card => [false, true].map(defense => inspect(card, defense)));
const total = field => rows.reduce((sum, row) => sum + row[field], 0);
console.log(JSON.stringify({ bytes: total('bytes'), jointBytes: total('jointBytes'), triangles: total('triangles'), rows }, null, 2));
