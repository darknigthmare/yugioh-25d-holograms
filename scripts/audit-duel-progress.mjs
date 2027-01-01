// Offline counters with explicit denominators, all taken from the same checkout.
// No card-name matching, scraped estimates or combined "overall" percentage.
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { OcgScope } from '../src/core/native/vendor/ocgcore/index.js';
import { auditFieldCoexistence } from './audit-field-coexistence.mjs';
import { inspectSupplementaryFields } from './audit-supplementary-fields.mjs';
import { supplementaryFields } from '../src/ui/FieldSpellAtlas.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { tokenAtlasCreators, tokenAtlasGenerators, tokenFrenchName, tokenCreatorEffect, tokenAtlasGameReference } from '../src/ui/TokenModelAtlas.js';
import { cardIdentity, loadJapaneseNames, isFrenchEdition, identityResults } from '../src/ui/CardIdentity.js';
import bundled from '../src/ui/BundledArtwork.json' with { type: 'json' };
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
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
import { tokenFace } from '../src/ui/TokenPortraits.js';
import { activationKinds, activationKind } from '../src/ui/SpellTrapEffects.js';
import { SUMMON_ARPEGGIOS } from '../src/ui/SummonSounds.js';
import { DUELIST_AVATARS } from '../src/content/DuelistAvatarCatalog.js';
import { TOKEN_MONSTER_MODEL_PROFILES } from '../src/ui/TokenMonsterModelProfiles.js';
import { ATTACK_SOUND_IDS } from '../src/ui/AttackSounds.js';
import { resolveCombatVisualProfile, illustratedModel } from '../src/ui/CombatVisualProfiles.js';
import { nativeRidingPrintedCards } from '../src/content/NativeRidingDecks.js';
import { ridingMachines, runnerInventoryExceptions } from '../src/content/StarRidingCatalogue.js';
import { DUEL_SOUND_IDS } from '../src/ui/DuelSoundCues.js';
import { createBoardEffect3D } from '../src/ui/BoardEffect3D.js';
import { DUEL_BOARD_EFFECTS } from '../src/ui/DuelHUD.js';
import { PRODUCTS, SEALED_CARD_IDS, getSealedCard, isSealedPrint, openProduct, productGuide } from '../src/sealed/Products.js';
import { FINISHES } from '../src/sealed/Finishes.js';
import { hasPrintReference, printDescription } from '../src/sealed/PrintReferences.js';

const path = new URL('../src/ui/DuelProgressSnapshot.json', import.meta.url);
const local = asset => asset?.startsWith('/') && existsSync(new URL('../public' + asset, import.meta.url));
assert.ok(await loadJapaneseNames());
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
const procedures = ['special', 'tribute', 'fusion', 'synchro', 'xyz', 'link', 'ritual', 'pendulum', 'revival'];
const tcgMonsters = tcg.filter(c => c.card_type === 'monster' && c.tcgCopyLimit > 0);
const tokens = Object.keys(TOKEN_MONSTER_MODEL_PROFILES).map(id => ({ id, type: 'Token' }));
const attackIds = new Set([...monsters, ...tokens].map(card => resolveCombatVisualProfile({ kind: 'attack', card }).id));
const tokenImages = tokens.filter(({id}) => {
  const face = tokenFace(id);
  if (!face) return false;
  assert.match(face.path, /^\/tokens\/(?:reviewed|reference)\/\d+\.(?:png|jpg)$/);
  assert.ok(local(face.path));
  return true;
});
const tokensWithoutOwnArt=TOKEN_MONSTER_PROFILES.filter(profile=>!tokenFace(profile.code));
const tokenGameReferences=tokensWithoutOwnArt.filter(profile=>{
  const entry=tokenAtlasGameReference(profile.presentationId);
  if(!entry)return false;
  assert.ok(local(entry.assetPath));
  return true;
});
const ridingMonsters=Object.values(nativeRidingPrintedCards).filter(card=>card.card_type==='monster');
const avatars = new Set(DUELIST_AVATARS.map(avatar => avatar.id).filter(Boolean));
const fields = getFieldSpellCoverageSummary();
const vfx = DUEL_BOARD_EFFECTS.filter(kind => {
  const fx = createBoardEffect3D({ kind, anchor: [0, 0, 0],
    source: ['equip', 'cancel-target', 'swap', 'control', 'relocate', 'xyz-transfer'].includes(kind) ? [1, 0, 1] : undefined,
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
const spells = cards.filter(c => c.card_type === 'spell');
const traps = cards.filter(c => c.card_type === 'trap');
const activationCues = new Set([...spells,...traps].map(activationKind));
const sealedCards = new Set(SEALED_CARD_IDS);
const sealedMonsters = monsters.filter(c => sealedCards.has(Number(c.id)));
const sealedProducts = PRODUCTS.filter(p => {
  const batches = openProduct(p, () => .25);
  const pulls = batches.flatMap(b => b.cards);
  return batches.length === p.batches && pulls.length === p.count
    && local('/cards/cropped/' + p.artworkId + '.jpg') && local('/cards/cropped/' + p.classicArtworkId + '.jpg')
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
const tokenCreators = TOKEN_MONSTER_PROFILES.filter(profile => {
  const links = tokenAtlasCreators(profile);
  return links.length && links.every(({code,identity}) => identity?.cid && tokenCreatorEffect(profile,code,{resources,toolkit}));
});
const pairs = TOKEN_MONSTER_PROFILES.flatMap(profile =>
  tokenAtlasCreators(profile).map(({code,identity}) => ({ tokenId:profile.code, code, cid:identity.cid })));
const tcgTokens = TOKEN_MONSTER_PROFILES.filter(p => resources.metadata.get(p.code)?.ot & OcgScope.TCG);
const recoveredLinks = pairs.filter(({tokenId, code, cid}) =>
  tokenAtlasGenerators('CID ' + cid).some(row => row.code === code && row.links.some(l => l.tokenId === tokenId)));
const coexistence = await auditFieldCoexistence(inputs,core);
assert.deepEqual(coexistence.failures, []);
const extra = supplementaryFields(resources,toolkit);
const more = await inspectSupplementaryFields(inputs,core);
assert.ok(more.ok);
const allFields = cards.filter(c => c.isFieldSpell);
assert.equal(fields.total + extra.length, allFields.length);
assert.equal(coexistence.total,allFields.length);
const identities = cards.map(c => ({ id:Number(c.id), ...cardIdentity(c.id) }));
const frenchEditions = identities.filter(c => c.editions.some(isFrenchEdition));
const japaneseLinks = identities.filter(c => c.locale === 'ja');
const oldSets = identities.filter(c => !c.editions.length);
const printed = identities.flatMap(c => c.editions.map(code => [code,c.id]));
const data = {
  format: format.effectiveDate, asOf: format.asOf,
  catalogue: { native: cards.length, tcg: tcg.length, tcgDeckEligible: tcg.filter(c => c.tcgCopyLimit > 0).length },
  soundSignatures: new Set(DUEL_SOUND_IDS).size,
  metrics: [
    ['sealed', 'Produits simulés avec image de carte et tirage complet', sealedProducts.length, PRODUCTS.length],
    ['finishes', 'Finitions proposées par les produits', Object.keys(FINISHES).filter(f => finishes.has(f)).length, Object.keys(FINISHES).length],
    ['prints', 'Cartes des packs avec image locale', cards.filter(c => sealedCards.has(Number(c.id)) && reference(c)).length, sealedCards.size],
    ['verified', 'Cartes avec identité TCG, texte et impression répertoriée', verified.length, sealedCards.size],
    ['associations', 'Paires carte et rareté répertoriées dans les recettes', combinations.filter(([id,key]) => isSealedPrint(id,key)).length, combinations.length],
    ['documented', 'Produits garantissant des raretés répertoriées en mode standard', PRODUCTS.filter(p => p.documented).length, PRODUCTS.length],
    ['samples', 'Raretés avec exemple d’impression répertorié', Object.keys(FINISHES).filter(f => SEALED_CARD_IDS.some(id => hasPrintReference(id,f))).length, Object.keys(FINISHES).length],
    ['productGuide', 'Emplacements avec raretés, probabilités et cartes référencées', referencedSlots.length, PRODUCTS.reduce((n,p) => n + p.count, 0)],
    ['sealedMonsters', 'Monstres de la collection avec carte complète', sealedMonsters.filter(reference).length, sealedMonsters.length],
    ['banlist', 'Limites de copies vérifiées dans la liste embarquée', banlist.length, format.officialTableRows],
    ['fieldCatalogue', 'Fiches consultables dans l’Atlas des Terrains', fields.total + extra.filter(c => c.effectText && c.reference).length, allFields.length],
    ['fieldEffects', 'Terrains avec trois scénarios distincts vérifiés', evidence.triple + Object.values(more.catalogue).filter(n => n >= 3).length, allFields.length],
    ['fieldImages', 'Terrains du catalogue avec image incluse', fields.sourceArt+extra.filter(c=>c.hasSourceArt).length, allFields.length],
    ['fieldDedicatedGeometry', 'Terrains avec géométrie dédiée, fidélité visuelle à valider', fields.dedicatedGeometry+extra.filter(c=>c.hasDedicatedGeometry).length, allFields.length],
    ['fields', 'Cartes et illustrations dans l’Atlas illustré', fields.sourceArt, fields.total],
    ['rules', 'Effet vérifié dans l’Atlas illustré', fields.nativeEffectTested, fields.total],
    ['scenarios', 'Scénarios de Terrain réussis dans le relevé natif', snapshot.summary.passedScenarios, snapshot.summary.scenarios],
    ['fieldBranches', 'Scénarios supplémentaires de Terrain rejoués dans le moteur', evidence.additional, evidence.additional],
    ['fieldMultiple', 'Terrains avec au moins deux scénarios d’effet', evidence.multiple + Object.values(more.catalogue).filter(n => n >= 2).length, allFields.length],
    ['fieldTriple', 'Terrains illustrés avec au moins trois séquences de jeu distinctes', evidence.triple, evidence.total],
    ['fieldCoexistence', 'Terrains testés avec la Zone Terrain adverse occupée', coexistence.passed, coexistence.total],
    ['fieldSet', 'Terrains testés en remplacement face cachée', replacements.passed + more.replacement.passed, replacements.total + more.replacement.total],
    ['summonSounds', 'Procédures avec un arpège d’invocation dédié', procedures.filter(id => SUMMON_ARPEGGIOS.includes(id)).length, procedures.length],
    ['monsterArt', 'Monstres avec image incluse', monsters.filter(hasLocalArt).length, monsters.length],
    ['tcgMonsterArt', 'Monstres autorisés en Deck TCG avec image incluse', tcgMonsters.filter(hasLocalArt).length, tcgMonsters.length],
    ['attackSounds', 'Effets d’attaque avec un son associé', [...attackIds].filter(id => ATTACK_SOUND_IDS.includes(id)).length, attackIds.size],
    ['tokenCreatorsSearch', 'Liens retrouvés depuis la fiche de la génératrice', recoveredLinks.length, pairs.length],
    ['tokenFrench', 'Jetons nommés dans les effets français', TOKEN_MONSTER_PROFILES.filter(tokenFrenchName).length, TOKEN_MONSTER_PROFILES.length],
    ['tokenFrenchTcg', 'Jetons marqués TCG nommés dans les effets français', tcgTokens.filter(tokenFrenchName).length, tcgTokens.length],
    ['tokenCreators', 'Jetons reliés aux fiches de leurs cartes génératrices', tokenCreators.length, TOKEN_MONSTER_PROFILES.length],
    ['tokenArt', 'Jetons avec leur propre illustration fournie', tokenImages.length, tokens.length],
    ['tokenGameReferences', 'Jetons sans illustration propre avec une référence optionnelle de jeu vidéo', tokenGameReferences.length, tokensWithoutOwnArt.length],
    ['ridingModels', 'Monstres du pool Riding avec modèle individuel et illustration', ridingMonsters.filter(card=>illustratedModel(card.id)).length, ridingMonsters.length],
    ['ridingMachines', 'Motos présentes dans le catalogue borné, dimensions souvent estimées', ridingMachines.length, ridingMachines.length+runnerInventoryExceptions.filter(row=>row.source==='https://yugipedia.com/wiki/Ren').length],
    ['avatars', 'Profils de duellistes disponibles à la sélection ou au déblocage', avatars.size, DUELIST_AVATARS.length],
    ['officialLinks', 'Entrées avec fiche Konami identifiée', cards.filter(c => cardIdentity(c.id)?.cid).length, cards.length],
    ['tcgLinks', 'Entrées TCG avec fiche Konami identifiée', tcg.filter(c => cardIdentity(c.id)?.cid).length, tcg.length],
    ['frNames', 'Entrées avec nom français répertorié', cards.filter(c => cardIdentity(c.id)?.fr).length, cards.length],
    ['frSearch', 'Nom français indexé ou alias français Master Duel', cards.filter(c => {
      const row = cardIdentity(c.id);
      return row?.fr || row?.masterDuel;
    }).length, cards.length],
    ['frEditionNames', 'Fiches avec un code -FR et un titre français publié ou annoncé', frenchEditions.filter(c => c.fr || c.announced).length, frenchEditions.length],
    ['frAnnouncedSearch', 'Recherche en français, annonces et alias du jeu vidéo inclus', identities.filter(c => c.fr || c.masterDuel || c.announced).length, identities.length],
    ['jpEditionNames', 'Titres japonais pour les fiches liées à la base japonaise', japaneseLinks.filter(c => c.ja).length, japaneseLinks.length],
    ['jaSearch', 'Titres japonais indexés, alias communautaire inclus', identities.filter(c => c.ja || c.aliasJa).length, identities.length],
    ['printSearch', 'Associations entre carte et code retrouvées par recherche exacte', printed.filter(([code,id]) => identityResults(code).includes(id)).length, printed.length],
    ['historicalSearch', 'Cartes sans code retrouvées par identifiant de produit japonais', oldSets.filter(c => c.unnumbered.some(p => identityResults('PID '+p.pid, cards.length).includes(c.id))).length, oldSets.length],
    ['printCoverage', 'Entrées avec édition codée ou tirage japonais sans numéro', cards.filter(c => {
      const row = cardIdentity(c.id);
      return row?.editions.length || row?.unnumbered.length;
    }).length, cards.length],
    ['printNumbers', 'Numéros documentés, sources communautaires incluses', cards.filter(c => cardIdentity(c.id)?.passcode).length, cards.length],
    ['editionCodes', 'Entrées avec au moins une référence d’édition', cards.filter(c => cardIdentity(c.id)?.editions.length).length, cards.length],
    ['tcgCodes', 'Entrées TCG avec au moins une référence d’édition', tcg.filter(c => cardIdentity(c.id)?.editions.length).length, tcg.length],
    ['art', 'Cartes avec illustration ou face complète incluse', art.length, cards.length],
    ['scans', 'Cartes avec face complète incluse', cards.filter(reference).length, cards.length],
    ['tcgArt', 'Cartes du catalogue TCG avec illustration incluse', tcg.filter(hasLocalArt).length, tcg.length],
    ['spellArt', 'Magies avec image incluse', spells.filter(hasLocalArt).length, spells.length],
    ['trapArt', 'Pièges avec image incluse', traps.filter(hasLocalArt).length, traps.length],
    ['activations', 'Animations sonores et visuelles par type de Magie ou Piège', activationKinds.filter(k => activationCues.has(k)).length, activationKinds.length],
    ['vfx', 'Effets de zone du HUD aussi construits en 3D', vfx.length, DUEL_BOARD_EFFECTS.length]
  ]
};
assert.equal(fields.sourceArt, fields.total);
for (const [, , count, total] of data.metrics) assert.ok(total > 0 && count >= 0 && count <= total);
const serialized = JSON.stringify(data, null, 2) + '\n';
if (process.argv.includes('--write')) await writeFile(path, serialized);
else assert.equal(await readFile(path, 'utf8'), serialized, 'Update with node scripts/audit-duel-progress.mjs --write');
console.log(JSON.stringify(data));
