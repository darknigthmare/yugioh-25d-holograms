// Offline counters with explicit denominators, all taken from the same checkout.
// No card-name matching, scraped estimates or combined "overall" percentage.
import { cardIdentity } from '../src/ui/CardIdentity.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { verifyFieldEvidence } from './field-atlas-evidence.mjs';
import { auditFieldReplacement } from './audit-field-replacement.mjs';
import { createNativeCardTemplate, createNativeTcgCardTemplate, getNativeCardCatalogueCount,
  getNativeTcgCardCatalogueCount } from '../src/core/native/NativeCardCatalogue.js';
import { TCG_ADVANCED_BANLIST_METADATA as format, TCG_ADVANCED_BANLIST_ENTRIES as entries } from '../src/core/tcg/TcgAdvancedBanlistData.js';
import { getTcgAdvancedRestriction } from '../src/core/tcg/TcgAdvancedFormat.js';
import { getFieldSpellCoverageSummary } from '../src/ui/FieldSpellCoverage.js';
import { NATIVE_FIELD_COVERAGE_SNAPSHOT as snapshot } from '../src/ui/NativeFieldCoverageSnapshot.js';
import { getCardImageUrl } from '../src/cards.js';
import { proxyPortrait } from '../src/ui/ProxyPortraits.js';
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { proxySigil } from '../src/ui/ProxySigils.js';
import { activationKinds, activationKind } from '../src/ui/SpellTrapEffects.js';
import sigils from '../src/ui/ProxySigils.json' with { type: 'json' };
import { SUMMON_ARPEGGIOS } from '../src/ui/SummonSounds.js';
import { referenceView } from '../src/ui/MonsterGalleryReferences.js';
import portraits from '../src/ui/ProxyPortraits.json' with { type: 'json' };
import { DUELIST_AVATARS } from '../src/content/DuelistAvatarCatalog.js';
import { createDuelistAvatarModel } from '../src/ui/DuelistAvatarModels.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';
import { ATTACK_SOUND_IDS } from '../src/ui/AttackSounds.js';
import { resolveCombatVisualProfile, resolveHologramMonsterProfile as profile } from '../src/ui/CombatVisualProfiles.js';
import { createHologramMonsterModel } from '../src/ui/HologramMonsterModels.js';
import { DUEL_SOUND_IDS } from '../src/ui/DuelSoundCues.js';
import { createBoardEffect3D } from '../src/ui/BoardEffect3D.js';
import { DUEL_BOARD_EFFECTS } from '../src/ui/DuelHUD.js';
import { PRODUCTS, SEALED_CARD_IDS, getSealedCard, isSealedPrint, openProduct, productGuide } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { hasPrintReference, printDescription } from '../src/sealed/PrintReferences.js';

const path = new URL('../src/ui/DuelProgressSnapshot.json', import.meta.url);
const local = asset => asset?.startsWith('/') && existsSync(new URL('../public' + asset, import.meta.url));
const inputs = await loadNativeAuditInputs();
const { resources } = inputs;
const core = await inputs.coreModule.default({ ...inputs.initializer, sync: true });
const evidence = await verifyFieldEvidence(inputs, core, process.argv.includes('--write'));
const replacements = await auditFieldReplacement(inputs, core);
assert.deepEqual(replacements.failures, []);
const cards = [...new Map([...resources.cards.keys()].map(id => createNativeCardTemplate(resources, id))
  .filter(Boolean).map(c => [c.id, c])).values()];
const tcg = cards.map(card => createNativeTcgCardTemplate(resources, card)).filter(Boolean);
assert.equal(cards.length, getNativeCardCatalogueCount(resources));
assert.equal(tcg.length, getNativeTcgCardCatalogueCount(resources));
const monsters = cards.filter(c => c.card_type === 'monster');
const individual = c => !profile(c).id.startsWith('generic-');
const types = [...new Set(monsters.map(c => c.race))].sort();
const procedures = ['special', 'tribute', 'fusion', 'synchro', 'xyz', 'link', 'ritual', 'pendulum', 'revival'];
const shapes = new Set();
function geometry(card) {
  const mesh = createHologramMonsterModel(card);
  const hash = createHash('sha256');
  try {
    assert.ok(mesh.userData.triangleCount > 0);
    for (const part of mesh.children) {
      const positions = part.geometry.attributes.position.array;
      assert.ok(positions.every(Number.isFinite));
      hash.update(positions);
    }
    return hash.digest('hex');
  } finally {
    mesh.userData.poseRig?.dispose();
    for (const part of mesh.children) { part.geometry.dispose(); part.material.dispose(); }
  }
}
for (const race of types) shapes.add(geometry({ race, type: 'Effect Monster', attribute: 'DARK' }));
const coded = monsters.filter(individual);
const individualShapes = new Set(coded.map(geometry));
assert.equal(individualShapes.size, coded.length, 'Individual meshes must have distinct positions');
const coverage = new Map(types.map(type => [type, {
  count: coded.filter(c => c.race === type).length,
  total: monsters.filter(c => c.race === type).length
}]));
const tcgMonsters = tcg.filter(c => c.card_type === 'monster' && c.tcgCopyLimit > 0);
const tokens = Object.keys(TOKEN_MONSTER_MODEL_PROFILES).map(id => ({ id, type: 'Token' }));
const attackIds = new Set([...monsters, ...tokens].map(card => resolveCombatVisualProfile({ kind: 'attack', card }).id));
const tokenShapes = new Set();
const unillustratedTokens = tokens.filter(c => !local(profile(c).referenceArt));
const tokenRenders = unillustratedTokens.filter(c => {
  const cell = tokenFace(c.id);
  return Number.isInteger(cell?.index) && local(cell.path);
});
const tokenModels = tokens.filter(card => {
  if (profile(card).tokenCode !== card.id) return false;
  tokenShapes.add(geometry(card));
  return true;
});
const avatars = DUELIST_AVATARS.filter(avatar => {
  const model = createDuelistAvatarModel(avatar.id);
  try { return model.avatarId === avatar.id && model.group.userData.triangles > 0; }
  finally { model.dispose(); }
});
const fields = getFieldSpellCoverageSummary();
const vfx = DUEL_BOARD_EFFECTS.filter(kind => {
  const fx = createBoardEffect3D({ kind, anchor: [0, 0, 0],
    source: ['equip', 'cancel-target', 'swap', 'control', 'relocate'].includes(kind) ? [1, 0, 1] : undefined,
    amount: kind.startsWith('counter-') ? 1 : undefined });
  if (!fx) return false;
  try { fx.update(.5); return fx.group.children.length > 0; }
  finally { fx.dispose(); }
});
const banlist = entries.filter(row => row.codes.length && row.codes.every(code =>
  getTcgAdvancedRestriction(code).copyLimit === row.copyLimit));
const reference = card => {
  const url = getCardImageUrl(card.id);
  return url !== '/custom-card-back.png' && local(url);
};
const hasLocalArt = card => reference(card) || local(bundled[card.id]);
const art = cards.filter(hasLocalArt);
assert.equal(art.length, cards.filter(reference).length + Object.keys(bundled).length,
  'Every crop must be readable, unique and distinct from an existing card front');
const missingScan = coded.filter(c => !reference(c));
const withPortrait = missingScan.filter(c => local(proxyPortrait(c.id)?.path));
const spells = cards.filter(c => c.card_type === 'spell');
const traps = cards.filter(c => c.card_type === 'trap');
const emblems = [...spells, ...traps].filter(c => !reference(c));
const illustrated = emblems.filter(c => local(proxySigil(c.id,c.card_type)?.path));
assert.equal(illustrated.length, sigils.sheets.flatMap(sheet => sheet.ids).length,
  'Each spell or trap emblem must match one canonical card without an illustration');
const activationCues = new Set([...spells,...traps].map(activationKind));
const visibleFace = c => reference(c) || local(proxySigil(c.id,c.card_type)?.path);
assert.equal(withPortrait.length, portraits.sheets.flatMap(sheet => sheet.ids).length,
  'Every portrait must map to a distinct native model without a reference image');
const sealedCards = new Set(SEALED_CARD_IDS);
const sealedMonsters = monsters.filter(c => sealedCards.has(Number(c.id)));
const sealedProducts = PRODUCTS.filter(p => {
  const batches = openProduct(p, () => .25);
  const pulls = batches.flatMap(b => b.cards);
  return batches.length === p.batches && pulls.length === p.count
    && local('/sealed/' + p.theme + '.webp')
    && pulls.every(c => sealedCards.has(c.id) && Object.hasOwn(FINISHES,c.rarity));
});
const slotGuides = PRODUCTS.flatMap(p => productGuide(p).flatMap(batch => batch.slots));
const referencedSlots = slotGuides.filter(slot => slot.length && slot.every(f =>
  f.weight > 0 && f.ids.length && f.ids.every(id => hasPrintReference(id, f.rarity)))
  && slot.reduce((n,f) => n + f.weight, 0) === slot[0].total);
const finishes = new Set(PRODUCTS.flatMap(p => p.rarities));
const referenced = id => Object.keys(FINISHES).some(key => hasPrintReference(id,key));
const combinations = SEALED_CARD_IDS.flatMap(id => Object.keys(FINISHES)
  .filter(key => hasPrintReference(id,key)).map(key => [id,key]));
const verified = SEALED_CARD_IDS.filter(id => {
  const card = getSealedCard(id);
  const template = createNativeTcgCardTemplate(resources,id);
  return template && Number(template.id) === id && card.name === template.name
    && printDescription(card) === template.desc && referenced(id);
});
const data = {
  format: format.effectiveDate, asOf: format.asOf,
  catalogue: { native: cards.length, tcg: tcg.length, tcgDeckEligible: tcg.filter(c => c.tcgCopyLimit > 0).length },
  soundSignatures: new Set(DUEL_SOUND_IDS).size,
  metrics: [
    ['sealed', 'Produits avec illustration et tirage complet', sealedProducts.length, PRODUCTS.length],
    ['finishes', 'Finitions proposées par les produits', Object.keys(FINISHES).filter(f => finishes.has(f)).length, Object.keys(FINISHES).length],
    ['prints', 'Cartes des packs avec image locale', cards.filter(c => sealedCards.has(Number(c.id)) && reference(c)).length, sealedCards.size],
    ['verified', 'Cartes avec identité TCG, texte et impression répertoriée', verified.length, sealedCards.size],
    ['associations', 'Paires carte et rareté répertoriées dans les recettes', combinations.filter(([id,key]) => isSealedPrint(id,key)).length, combinations.length],
    ['documented', 'Produits garantissant des raretés répertoriées en mode standard', PRODUCTS.filter(p => p.documented).length, PRODUCTS.length],
    ['samples', 'Raretés avec exemple d’impression répertorié', Object.keys(FINISHES).filter(f => SEALED_CARD_IDS.some(id => hasPrintReference(id,f))).length, Object.keys(FINISHES).length],
    ['productGuide', 'Emplacements avec raretés, probabilités et cartes référencées', referencedSlots.length, PRODUCTS.reduce((n,p) => n + p.count, 0)],
    ['sealed3d', 'Monstres des packs avec modèle individuel', sealedMonsters.filter(individual).length, sealedMonsters.length],
    ['referenceFrames', 'Monstres des packs comparables à leur illustration locale', sealedMonsters.filter(c => reference(c) && individual(c) && referenceView(c.id)).length, sealedMonsters.length],
    ['banlist', 'Limites de copies vérifiées dans la liste embarquée', banlist.length, format.officialTableRows],
    ['fields', 'Terrains avec illustration et géométrie', fields.dedicatedGeometry, fields.total],
    ['rules', 'Terrains avec un effet testé par le moteur', fields.nativeEffectTested, fields.total],
    ['scenarios', 'Scénarios de Terrain réussis dans le relevé natif', snapshot.summary.passedScenarios, snapshot.summary.scenarios],
    ['fieldBranches', 'Scénarios supplémentaires de Terrain rejoués dans le moteur', evidence.additional, evidence.additional],
    ['fieldMultiple', 'Terrains avec au moins deux scénarios d’effet', evidence.multiple, evidence.total],
    ['fieldTriple', 'Terrains avec au moins trois séquences de jeu distinctes', evidence.triple, evidence.total],
    ['fieldSet', 'Terrains testés en remplacement face cachée', replacements.passed, replacements.total],
    ['types', 'Silhouettes génériques distinctes par Type', shapes.size, types.length],
    ['summonSounds', 'Procédures avec un arpège d’invocation dédié', procedures.filter(id => SUMMON_ARPEGGIOS.includes(id)).length, procedures.length],
    ['individual', 'Monstres avec un modèle individuel', coded.length, monsters.length],
    ['tcgIndividual', 'Monstres jouables en TCG avec un modèle individuel', tcgMonsters.filter(individual).length, tcgMonsters.length],
    ['completeTypes', 'Types où chaque monstre possède un modèle individuel', [...coverage.values()].filter(v => v.count === v.total).length, types.length],
    ...[
      ['beast', 'Beast', 'Bêtes'], ['aqua', 'Aqua', 'Aqua'],
      ['thunder', 'Thunder', 'Tonnerres'], ['pyro', 'Pyro', 'Pyros'],
      ['machine', 'Machine', 'Machines'], ['cyberse', 'Cyberse', 'Cyberse'],
      ['rock', 'Rock', 'Rochers'], ['wingedBeast', 'Winged Beast', 'Bêtes Ailées'],
      ['fairy', 'Fairy', 'Elfes'], ['psychic', 'Psychic', 'Psychiques'],
      ['zombie', 'Zombie', 'Zombies'], ['beastWarrior', 'Beast-Warrior', 'Bêtes-Guerriers'],
      ['warrior', 'Warrior', 'Guerriers'], ['fiend', 'Fiend', 'Démons'],
      ['spellcaster', 'Spellcaster', 'Magiciens'], ['dragon', 'Dragon', 'Dragons'],
      ['fish', 'Fish', 'Poissons'], ['dinosaur', 'Dinosaur', 'Dinosaures'],
      ['seaSerpent', 'Sea Serpent', 'Serpents de Mer'], ['wyrm', 'Wyrm', 'Wyrms'],
      ['insect', 'Insect', 'Insectes'], ['plant', 'Plant', 'Plantes'],
      ['reptile', 'Reptile', 'Reptiles'], ['illusion', 'Illusion', 'Illusions'],
      ['divineBeast', 'Divine-Beast', 'Bêtes Divines'], ['creatorGod', 'Creator God', 'Dieux Créateurs']
    ].map(([key, race, label]) => [key, label + ' avec un modèle individuel', coverage.get(race).count, coverage.get(race).total]),
    ['attackSounds', 'Effets d’attaque avec un son associé', [...attackIds].filter(id => ATTACK_SOUND_IDS.includes(id)).length, attackIds.size],
    ['tokens', 'Jetons du catalogue avec une géométrie 3D', tokenModels.length, tokens.length],
    ['tokenShapes', 'Formes 3D distinctes parmi les Jetons', tokenShapes.size, tokens.length],
    ['tokenArt', 'Jetons avec une illustration de référence locale', tokens.filter(c => local(profile(c).referenceArt)).length, tokens.length],
    ['tokenRenders', 'Jetons sans illustration propre avec un portrait 3D', tokenRenders.length, unillustratedTokens.length],
    ['tokenFaces', 'Jetons avec illustration ou portrait 3D', tokens.filter(c => local(tokenFace(c.id)?.path)).length, tokens.length],
    ['avatars', 'Avatars du catalogue avec un modèle 3D', avatars.length, DUELIST_AVATARS.length],
    ['officialLinks', 'Entrées avec fiche Konami identifiée', cards.filter(c => cardIdentity(c.id)?.cid).length, cards.length],
    ['tcgLinks', 'Entrées TCG avec fiche Konami identifiée', tcg.filter(c => cardIdentity(c.id)?.cid).length, tcg.length],
    ['frNames', 'Entrées avec nom français répertorié', cards.filter(c => cardIdentity(c.id)?.fr).length, cards.length],
    ['frSearch', 'Nom français indexé ou alias français Master Duel', cards.filter(c => {
      const row = cardIdentity(c.id);
      return row?.fr || row?.masterDuel;
    }).length, cards.length],
    ['printCoverage', 'Entrées avec édition codée ou tirage japonais sans numéro', cards.filter(c => {
      const row = cardIdentity(c.id);
      return row?.editions.length || row?.unnumbered.length;
    }).length, cards.length],
    ['printNumbers', 'Entrées avec numéro imprimé répertorié', cards.filter(c => cardIdentity(c.id)?.passcode).length, cards.length],
    ['editionCodes', 'Entrées avec au moins une référence d’édition', cards.filter(c => cardIdentity(c.id)?.editions.length).length, cards.length],
    ['tcgCodes', 'Entrées TCG avec au moins une référence d’édition', tcg.filter(c => cardIdentity(c.id)?.editions.length).length, tcg.length],
    ['art', 'Cartes avec illustration ou face complète incluse', art.length, cards.length],
    ['scans', 'Cartes avec face complète incluse', cards.filter(reference).length, cards.length],
    ['tcgArt', 'Cartes du catalogue TCG avec illustration incluse', tcg.filter(hasLocalArt).length, tcg.length],
    ['portraits', 'Monstres sans scan complet avec portrait 3D', withPortrait.length, missingScan.length],
    ['sigils', 'Magies et Pièges sans scan complet avec emblème de proxy', illustrated.length, emblems.length],
    ['spellArt', 'Magies avec illustration ou emblème', spells.filter(visibleFace).length, spells.length],
    ['trapArt', 'Pièges avec illustration ou emblème', traps.filter(visibleFace).length, traps.length],
    ['activations', 'Animations sonores et visuelles par type de Magie ou Piège', activationKinds.filter(k => activationCues.has(k)).length, activationKinds.length],
    ['illustrated', 'Entrées avec image, portrait 3D ou emblème disponible', cards.filter(reference).length + withPortrait.length + illustrated.length, cards.length],
    ['vfx', 'Effets de zone du HUD aussi construits en 3D', vfx.length, DUEL_BOARD_EFFECTS.length]
  ]
};
assert.equal(fields.sourceArt, fields.total);
for (const [, , count, total] of data.metrics) assert.ok(total > 0 && count >= 0 && count <= total);
const serialized = JSON.stringify(data, null, 2) + '\n';
if (process.argv.includes('--write')) await writeFile(path, serialized);
else assert.equal(await readFile(path, 'utf8'), serialized, 'Update with node scripts/audit-duel-progress.mjs --write');
console.log(JSON.stringify(data));
