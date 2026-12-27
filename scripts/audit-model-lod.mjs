/** Offline check of gallery geometry. Run with Node from the repository root.
 * --sample limits the run to a few mixed materials and one avatar. */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Color, OrthographicCamera, Vector3 } from 'three';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { createNativeCardTemplate } from '../src/core/native/NativeCardCatalogue.js';
import { getCardImageUrl } from '../src/cards.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { DUELIST_AVATARS } from '../src/content/DuelistAvatarCatalog.js';
import { createDuelistAvatarModel } from '../src/ui/DuelistAvatarModels.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { createHologramPoseAnimation } from '../src/ui/HologramPoseAnimation.js';
import { disposeTokenAtlasModel } from '../src/ui/TokenModelAtlasPreview.js';
import { createModelScreenLod } from '../src/ui/ModelScreenLod.js';

const sample = process.argv.includes('--sample');
const local = path => path && existsSync(new URL('../public' + path, import.meta.url));
const { resources } = await loadNativeAuditInputs();
const cards = new Map();
for (const code of resources.cards.keys()) {
  const card = createNativeCardTemplate(resources, code);
  if (!card || card.card_type !== 'monster' || cards.has(card.id)) continue;
  if (sample && ![15025844, 46986414, 88819587].includes(Number(card.id))) continue;
  const path = getCardImageUrl(card.id);
  if (local(path === '/custom-card-back.png' ? bundled[card.id] : path)) cards.set(card.id, card);
}
const tokens = Object.keys(TOKEN_MONSTER_MODEL_PROFILES)
  .filter(id => (!sample || ['11050416', '74440056'].includes(id)) && local(tokenFace(id)?.path))
  .map(id => ({ id, isToken: true, type: 'Token Monster' }));

const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 100);
const center = new Vector3();
function measure(root, totals) {
  const originals = new Map();
  root.traverse(mesh => { if (mesh.isMesh) originals.set(mesh, mesh.geometry); });
  const lod = createModelScreenLod(root, center, 1);
  lod.update(camera, 160);
  let high = 0, low = 0;
  for (const [mesh, source] of originals) {
    const { attributes, index } = mesh.geometry;
    high += source.attributes.position.count / 3;
    low += (index || attributes.position).count / 3;
    if (!index) continue;
    if (mesh.isSkinnedMesh) totals.skinnedBatches++;
    totals.indexBytes += index.array.byteLength;
    assert.ok(index.array.every(i => i < attributes.position.count));
    for (const [key, attr] of Object.entries(source.attributes)) assert.equal(attributes[key], attr);
  }
  totals.high += high;
  totals.low += low;
  if (low < high) totals.reduced++;
  lod.update(camera, 512);
  for (const [mesh, full] of originals) assert.equal(mesh.geometry, full);
  totals.restored++;
  lod.dispose();
}

function checkLight(model, totals, defense) {
  for (const mesh of model.children) {
    const shader = mesh.material.customProgramCacheKey();
    if (!shader.includes('subsurface')) continue;
    assert.ok(mesh.name.endsWith('-body'));
    if (!defense) totals.scattering++;
    const { color, hologramSoft } = mesh.geometry.attributes;
    const { skin } = model.userData.profile;
    if (!skin && !hologramSoft) continue;
    if (!defense) totals.mixed++;
    const swatch = skin && new Color(skin);
    // Match the three-channel test used by the skin shader.
    const soft = hologramSoft ? i => hologramSoft.getX(i) === 1 : i =>
      Math.abs(color.getX(i) - swatch.r) < .0001 && Math.abs(color.getY(i) - swatch.g) < .0001
      && Math.abs(color.getZ(i) - swatch.b) < .0001;
    let included = 0;
    for (let i = 0; i < color.count; i += 3) {
      const first = soft(i);
      assert.equal(first, soft(i + 1), mesh.name);
      assert.equal(first, soft(i + 2), mesh.name);
      if (first) included++;
    }
    assert.ok(included > 0 && included < color.count / 3, mesh.name);
    totals.scatteredFaces += included;
    totals.excludedFaces += color.count / 3 - included;
  }
}

const totals = profiles => ({ profiles, high: 0, low: 0, indexBytes: 0, skinnedBatches: 0, reduced: 0, restored: 0 });
function inspect(profiles) {
  const result = { ...totals(profiles.length), scattering: 0, mixed: 0, scatteredFaces: 0, excludedFaces: 0, poseSamples: 0 };
  for (const card of profiles) for (const defense of [false, true]) {
    const model = createHologramMonsterModel(card, { defense });
    checkLight(model, result, defense);
    measure(model, result);
    const { pose, life } = model.userData.poseRig;
    for (const kind of ['summon', 'casting', 'attack', 'recoil']) {
      const action = createHologramPoseAnimation(model, { kind });
      for (const t of [.2, .5, .75]) {
        assert.ok(action.update(t));
        assert.ok([...pose.value.toArray(), ...life.value.toArray()].every(Number.isFinite));
        result.poseSamples++;
      }
      action.dispose();
    }
    disposeTokenAtlasModel(model);
  }
  return result;
}

const entries = sample ? DUELIST_AVATARS.slice(0, 1) : DUELIST_AVATARS;
assert.ok(cards.size && tokens.length && entries.length);
const avatars = totals(entries.length);
for (const { id } of entries) {
  const avatar = createDuelistAvatarModel(id);
  assert.ok(avatar.playGesture('victory'));
  avatar.update(.3);
  measure(avatar.group, avatars);
  avatar.dispose();
}
console.log(JSON.stringify({ monsters: inspect([...cards.values()]), tokens: inspect(tokens), avatars }, null, 2));
