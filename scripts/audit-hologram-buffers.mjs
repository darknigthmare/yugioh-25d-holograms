/** Compare the same existing models in two builds, independently of storage type. */
import { createHash } from 'node:crypto';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';

const cards = [
  '89631139','74677422','46986414','91152256','70781052','40640057','71625222','63977008',
  '10000000','10000010','10000020','70095154','89943723','97165977','14558127','23995346'
].map(id => ({ id }));
const tokens = Object.keys(TOKEN_MONSTER_MODEL_PROFILES)
  .filter((_, index) => index % 30 === 0)
  .map(id => ({ id, type: 'Token Monster', isToken: true }));

function inspect(card, defense) {
  const model = createHologramMonsterModel(card, { defense });
  const sha = createHash('sha256');
  const row = { id: card.id, token: !!card.isToken, defense, bytes: 0, jointBytes: 0, triangles: 0 };
  sha.update(JSON.stringify([model.userData.profile.id, model.userData.partNames, model.matrix.elements]));
  model.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { geometry, material } = mesh;
    row.triangles += (geometry.index || geometry.attributes.position).count / 3;
    sha.update(JSON.stringify([mesh.name, material.color?.getHex(), material.emissive?.getHex(), material.opacity]));
    for (const [name, attr] of Object.entries({ ...geometry.attributes, index: geometry.index })) {
      if (!attr) continue;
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
