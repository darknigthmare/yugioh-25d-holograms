/**
 * Public, presentation-only projection of OCG API 11 messages. The native core
 * decides every result; this module never runs a JS card effect or stat bonus.
 * Native queries can contain either player's secrets, so message visibility is
 * checked before querying or looking up any identity.
 */
import { createCostReturnTracker } from './NativeCostReturns.js';
import { MASS_PROFILES, moveProfile, acceptsMoveOrigin } from '../../ui/MassDestructionProfiles.js';
import { tokenDisplayName } from '../../ui/TokenNames.js';
import { nativeCardKind, nativeCardTypeLabel, nativeRaceName, nativeAttributeName } from './NativeCardCharacteristics.js';
import { createNativeBattleLifecycle, observeNativeBattleLifecycle, nativeVictoryPresentation } from './NativeBattleLifecycle.js';

const MESSAGE = Object.freeze({
  WIN: 5, NEW_TURN: 40,
  CONFIRM_DECKTOP: 30, CONFIRM_CARDS: 31, SHUFFLE_DECK: 32, SHUFFLE_HAND: 33,
  SHUFFLE_SET_CARD: 36, DECK_TOP: 38, SHUFFLE_EXTRA: 39, CONFIRM_EXTRATOP: 42,
  MOVE: 50, POS_CHANGE: 53, SET: 54, SWAP: 55, FIELD_DISABLED: 56,
  SUMMONING: 60, SUMMONED: 61, SPSUMMONING: 62, SPSUMMONED: 63,
  FLIPSUMMONING: 64, FLIPSUMMONED: 65, CHAINING: 70, CHAINED: 71,
  CHAIN_SOLVING: 72, CHAIN_SOLVED: 73, CHAIN_END: 74, CHAIN_NEGATED: 75,
  CHAIN_DISABLED: 76, BECOME_TARGET: 83, DRAW: 90, DAMAGE: 91, RECOVER: 92,
  EQUIP: 93, LPUPDATE: 94, CARD_TARGET: 96, CANCEL_TARGET: 97, PAY_LPCOST: 100,
  ADD_COUNTER: 101, REMOVE_COUNTER: 102, ATTACK: 110, BATTLE: 111,
  ATTACK_DISABLED: 112, DAMAGE_STEP_START: 113, DAMAGE_STEP_END: 114,
  TOSS_COIN: 130, TOSS_DICE: 131, HAND_RES: 133, REMOVE_CARDS: 190
});
const LOCATION = Object.freeze({ DECK: 1, HAND: 2, MZONE: 4, SZONE: 8,
  GRAVE: 16, REMOVED: 32, EXTRA: 64, OVERLAY: 128, FZONE: 256, PZONE: 512 });
const FACEUP = 5;
const FACEDOWN = 10;
const DESTROY_REASON = 1;
const BATTLE_REASON = 0x20;
const EFFECT_REASON = 0x40;
const RETURN_REASON = 0x20000;
const SPECIAL_SUMMON_REASON = 0x800;
const DISCARD_REASON = 0x4000;
const REDIRECT_REASON = 0x4000000;
// Public source codes whose simultaneous destruction is shown in a single
// animation. The list selects presentation only, never eligibility or targets.
// Include alternate prints carried by CHAINING with their own physical code.
const MASS_DESTRUCTION_SOURCES = new Set(Object.keys(MASS_PROFILES).map(Number));
const TOKEN_TYPE = 0x4000;
const RELEASE_REASON = 2;
const TEMPORARY_REASON = 4;
const MATERIAL_REASON = 8;
const NORMAL_SUMMON_REASON = 16;
const COST_REASON = 0x80;
const RULE_REASON = 0x400;
const MATERIAL_SUMMON_REASONS = Object.freeze({
  fusion: 0x40000, synchro: 0x80000, ritual: 0x100000, xyz: 0x200000, link: 0x10000000
});
// Only exact MOVE reasons verified on the shipped core. A release to pay a
// cost and a release during a Ritual Summon each produce a single receipt.
const TOKEN_USES = new Map([
  [RELEASE_REASON | MATERIAL_REASON | NORMAL_SUMMON_REASON, 'tribute'],
  [RELEASE_REASON | COST_REASON, 'cost'],
  [RELEASE_REASON | RULE_REASON, 'release'],
  [MATERIAL_REASON | EFFECT_REASON | MATERIAL_SUMMON_REASONS.fusion, 'fusion'],
  [RELEASE_REASON | MATERIAL_REASON | EFFECT_REASON | MATERIAL_SUMMON_REASONS.ritual, 'ritual'],
  [MATERIAL_REASON | MATERIAL_SUMMON_REASONS.link, 'link'],
  [MATERIAL_REASON | MATERIAL_SUMMON_REASONS.synchro, 'synchro']
]);

/** Excludes private target/equip/overlay identities and card prose. */
export const NATIVE_PUBLIC_VISUAL_QUERY_FLAGS = 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128
  | 256 | 512 | 1024 | 2048 | 4096 | 131072 | 1048576 | 8388608 | 16777216;

const isController = value => value === 0 || value === 1;
const faceUp = position => Number.isInteger(position) && Boolean(position & FACEUP)
  && !(position & FACEDOWN);
const pose = position => (position & 12) ? 'defense' : 'attack';
const sideFor = (controller, context) => !isController(controller) ? null
  : controller === (context.playerController ?? 0) ? 'player' : 'opponent';
const locKey = loc => `${loc.controller}:${loc.location}:${loc.sequence}:${loc.overlay_sequence ?? '-'}`;
const fieldZone = ref => ['main', 'extra', 'spell', 'field', 'pendulum'].includes(ref?.zoneType);
const publicLocation = loc => loc && !(loc.position & FACEDOWN) && (loc.location === LOCATION.GRAVE
  || loc.location === LOCATION.OVERLAY || (faceUp(loc.position)
    && [LOCATION.MZONE, LOCATION.SZONE, LOCATION.FZONE, LOCATION.PZONE, LOCATION.REMOVED, LOCATION.EXTRA].includes(loc.location)));

/** Extra Monster Zones use shared board indexes, mirrored for the other team. */
export function nativeLocationToCardRef(loc, playerController = 0) {
  if (!loc || !isController(loc.controller)) return null;
  const owner = loc.controller === playerController ? 'player' : 'opponent';
  // A public move or reveal can name a pile without disclosing where the
  // card was in that pile. Keep wire ordinals exclusively in the core.
  if (loc.location === LOCATION.DECK) return Object.freeze({ owner, zoneType: 'deck' });
  if (loc.location === LOCATION.HAND && owner === 'opponent') return Object.freeze({ owner, zoneType: 'hand' });
  if ([LOCATION.EXTRA, LOCATION.REMOVED].includes(loc.location) && !faceUp(loc.position)) {
    return Object.freeze({ owner, zoneType: loc.location === LOCATION.EXTRA ? 'extra-deck' : 'banished' });
  }
  const sequence = loc.sequence;
  if (!Number.isInteger(sequence) || sequence < 0) return null;
  if (Number.isInteger(loc.overlay_sequence) || (loc.location & LOCATION.OVERLAY)) {
    const hostLocation = loc.location & ~LOCATION.OVERLAY;
    const host = hostLocation ? nativeLocationToCardRef({ controller: loc.controller,
      location: hostLocation, sequence }, playerController) : null;
    return Object.freeze({ owner, zoneType: 'overlay', zoneIndex: host?.zoneIndex ?? sequence,
      ...(host ? { hostZoneType: host.zoneType } : {}),
      ...(Number.isInteger(loc.overlay_sequence) ? { overlayIndex: loc.overlay_sequence } : {}) });
  }
  let zoneType;
  let zoneIndex = sequence;
  if (loc.location === LOCATION.MZONE) {
    if (sequence > 6) return null;
    zoneType = sequence < 5 ? 'main' : 'extra';
    if (sequence >= 5) zoneIndex = owner === 'player' ? sequence - 5 : 6 - sequence;
  } else if (loc.location === LOCATION.SZONE) {
    if (sequence > 7) return null;
    zoneType = sequence === 5 ? 'field' : sequence >= 6 ? 'pendulum' : 'spell';
    if (sequence === 5) zoneIndex = 0;
    if (sequence >= 6) zoneIndex = sequence - 6;
  } else if (loc.location === LOCATION.FZONE) {
    zoneType = 'field'; zoneIndex = 0;
  } else if (loc.location === LOCATION.PZONE) {
    if (sequence > 1) return null;
    zoneType = 'pendulum';
  } else {
    zoneType = { 2: 'hand', 16: 'graveyard', 32: 'banished', 64: 'extra-deck', 128: 'overlay' }[loc.location];
  }
  if (!zoneType) return null;
  return Object.freeze({ owner, zoneType, zoneIndex,
    ...(loc.location === LOCATION.OVERLAY && Number.isInteger(loc.overlay_sequence)
      ? { overlayIndex: loc.overlay_sequence } : {}) });
}

/** Reuse this context for one duel, then discard it when the duel is closed. */
export function createNativeVisualContext(options = {}) {
  return { ...options, playerController: options.playerController ?? 0,
    publicCards: new Map(), publicCodes: new Map(), chains: new Map(), pendingSummons: new Map(),
    pendingSummonOrigins: new Map(),
    battleDestroyed: new Set(), lifePoints: [...(options.lifePoints ?? [8000, 8000])],
    activeAttack: null, battleLifecycle: createNativeBattleLifecycle(), confirmSourceLink: null, materialKinds: new Set(), tributeMaterialCount: 0,
    fusionMaterialCount: 0, ritualMaterialCount: 0,
    publicSummonSequence: 0, publicSetSequence: 0, nativeTurnCount: 0, publicRollSequence: 0 };
}

function ensureContext(context) {
  context.playerController ??= 0;
  context.publicCards ??= new Map();
  context.publicCodes ??= new Map();
  context.chains ??= new Map();
  context.pendingSummons ??= new Map();
  context.pendingSummonOrigins ??= new Map();
  context.battleDestroyed ??= new Set();
  context.lifePoints ??= [8000, 8000];
  context.materialKinds ??= new Set();
  context.ritualMaterialCount ??= 0;
  context.fusionMaterialCount ??= 0;
  context.tributeMaterialCount ??= 0;
  context.publicSummonSequence ??= 0;
  context.publicReturnSequence ??= 0;
  context.observeCostReturn ??= createCostReturnTracker({includeTemporary:true});
  context.publicSetSequence ??= 0;
  context.nativeTurnCount ??= 0;
  context.publicRollSequence ??= 0;
  context.battleLifecycle ??= createNativeBattleLifecycle();
  return context;
}

function queryPublic(loc, context, code) {
  if (typeof context.queryCard !== 'function') return null;
  const result = context.queryCard({ controller: loc.controller,
    location: Number.isInteger(loc.overlay_sequence) ? loc.location | LOCATION.OVERLAY : loc.location,
    sequence: loc.sequence, overlaySequence: loc.overlay_sequence ?? 0,
    flags: NATIVE_PUBLIC_VISUAL_QUERY_FLAGS });
  if (!result || typeof result.then === 'function' || result.isHidden === true) return null;
  // A batch may already have moved a different card into this location.
  if (code && result.code && Number(result.code) !== Number(code)) return null;
  return result;
}

function exactStats(query) {
  if (!query) return null;
  const result = {};
  for (const key of ['attack', 'defense', 'baseAttack', 'baseDefense', 'level', 'rank']) {
    if (Number.isInteger(query[key])) result[key] = query[key];
  }
  if (query.link && Number.isInteger(query.link.rating)) result.linkRating = query.link.rating;
  if (result.linkRating > 0 && Number.isInteger(query.link.marker) && query.link.marker > 0
    && query.link.marker <= 0x1ef && !(query.link.marker & 0x10)) result.linkMarkers = query.link.marker;
  if (query.counters && typeof query.counters === 'object') {
    result.counters = Object.freeze(Object.fromEntries(Object.entries(query.counters)
      .filter(([type, count]) => /^\d+$/.test(type) && Number.isInteger(count) && count >= 0)));
  }
  return Object.freeze(result);
}

function clearMaterialEvidence(context) {
  context.materialKinds.clear();
  context.ritualMaterialCount = 0;
  context.fusionMaterialCount = 0;
  context.tributeMaterialCount = 0;
  context.pendingSummonOrigins.clear();
}

// A return from banishment announced during resolution must be confirmed
// in that group. Other summons can legitimately wait for a negation window.
function dropUnconfirmedReturns(context, link) {
  if (!link) return;
  for (const [key,attempt] of context.pendingSummons) {
    if (attempt.returnLink===link) context.pendingSummons.delete(key);
  }
}

function forgetPublicSlot(loc, context) {
  const key = locKey(loc);
  context.publicCards.delete(key);
  context.publicCodes.delete(key);
  context.pendingSummonOrigins.delete(key);
}

function forgetMovedLocation(loc, context) {
  if ([LOCATION.GRAVE, LOCATION.REMOVED, LOCATION.EXTRA].includes(loc.location)) {
    // Removing/inserting a card renumbers the rest of this public pile. A
    // previously revealed slot is no longer a stable physical identity.
    const prefix = `${loc.controller}:${loc.location}:`;
    for (const map of [context.publicCards, context.publicCodes]) {
      for (const key of map.keys()) if (key.startsWith(prefix)) map.delete(key);
    }
  }
  forgetPublicSlot(loc, context);
}

// A public transfer identifies its two hosts only. Initial Xyz materials
// move to the Extra Deck, while a detached material leaves the overlay.
function publicTransferHost(ref, loc) {
  if (ref?.zoneType !== 'overlay' || loc.location !== LOCATION.MZONE || !faceUp(loc.position)
    || !['main','extra'].includes(ref.hostZoneType) || !Number.isInteger(ref.overlayIndex)
    || ref.overlayIndex < 0 || ref.overlayIndex > 0xffff) return null;
  return Object.freeze({ owner:ref.owner, zoneType:ref.hostZoneType, zoneIndex:ref.zoneIndex });
}

// A host leaving the field breaks the original target relation. Tracking
// public positions avoids matching by name, code, or a later occupant.
const sameHost = (a,b) => a.owner === b.owner && a.zoneType === b.zoneType && a.zoneIndex === b.zoneIndex;
// A successful summon establishes occupancy, even in face-down Defense
// Position. Keep the public position only. Never identify a hidden arrival
// from the source pile, a raw MOVE, or an earlier occupant at this address.
const occupant = position => [1,4].includes(position) ? 'visible' : [2,8].includes(position) ? 'set' : null;
function markTransferOccupant(context, slot, state, changeOnly = false) {
  if (!['main','extra'].includes(slot?.zoneType)) return;
  const matches = lost => lost?.zoneType === slot.zoneType && lost.zoneIndex === slot.zoneIndex
    && (slot.zoneType === 'extra' || lost.owner === slot.owner);
  for (const link of context.chains.values()) {
    if (!link.transferLost || link.negated || link.transferred) continue;
    if (matches(link.transferLost) && (!changeOnly || link.occupant)) link.occupant = state;
    if (matches(link.secondLost) && (!changeOnly || link.secondOccupant)) link.secondOccupant = state;
  }
}

// Only a face-up banishment with explicit REASON_TEMPORARY is evidence.
// Invalidate the link if its pile is renumbered. Detached materials use
// overlay addresses and never remove the host from its pile.
function takeTemporaryHosts(context, loc) {
  if (loc?.location !== LOCATION.REMOVED || loc.overlay_sequence != null) return;
  let hosts;
  for (const link of context.chains.values()) {
    if (!link.temporaryHosts) continue;
    for (const slot of link.temporaryHosts) {
      if (slot.controller !== loc.controller) continue;
      if (slot.sequence === loc.sequence && publicLocation(loc)) (hosts ??= []).push(link);
      if (slot.sequence >= loc.sequence) link.temporaryHosts.delete(slot);
    }
  }
  return hosts;
}

function recordTransferReturn(context, links) {
  const current = context.resolvingLink;
  if (!links || !current || current.negated) return;
  for (const link of links) (link.returnLinks ??= new Set()).add(current.loc.chain_size);
}

function trackTransferHost(context, from, to, swap = null, move = null) {
  const localSwap = swap && from?.zoneType === 'main' && to?.zoneType === 'main'
    && from.owner === to.owner && !sameHost(from,to);
  // A swap moves both existing monsters atomically. Read only their old
  // public positions, and do not assume that either occupant was summoned.
  markTransferOccupant(context, from, localSwap ? occupant(swap.card2.position) : null);
  if (swap) markTransferOccupant(context, to, localSwap ? occupant(swap.card1.position) : null);
  if (!['main','extra'].includes(from?.zoneType)) return;
  for (const link of context.chains.values()) {
    const destination = ['main','extra'].includes(to?.zoneType);
    // The activation belongs to the original player. Its animation follows
    // the actual monster across successive swaps and control changes. Once
    // it leaves the field, never highlight a new occupant of its old slot.
    if (link.anchor) {
      if (sameHost(link.anchor,from)) link.anchor = destination ? to : null;
      else if (swap && destination && sameHost(link.anchor,to)) link.anchor = from;
    }
    if (!link.transferHosts || link.negated || link.transferred) continue;
    link.transferHosts = link.transferHosts.map(host => {
      if (!host) return null;
      const swapped = swap && destination && sameHost(host,to);
      if (!swapped && !sameHost(host,from)) return host;
      if (destination) {
        const next = swapped ? from : to;
        // A single control exchange can be encoded as two MOVEs or a SWAP.
        // Count only the public resolving links, once per link, in order.
        const current = context.resolvingLink;
        if (current && !current.negated && current !== link) {
          if (next.owner !== host.owner) (link.transferControls ??= new Set()).add(current.loc.chain_size);
          if (localSwap) (link.transferExchanges ??= new Set()).add(current.loc.chain_size);
        }
        return next;
      }
      const current = context.resolvingLink;
      if (current && !current.negated && current !== link && to?.zoneType === 'banished'
        && move?.reason === (TEMPORARY_REASON | EFFECT_REASON) && publicLocation(move.from) && publicLocation(move.to)) {
        (link.temporaryLinks ??= new Set()).add(current.loc.chain_size);
        (link.temporaryHosts ??= new Set()).add({controller:move.to.controller,sequence:move.to.sequence});
      }
      // An evacuation can return a public target to its owner's hidden
      // Extra Deck. Keep the resolving link only, never the pile index.
      if (current && !current.negated && current !== link && to?.zoneType === 'extra-deck'
        && move?.to?.location === LOCATION.EXTRA && move.to.overlay_sequence == null && publicLocation(move.from)) {
        (link.extraDeckLinks ??= new Set()).add(current.loc.chain_size);
      }
      if (!link.transferLost) link.transferLost = host;
      else link.secondLost = host;
      // This zone may be reused, even by a copy of the same card.
      return null;
    });
  }
}

function transferControlHistory(link) {
  return {
    ...(link.temporaryLinks?.size ? {temporaryLinks:Object.freeze([...link.temporaryLinks])} : {}),
    ...(link.extraDeckLinks?.size ? {extraDeckLinks:Object.freeze([...link.extraDeckLinks])} : {}),
    ...(link.returnLinks?.size ? {returnLinks:Object.freeze([...link.returnLinks])} : {}),
    ...(link.transferControls?.size >= (link.transferExchanges?.size || link.temporaryLinks?.size || link.extraDeckLinks?.size ? 1 : 2) ? { controlLinks:Object.freeze([...link.transferControls]) } : {}),
    ...(link.transferExchanges?.size ? { exchangeLinks:Object.freeze([...link.transferExchanges]) } : {})
  };
}

function recordMaterialEvidence(query, context) {
  const reason = query?.reason;
  if (!Number.isInteger(reason) || !(reason & MATERIAL_REASON)) return;
  for (const [kind, flag] of Object.entries(MATERIAL_SUMMON_REASONS)) {
    if (reason & flag) context.materialKinds.add(kind);
  }
  if (reason & MATERIAL_SUMMON_REASONS.ritual) context.ritualMaterialCount += 1;
  if (reason & MATERIAL_SUMMON_REASONS.fusion) context.fusionMaterialCount += 1;
  if (reason & NORMAL_SUMMON_REASON) context.tributeMaterialCount += 1;
}

function specialSummonType(summon, context, completion) {
  // The ABI exposes material REASON_* flags, but not the monster's summon_type.
  // Printed Fusion/Link type alone cannot distinguish a proper Summon from a
  // revival. Require recent native material evidence as well as a matching card.
  if (!summon.card || summon.revivalFrom || summon.banishedOwner) return 'special';
  const procedure = context.getPublicSummonType?.(summon.loc, completion);
  if (procedure === 'pendulum') return 'pendulum';
  if (summon.card?.isToken || context.materialKinds.size !== 1) return 'special';
  const kind = [...context.materialKinds][0];
  return new RegExp(`\\b${kind}\\b`, 'i').test(`${summon.card?.extra_type ?? ''} ${summon.card?.type ?? ''}`)
    ? kind : 'special';
}

/** Call only for a location already made public by the message stream. */
export function readNativePublicCardStats(loc, context) {
  const known = context.publicCards?.get(locKey(loc));
  if (!publicLocation(loc) && !known) return null;
  return exactStats(queryPublic(loc, context, context.publicCodes?.get(locKey(loc))));
}

function publicCard(code, loc, context, { reveal = false, query = true } = {}) {
  if (!reveal && !publicLocation(loc)) return null;
  const validCode = Number.isInteger(Number(code)) && Number(code) > 0;
  if (!validCode) return context.publicCards.get(locKey(loc)) ?? null;
  const metadata = context.getCardMetadata?.(Number(code)) ?? {};
  const card = { id: String(metadata.id ?? code).slice(0, 12), isSetFaceDown: false,
    position: pose(loc.position), controllerId: sideFor(loc.controller, context) };
  for (const key of ['name', 'name_en', 'race', 'attribute', 'type', 'card_type', 'extra_type']) {
    if (typeof metadata[key] === 'string') card[key] = metadata[key].slice(0, 120);
  }
  const info = query ? queryPublic(loc, context, code) : null;
  // QUERY_CODE keeps the physical source; QUERY_ALIAS carries a changed name.
  // Only a safe public query can supply this second metadata lookup.
  const nameCode = Number(info?.alias || code);
  if (Number.isInteger(nameCode) && nameCode > 0 && nameCode !== Number(code)) {
    const currentName = context.getCardMetadata?.(nameCode);
    card.printedName = card.name;
    card.printedName_en = card.name_en;
    for (const key of ['name', 'name_en']) {
      if (typeof currentName?.[key] === 'string') card[key] = currentName[key].slice(0, 120);
    }
    card.currentNameCode = nameCode;
  }
  if (Number.isInteger(info?.type) && nativeCardKind(info.type)) {
    card.type = nativeCardTypeLabel(info.type);
    card.card_type = nativeCardKind(info.type);
    if (card.card_type === 'monster') {
      if (info.race != null) card.race = nativeRaceName(info.race);
      if (info.attribute != null) card.attribute = nativeAttributeName(info.attribute);
    }
  }
  const stats = exactStats(info);
  if (stats) {
    card.nativeStats = stats;
    if ('attack' in stats) card.atk = card.currentAtk = stats.attack;
    if ('defense' in stats) card.def = card.currentDef = stats.defense;
    for (const key of ['level', 'rank', 'linkRating', 'counters']) {
      if (key in stats) card[key] = stats[key];
    }
  }
  if (metadata.isToken === true || (Number(info?.type ?? metadata.nativeType ?? 0) & TOKEN_TYPE)) {
    card.isToken = true;
    if (!card.type) card.type = 'Token';
  }
  return Object.freeze(card);
}

function remember(loc, card, context, code) {
  if (card && publicLocation(loc)) {
    context.publicCards.set(locKey(loc), card);
    if (Number.isInteger(Number(code)) && Number(code) > 0) context.publicCodes.set(locKey(loc), Number(code));
  }
}

function existingPublicCard(loc, context) {
  if (!publicLocation(loc)) return null;
  const cached = context.publicCards.get(locKey(loc));
  if (cached) {
    const code = context.publicCodes.get(locKey(loc));
    return code ? publicCard(code, loc, context) : cached;
  }
  // An initial public field projection is useful for replay/load or tests.
  const card = context.getCardAt?.(loc);
  if (!card || card.isSetFaceDown === true || card.hidden === true) return null;
  return publicCard(card.id, loc, { ...context, getCardMetadata: () => card });
}

const refFields = ref => ref ? { target: ref.owner, zoneType: ref.zoneType,
  ...(Number.isInteger(ref.zoneIndex) ? { zoneIndex: ref.zoneIndex } : {}) } : {};
const safeName = card => {
  const name = tokenDisplayName(card);
  return name ? ` **${name.replace(/[<>\r\n]/g, '')}**` : '';
};

// ATTACK is only a declaration. A Chain, an optional replay or a change of
// target can still intervene. BATTLE is the actual contact, even when no LP
// are lost. API 11 encodes direct contact with an all-zero target location.
function confirmedAttackImpact(message, context, ref) {
  const attack = context.activeAttack;
  if (!attack || attack.nativeAttackId !== context.battleLifecycle.activeAttackId) return null;
  const source = ref(message.card);
  if (!source || !publicLocation(message.card) || source.owner !== attack.attackerSide
    || source.zoneType !== attack.atkZoneType || source.zoneIndex !== attack.atkZoneIndex) return null;
  const target = message.target;
  const direct = target === null || (target?.location === 0 && target.controller === 0
    && target.sequence === 0 && target.position === 0 && target.overlay_sequence == null);
  const destination = direct ? null : ref(target);
  if (!direct && (!['main', 'extra'].includes(destination?.zoneType) || destination.owner === source.owner)) return null;
  // Do not copy targetCard/targetFaceDown from the old declaration or query
  // the new defender. Only the final public coordinates are needed.
  return { type: 'attack-impact', nativeBattleConfirmed: true, nativeAttackId: attack.nativeAttackId,
    replayCount: attack.replayCount, card: attack.card, attackerSide: source.owner,
    atkZoneType: source.zoneType, atkZoneIndex: source.zoneIndex, direct,
    target: destination?.owner ?? (source.owner === 'player' ? 'opponent' : 'player'),
    ...(destination ? { defZoneType: destination.zoneType, defZoneIndex: destination.zoneIndex } : {}) };
}

function resolvedFieldEvent({ source, loc, card }, negated, context) {
  // The pointer distinguishes the original card from a replacement, even
  // another copy in the same zone. A batch can also have moved on already.
  const present = Boolean(card) && context.publicCards.get(locKey(loc)) === card;
  const active = present && !negated && context.isActiveField?.(loc) !== false;
  // Refresh a changed public name (e.g. Pseudo Space), never the physical ID.
  const current = active ? publicCard(context.publicCodes.get(locKey(loc)), loc, context) : null;
  return { type: 'field-source-change', ...refFields(source), card: current ?? card,
    resolved: true, negated, active };
}

// These single-target effects are illustrated only when the selected public
// slot actually changes during that link. Never retain the target's identity.
function observeSpellResult(link, ref, code) {
  const target = link?.spellTarget;
  if (!target || link.negated || link.loc.code !== code || link.source.zoneType !== 'spell'
    || target.owner !== ref.owner || target.zoneType !== ref.zoneType || target.zoneIndex !== ref.zoneIndex) return;
  link.appliedSpellTarget = target;
}

function observeMassDestruction(link, from, reason) {
  // A rule cleanup (such as a lost Equip target), payment, replacement or
  // battle does not belong to the visual. A redirected destruction still does.
  if (!link?.card || link.negated || link.source.zoneType !== 'spell'
    || !MASS_DESTRUCTION_SOURCES.has(link.loc.code)
    || (reason !== (DESTROY_REASON | EFFECT_REASON)
      && reason !== (DESTROY_REASON | EFFECT_REASON | REDIRECT_REASON))) return false;
  rememberSlot(link.destroyedSlots ??= new Map(),from);
  return true;
}

function observeMassMove(link, from, to, msg) {
  const pile = from?.zoneType === 'graveyard' || from?.zoneType === 'banished';
  if (!link?.card || link.negated || link.source.zoneType !== 'spell'
    || !(pile ? publicLocation(msg.from) : fieldZone(from)) || !acceptsMoveOrigin(link.loc.code,from.zoneType)
    || !moveProfile(link.loc.code,to?.zoneType)) return false;
  if (from.zoneType === 'banished') {
    // All supported returns go to the original owner's pile. A cost or
    // redirection does not confirm a recovery, even during the same link.
    const grave = to.zoneType === 'graveyard';
    if (from.owner !== to.owner || (grave && !publicLocation(msg.to))
      || msg.reason !== (grave ? EFFECT_REASON | RETURN_REASON : EFFECT_REASON)) return false;
  } else if (msg.reason !== EFFECT_REASON) return false;
  // A Set card can disappear from a public slot without exposing its identity.
  // Do not infer the destination from the effect text or reveal a private index.
  if (to.zoneType === 'banished' && !publicLocation(msg.to)) return false;
  if (to.zoneType === 'extra-deck' && ![1,8].includes(msg.to.position)) return false;
  const groups = link.movedSlots ??= new Map();
  if (!groups.has(to.zoneType)) groups.set(to.zoneType,new Map());
  const slots = groups.get(to.zoneType);
  if (pile) {
    // Only the number of departures and the public pile survive resolution.
    const key = from.owner + ':' + from.zoneType;
    const count = (slots.get(key)?.count ?? 0) + 1;
    slots.set(key,Object.freeze({ owner:from.owner, zoneType:from.zoneType, count }));
  } else rememberSlot(slots,from);
  return true;
}

function rememberSlot(slots,from) {
  const slot = from.zoneType === 'pendulum' ? Object.freeze({ owner: from.owner, zoneType: 'spell',
    zoneIndex: from.zoneIndex === 0 ? 0 : 4 }) : from;
  // Only public coordinates survive. Even a Set card can leave a visible
  // empty slot, without carrying its identity into the resolved animation.
  const key = [slot.zoneType === 'extra' ? 'shared' : slot.owner, slot.zoneType, slot.zoneIndex].join(':');
  slots.set(key,slot);
}

const HAND_NAMES = [null, 'Ciseaux', 'Pierre', 'Feuille'];
// A toss is a report, never a request. Use only the decoded primitive array,
// even when another message in this batch immediately asks for a replacement.
// The core caps coins at five and emits dice counts per player as u8.
function publicRoll(msg, context) {
  const target = sideFor(msg.player, context);
  if (!target || !isController(context.playerController)) return null;
  const coin = msg.type === MESSAGE.TOSS_COIN;
  const results = msg.results;
  if (!Array.isArray(results) || !results.length || results.length > (coin ? 5 : 255)) return null;
  const values = [];
  for (let i = 0; i < results.length; i++) {
    const value = Object.getOwnPropertyDescriptor(results, i)?.value;
    if (coin ? typeof value !== 'boolean' : !Number.isInteger(value) || value < 1 || value > 6) return null;
    values.push(value);
  }
  return { type: coin ? 'coin-toss' : 'dice-roll', target, results: Object.freeze(values),
    nativeRollConfirmed: true, nativeRollId: ++context.publicRollSequence };
}

const validLP = value => Number.isInteger(value) && value >= 0 && value <= 0x7fffffff;
function publicLifeChange(msg, context) {
  const target = sideFor(msg.player, context);
  if (!target || !isController(context.playerController)) return null;
  const previousLP = context.lifePoints[msg.player];
  if (!validLP(previousLP)) return null;
  const update = msg.type === MESSAGE.LPUPDATE;
  const cost = msg.type === MESSAGE.PAY_LPCOST;
  const gain = msg.type === MESSAGE.RECOVER;
  const amount = update ? 0 : msg.amount;
  if (!validLP(amount) || (cost && amount > previousLP)) return null;
  const lp = update ? msg.lp : gain ? previousLP + amount : Math.max(0, previousLP - amount);
  if (!validLP(lp)) return null;
  context.lifePoints[msg.player] = lp;
  return { type: gain ? 'lp-gain' : update ? 'lp-update' : 'lp-loss',
    reason: gain ? 'recover' : update ? 'update' : cost ? 'cost' : 'damage',
    target, previousLP, lp, delta: lp - previousLP, amount, cost,
    damage: Math.max(0, previousLP - lp), nativeLPConfirmed: true };
}

/**
 * @param {import('./vendor/ocgcore/index.js').OcgMessage} message Decoded API 11 message.
 * @param {object} context Metadata/native readers and per-duel public state.
 * @returns {{events: object[], logs: {message: string, type: string}[]}}
 */
export function translateNativeVisualEvents(message, context = {}) {
  ensureContext(context);
  const returned=context.observeCostReturn(message ?? {},MESSAGE);
  const events = [];
  const logs = [];
  const add = event => events.push(Object.freeze(event));
  // One signal per public origin pile, regardless of how many monsters
  // arrive at once. The payload never contains a card or a pile ordinal.
  const announceReturn = (sourceSide, slots, summoned, sourceZone = 'banished', graveyardCount = 0) => {
    const side=sourceSide==='player'?context.playerController:1-context.playerController;
    const costLinks=returned?.bySide?.[side];
    const linked=costLinks?.length && (sourceZone==='banished' || graveyardCount)
      && !context.resolvingLink?.negated && returned.link===context.resolvingLink?.loc.chain_size;
    add({ type:'native-field-return', resolved:true, sourceSide, sourceZone, summoned,
      ...(linked ? {linkNumber:returned.link,costLinks} : {}),
      ...(graveyardCount ? { graveyardCount } : {}),
      group:++context.publicReturnSequence, slots:Object.freeze(slots), hidden:false, faceDown:false });
    if (linked) log('Retour du bannissement au Maillon '+returned.link+' après paiement '+
      (costLinks.length===1?'au Maillon ':'aux Maillons ')+costLinks.join(' et ')+'.',sourceSide);
  };
  const log = (text, type = 'system') => logs.push(Object.freeze({ message: text, type }));
  const ref = loc => nativeLocationToCardRef(loc, context.playerController);
  const msg = message ?? {};
  const battle = observeNativeBattleLifecycle(context.battleLifecycle, msg);
  if (battle.replayOffered && msg.type === 13) add({ type: 'attack-replay', stage: 'offered',
    nativeAttackId: battle.attackId, nativeReplayConfirmed: true });
  if (battle.battleStep) add({ type: 'native-battle-step', battleStep: battle.battleStep,
    nativeEvidence: battle.evidence, nativeBattleStepConfirmed: true });
  if (battle.attackStopped) {
    add({ type: 'attack-stopped', nativeAttackId: battle.attackId,
      nativeReplayOffered: battle.replayOffered, reason: 'native-control-returned' });
    log(battle.replayOffered ? 'Replay refusé. Le combat s’arrête.' : 'Attaque interrompue avant le calcul des dommages.');
    context.activeAttack = null;
  }
  switch (msg.type) {
    case MESSAGE.NEW_TURN: // Public campaign turn boundary.
      context.nativeTurnCount += 1;
      context.battleDestroyed.clear();
      context.pendingSummons.clear();
      clearMaterialEvidence(context);
      context.activeAttack = null;
      break;
    case 41: // Native public phase, including Battle Phase boundaries.
      if (battle.phase) add({ type: 'native-phase', ...battle.phase, nativePhaseConfirmed: true });
      if (battle.phase?.phase !== 'battle') context.activeAttack = null;
      break;
    case MESSAGE.WIN: { // Never derive a winner from a visual LP total or card name.
      context.pendingSummons.clear();
      clearMaterialEvidence(context);
      const victory = nativeVictoryPresentation(msg, context.playerController);
      if (victory && battle.victoryConfirmed) add({ type: 'native-victory', ...victory });
      context.activeAttack = null;
      break;
    }
    case 10: // SELECT_BATTLECMD and SELECT_IDLECMD begin new public actions.
    case 11:
      context.battleDestroyed.clear();
      context.activeAttack = null;
      context.pendingSummons.clear();
      clearMaterialEvidence(context);
      break;
    case MESSAGE.DRAW: {
      const side = sideFor(msg.player, context);
      if (!side) break;
      // DRAW contains the raw passcodes of both hands, even for normal draws.
      for (const ignored of msg.drawn ?? []) add({ type: 'draw', target: side, card: null, hidden: true });
      log(`${side === 'player' ? 'Vous piochez' : "L’adversaire pioche"} ${(msg.drawn ?? []).length} carte(s).`, side);
      break;
    }
    case MESSAGE.SET: {
      const destination = ref(msg);
      if (!destination || !fieldZone(destination)) break;
      forgetPublicSlot(msg, context);
      add({ type: ['main', 'extra'].includes(destination.zoneType) ? 'set-monster' : 'activate',
        ...refFields(destination), card: null, faceDown: true, hidden: true, position: pose(msg.position),
        nativeAction: 'set', publicEventId: `native-public-set-${++context.publicSetSequence}` });
      clearMaterialEvidence(context);
      log(`${destination.owner === 'player' ? 'Vous posez' : "L’adversaire pose"} une carte face cachée.`, destination.owner);
      break;
    }
    case MESSAGE.SUMMONING:
    case MESSAGE.SPSUMMONING:
    case MESSAGE.FLIPSUMMONING: {
      const destination = ref(msg);
      if (!destination || !['main', 'extra'].includes(destination.zoneType)) break;
      const card = publicLocation(msg) ? publicCard(msg.code, msg, context) : null;
      if (card) remember(msg, card, context, msg.code);
      const summonType = msg.type === MESSAGE.SPSUMMONING ? 'special' : msg.type === MESSAGE.FLIPSUMMONING ? 'flip' : 'normal';
      const origin = context.pendingSummonOrigins.get(locKey(msg));
      context.pendingSummonOrigins.delete(locKey(msg));
      const nativeRevival = msg.type === MESSAGE.SPSUMMONING && Boolean(card)
        && origin?.code === Number(msg.code) && origin.from?.zoneType === 'graveyard';
      // Retain a location, never the raw packet. A Set summon can carry an
      // inaccessible passcode even though it has a public destination.
      const loc = { controller: msg.controller, location: msg.location, sequence: msg.sequence, position: msg.position };
      context.pendingSummons.set(locKey(msg), { loc, destination, card, summonType,
        ...(nativeRevival ? { revivalFrom: origin.from } : {}),
        ...(msg.type === MESSAGE.SPSUMMONING && card && origin?.banishedOwner && origin.code === Number(msg.code)
          ? { banishedOwner:origin.banishedOwner, temporaryHosts:origin.temporaryHosts,
            returnLink:context.resolvingLink } : {}) });
      break;
    }
    case MESSAGE.SUMMONED:
    case MESSAGE.SPSUMMONED:
    case MESSAGE.FLIPSUMMONED: {
      const kind = msg.type === MESSAGE.SPSUMMONED ? 'special' : msg.type === MESSAGE.FLIPSUMMONED ? 'flip' : 'normal';
      const pendulumGroups = new Map();
      const arrivals = new Map();
      // A single success can mix two public piles, and also the hand.
      // Include only proven origins, and never merge different confirmations.
      const revivals = new Map();
      if (kind === 'special' && !context.resolvingLink?.negated) {
        for (const summon of context.pendingSummons.values()) {
          if (summon.summonType !== kind || !summon.card) continue;
          const side = summon.revivalFrom?.owner || summon.banishedOwner;
          if (!side) continue;
          const pile = summon.revivalFrom ? revivals : arrivals;
          if (!pile.has(side)) pile.set(side, []);
          pile.get(side).push(summon.destination);
        }
      }
      const singleSummon = context.pendingSummons.size === 1;
      for (const [key, summon] of context.pendingSummons) {
        if (summon.summonType !== kind) continue;
        const tributeCount = kind === 'normal' ? context.tributeMaterialCount : 0;
        const summonType = kind === 'special' ? specialSummonType(summon, context, msg)
          : kind === 'normal' && tributeCount > 0 ? 'tribute' : kind;
        const card = summon.card ? Object.freeze({ ...summon.card,
          // This identifier numbers successful public declarations. It is not
          // the native card pointer, hidden instance state or deck identity.
          runtimeInstanceId: `native-public-summon-${++context.publicSummonSequence}`,
          turnSummoned: context.nativeTurnCount, summonType }) : null;
        if (!context.resolvingLink?.negated) {
          recordTransferReturn(context,summon.temporaryHosts);
          markTransferOccupant(context, summon.destination, occupant(summon.loc.position), kind === 'flip');
        }
        // One SPSUMMONED can finish several Pendulum Summons simultaneously.
        // Group by visible successes only. No material or hand identities.
        if (summonType === 'pendulum' && !pendulumGroups.has(summon.destination.owner)) {
          pendulumGroups.set(summon.destination.owner, context.publicSummonSequence);
        }
        // A MOVE and SPSUMMONING are only attempts. Include the slot once the
        // engine confirms the summon and only if it has not since been vacated.
        const originSide = summon.revivalFrom?.owner || summon.banishedOwner;
        const grouped = kind === 'special' && (arrivals.has(originSide) || revivals.get(originSide)?.length > 1);
        add({ type: kind === 'flip' ? 'flip-summon' : 'summon', ...refFields(summon.destination),
          card, faceDown: !card, hidden: !card,
          position: pose(summon.loc.position), summonType, tributeCount,
          nativeSummonConfirmed: true,
          ...(grouped ? { nativeReturnGrouped:true } : {}),
          ...(summonType === 'ritual' && singleSummon && context.ritualMaterialCount
            ? { ritualMaterialCount: context.ritualMaterialCount } : {}),
          ...(summonType === 'fusion' && singleSummon && context.fusionMaterialCount
            ? { fusionMaterialCount: context.fusionMaterialCount } : {}),
          ...(summonType === 'pendulum' ? { pendulumGroup: pendulumGroups.get(summon.destination.owner) } : {}),
          ...(kind === 'special' && summon.revivalFrom && card
            ? { nativeRevivalConfirmed: true, revivalFrom: summon.revivalFrom } : {}) });
        log(`${summon.destination.owner === 'player' ? 'Vous invoquez' : "L’adversaire invoque"}${safeName(summon.card)}.`, summon.destination.owner);
        context.pendingSummons.delete(key);
      }
      for (const [side, slots] of arrivals) {
        const grave = revivals.get(side);
        if (!grave) announceReturn(side,slots,true);
        else {
          // A single split index describes every trajectory without card data.
          announceReturn(side,[...grave,...slots],true,'graveyard',grave.length);
          revivals.delete(side);
        }
      }
      for (const [side, slots] of revivals) {
        if (slots.length > 1) announceReturn(side,slots,true,'graveyard');
      }
      clearMaterialEvidence(context);
      break;
    }
    case MESSAGE.MOVE: {
      const from = ref(msg.from);
      const to = ref(msg.to);
      if (!from && !to) break;
      const temporaryHosts = takeTemporaryHosts(context,msg.from);
      takeTemporaryHosts(context,msg.to);
      trackTransferHost(context, from, to, null, msg);
      const previous = context.publicCards.get(locKey(msg.from));
      const card = to && publicLocation(msg.to) ? publicCard(msg.card, msg.to, context) : null;
      // Overlay destinations have position=0 and therefore carry no new
      // revealed identity. A face-up public monster becoming a material is
      // nevertheless an announced move: query its exact native material
      // reason without publishing the query or identifying hidden materials.
      const publicOverlayMaterial = to?.zoneType === 'overlay'
        && ['main', 'extra'].includes(from?.zoneType)
        && faceUp(msg.from?.position);
      // A Token ceases to exist instead of entering a destination zone. Its
      // already public face-up identity and native MOVE reason still prove
      // destruction or material use; never query location 0 or reveal a raw
      // passcode to reconstruct that former identity.
      const publicTokenRemoval = !to && msg.to?.location === 0
        && ['main', 'extra'].includes(from?.zoneType)
        && faceUp(msg.from?.position) && previous?.isToken === true;
      const info = card || publicOverlayMaterial ? queryPublic(msg.to, context, msg.card) : null;
      const publicReason = card || publicOverlayMaterial || publicTokenRemoval
        ? Number.isInteger(msg.reason) ? msg.reason : info?.reason : null;
      const tokenDeparture = publicTokenRemoval && !context.pendingSummons.has(locKey(msg.from))
        && msg.to.position === 0 && msg.to.sequence === 0 && msg.to.overlay_sequence == null
        && isController(msg.to.controller);
      recordMaterialEvidence({ reason: publicReason }, context);
      forgetMovedLocation(msg.from, context);
      forgetMovedLocation(msg.to, context);
      context.pendingSummons.delete(locKey(msg.from));
      if (to && ['main','extra'].includes(to.zoneType)) context.pendingSummons.delete(locKey(msg.to));
      if (card) remember(msg.to, card, context, msg.card);
      if (card && from?.zoneType === 'graveyard' && publicLocation(msg.from)
        && ['main', 'extra'].includes(to?.zoneType) && !context.resolvingLink?.negated
        && (msg.reason == null || msg.reason === SPECIAL_SUMMON_REASON)) {
        context.pendingSummonOrigins.set(locKey(msg.to), { code: Number(msg.card), from });
      }
      const fieldReturn = card && from?.zoneType === 'banished' && publicLocation(msg.from)
        && ['main','extra'].includes(to?.zoneType) && !context.resolvingLink?.negated;
      if (fieldReturn && msg.reason === SPECIAL_SUMMON_REASON) {
        context.pendingSummonOrigins.set(locKey(msg.to), { code:Number(msg.card), banishedOwner:from.owner, temporaryHosts });
      } else if (fieldReturn && (msg.reason === EFFECT_REASON || returned?.temporary)) {
        // Returning after a temporary banishment does not start a summon.
        markTransferOccupant(context,to,occupant(msg.to.position));
        recordTransferReturn(context,temporaryHosts);
        announceReturn(from.owner,[to],false);
        log('Retour du bannissement en Zone Monstre ' + (to.zoneIndex+1) + '.',to.owner);
      }
      const markedForBattle = context.battleDestroyed.delete(locKey(msg.from));
      // Replacement effects can send a marked monster elsewhere without
      // destroying it. An explicit native MOVE reason takes precedence.
      const destroyed = publicReason ? Boolean(publicReason & DESTROY_REASON) : markedForBattle;
      const nativeDestroyed = destroyed && from && fieldZone(from) && (!to || !fieldZone(to));
      // A hand card sent as material or by a cost is not necessarily discarded.
      const nativeDiscard = card && from?.zoneType === 'hand' && to?.zoneType === 'graveyard'
        && Number.isInteger(publicReason) && (publicReason & DISCARD_REASON);
      // Only signal a material entering or leaving an on-field host. During
      // an Xyz Summon, the initial attachments reference the Extra Deck.
      // On host destruction the remaining materials leave a pile instead.
      const host = to?.zoneType === 'overlay' ? to : from?.zoneType === 'overlay' ? from : null;
      const material = card && host && ['main', 'extra'].includes(host.hostZoneType)
        && Number.isInteger(host.overlayIndex) && host.overlayIndex >= 0 && host.overlayIndex <= 0xffff
        && Number.isInteger(host.zoneIndex) && host.zoneIndex >= 0 && host.zoneIndex < (host.hostZoneType === 'main' ? 5 : 2)
        && (host === to ? from && from.zoneType !== 'overlay' : to?.zoneType === 'graveyard');
      const groupedMove = observeMassMove(context.resolvingLink,from,to,msg);
      add({ type: 'move', ...(groupedMove ? {nativeMassMove:true} : {}), ...(to ? refFields(to) : refFields(from)), from, to,
        card, hidden: !card, faceDown: Boolean(msg.to?.position & FACEDOWN),
        ...(material ? { nativeMaterial: Object.freeze({ change:host === to ? 'attach' : 'detach',
          owner:host.owner, zoneType:host.hostZoneType, zoneIndex:host.zoneIndex }) } : {}),
        ...(nativeDiscard ? { nativeDiscard: true } : {}),
        ...(nativeDestroyed ? { nativeDestroyed: true } : {}) });
      const link = context.resolvingLink;
      if (link?.card && !link.negated && msg.reason === (MATERIAL_REASON | MATERIAL_SUMMON_REASONS.xyz)) {
        const source = publicTransferHost(from, msg.from);
        const destination = publicTransferHost(to, msg.to);
        if (source && destination && (source.zoneType !== destination.zoneType
          || source.zoneIndex !== destination.zoneIndex || (source.zoneType === 'main' && source.owner !== destination.owner))) {
          link.transferred = true;
          add({ type:'xyz-transfer', nativeTransfer:true, from:source, to:destination, hidden:false, faceDown:false,
            ...transferControlHistory(link) });
        }
      }
      // The MOVE itself stays opaque. This receipt identifies only the
      // formerly public Token and its use, not the result of a later Summon.
      if (tokenDeparture && !nativeDestroyed) {
        const tokenUse = TOKEN_USES.get(publicReason);
        if (tokenUse) {
          add({ type: 'token-use', ...refFields(from), nativeTokenUse: tokenUse,
            card: previous, hidden: false, faceDown: false });
        } else if (publicReason === EFFECT_REASON || publicReason === (EFFECT_REASON | TEMPORARY_REASON)) {
          // Both a return to the hand and a banish produce the same empty
          // destination and reason. A Token never arrives at either pile.
          add({ type: 'token-departure', ...refFields(from), nativeTokenEffect: true,
            card: previous, hidden: false, faceDown: false });
        }
      }
      if (nativeDestroyed) {
        if (['spell', 'field'].includes(from.zoneType)) observeSpellResult(context.resolvingLink, from, 5318639);
        const grouped = publicReason && observeMassDestruction(context.resolvingLink, from, msg.reason);
        // A hidden monster's destruction identifies only its former public zone.
        const oldCard = faceUp(msg.from?.position) ? previous ?? card : null;
        // BATTLE alone marks a potential destruction. A replacement may
        // still save the monster. Only a public MOVE with both reason flags
        // confirms that the marked participant was destroyed by this battle.
        const battleDestruction = oldCard && markedForBattle && context.battleLifecycle.damageStepActive
          && Number.isInteger(msg.reason) && (msg.reason & BATTLE_REASON) && (msg.reason & DESTROY_REASON);
        add({ type: 'destroy', ...refFields(from), card: oldCard, hidden: !oldCard,
          ...(battleDestruction ? { nativeBattleDestruction:true, nativeAttackId:context.battleLifecycle.activeAttackId } : {}),
          faceDown: !oldCard, ...(grouped ? { nativeMassDestruction: true } : {}) });
      }
      if (from && ['spell', 'field', 'pendulum'].includes(from.zoneType)
        && (!to || to.owner !== from.owner || to.zoneType !== from.zoneType || to.zoneIndex !== from.zoneIndex)) {
        add({ type: 'clear-spell', ...refFields(from) });
      }
      if (from?.zoneType === 'field' || to?.zoneType === 'field') {
        add({ type: 'field-source-change', ...(to?.zoneType === 'field' ? refFields(to) : refFields(from)),
          card: to?.zoneType === 'field' ? card : null, from, to, hidden: !card });
        // Metaverse and similar effects place public Fields as part of an
        // existing link. They have no separate Field CHAINING message.
        if (to?.zoneType === 'field' && card && context.resolvingLink) {
          (context.resolvingLink.placedFields ??= []).push({
            source: to, loc: { ...msg.to, code: msg.card }, card
          });
        }
      }
      break;
    }
    case MESSAGE.POS_CHANGE: {
      const destination = ref(msg);
      if (!destination) break;
      const card = publicLocation(msg) ? publicCard(msg.code, msg, context) : null;
      forgetPublicSlot(msg, context);
      if (card) remember(msg, card, context, msg.code);
      const becameVisible = !faceUp(msg.prev_position) && faceUp(msg.position);
      const becameHidden = !faceUp(msg.position);
      markTransferOccupant(context, destination, occupant(msg.position), true);
      const changedStance = [1,4].includes(msg.prev_position) && [1,4].includes(msg.position)
        && msg.prev_position !== msg.position && ['main','extra'].includes(destination.zoneType) && card;
      if (faceUp(msg.prev_position) && msg.position === 8 && ['main', 'extra'].includes(destination.zoneType)) {
        observeSpellResult(context.resolvingLink, destination, 14087893);
      }
      add({ type: becameHidden && ['main', 'extra'].includes(destination.zoneType) ? 'set-monster'
        : 'toggle-position',
        ...refFields(destination), card, position: pose(msg.position), faceDown: becameHidden,
        hidden: !card, publicReveal: becameVisible, nativePositionChange: true,
        ...(changedStance ? { nativeStanceChange:true } : {}) });
      break;
    }
    case MESSAGE.CONFIRM_CARDS: {
      // CONFIRM_CARDS names the recipient, not a public audience. In particular,
      // a private look at either Deck must not read metadata for another viewer.
      // A caller may separately prove that a confirmation is public; otherwise
      // only the addressed viewer receives a private inspection descriptor.
      let inspectionGroupId = null;
      let publicConfirmationGroupId = null;
      for (const loc of msg.cards ?? []) {
        const explicitlyPublic = context.isPublicReveal?.(msg, loc, context) === true;
        if (!explicitlyPublic && (!isController(msg.player)
          || msg.player !== context.playerController)) continue;
        const destination = ref(loc);
        if (!destination) continue;
        const card = publicCard(loc.code, loc, context, { reveal: true, query: false });
        if (!card) continue;
        if (explicitlyPublic) {
          publicConfirmationGroupId ??= `native-public-confirmation-${context.publicConfirmationSequence
            = (context.publicConfirmationSequence ?? 0) + 1}`;
          add({ type: 'reveal', ...refFields(destination), card, publicReveal: true,
            nativeConfirmationConfirmed: true, confirmationGroupId: publicConfirmationGroupId });
          log(`Carte révélée :${safeName(card)}.`, destination.owner);
        } else {
          inspectionGroupId ??= `native-private-inspection-${context.privateInspectionSequence
            = (context.privateInspectionSequence ?? 0) + 1}`;
          add({ type: 'inspect', ...refFields(destination), card, private: true,
            audienceController: msg.player, nativeAudienceConfirmed: true, publicReveal: false,
            inspectionGroupId });
        }
        // Inspection supplies no public field identity or native stat query.
      }
      break;
    }
    case MESSAGE.CONFIRM_DECKTOP:
    case MESSAGE.CONFIRM_EXTRATOP: {
      for (const loc of msg.cards ?? []) {
        if (context.isPublicReveal && context.isPublicReveal(msg, loc, context) !== true) continue;
        const destination = ref(loc);
        if (!destination) continue;
        const card = publicCard(loc.code, loc, context, { reveal: true, query: false });
        if (!card) continue;
        add({ type: 'reveal', ...refFields(destination), card, publicReveal: true });
        log(`Carte révélée :${safeName(card)}.`, destination.owner);
        // Confirmation reveals an identity, not a new face-up field position.
      }
      break;
    }
    case MESSAGE.DECK_TOP: {
      if (!faceUp(msg.position)) break;
      const loc = { controller: msg.player, location: LOCATION.DECK, sequence: msg.count, position: msg.position };
      const destination = ref(loc);
      const card = publicCard(msg.code, loc, context, { reveal: true, query: false });
      if (destination && card) add({ type: 'reveal', ...refFields(destination), card, publicReveal: true });
      break;
    }
    case MESSAGE.CHAINING: {
      const source = ref(msg);
      if (!source) break;
      // Declaring this link publicly reveals this source, including hand effects.
      const card = publicCard(msg.code, msg, context, { reveal: true });
      remember(msg, card, context, msg.code);
      const link = { source, card, loc: { ...msg }, negated: false };
      if (['main','extra'].includes(source.zoneType)) link.anchor = source;
      context.chains.set(msg.chain_size, link);
      // Costs can reveal a card after CHAINING and before CHAINED. Resolving
      // links are tracked separately from every other member of this Chain.
      context.confirmSourceLink = msg.chain_size;
      add({ type: source.zoneType === 'main' || source.zoneType === 'extra' ? 'activate-monster-effect' : 'activate',
        ...refFields(source), card, linkNumber: msg.chain_size, faceDown: false, nativeChain: true });
      add({ type: 'chain-pop', ...refFields(source), card, linkNumber: msg.chain_size });
      log(`Chaîne ${msg.chain_size} : activation${safeName(card)}.`, source.owner);
      break;
    }
    case MESSAGE.CHAINED:
      if (context.confirmSourceLink === msg.chain_size) context.confirmSourceLink = null;
      break;
    case MESSAGE.CHAIN_SOLVING:
    case MESSAGE.CHAIN_SOLVED:
    case MESSAGE.CHAIN_NEGATED:
    case MESSAGE.CHAIN_DISABLED: {
      const link = context.chains.get(msg.chain_size);
      if (msg.type === MESSAGE.CHAIN_SOLVING) {
        dropUnconfirmedReturns(context,context.resolvingLink);
        clearMaterialEvidence(context);
        context.resolvingLink = link;
        context.confirmSourceLink = link && !link.negated ? msg.chain_size : null;
      }
      const negated = msg.type === MESSAGE.CHAIN_NEGATED || msg.type === MESSAGE.CHAIN_DISABLED;
      if (link && negated) link.negated = true;
      if (negated || msg.type === MESSAGE.CHAIN_SOLVED) dropUnconfirmedReturns(context,link);
      if ((negated || msg.type === MESSAGE.CHAIN_SOLVED)
        && context.confirmSourceLink === msg.chain_size) context.confirmSourceLink = null;
      add({ type: negated ? 'chain-negated' : 'chain-resolve', ...(link ? refFields(link.anchor === undefined ? link.source : link.anchor) : {}),
        ...(link?.card ? { card: link.card } : {}), linkNumber: msg.chain_size,
        stage: msg.type === MESSAGE.CHAIN_SOLVING ? 'solving' : msg.type === MESSAGE.CHAIN_SOLVED ? 'resolved' : 'negated',
        ...(negated ? { negation: msg.type === MESSAGE.CHAIN_NEGATED ? 'activation' : 'effect' } : {}),
        negated: negated || link?.negated === true });
      if (msg.type === MESSAGE.CHAIN_SOLVED) {
        if (link?.transferLost && link === context.resolvingLink && !link.negated && !link.transferred) {
          add({ type:'xyz-transfer-interrupted', nativeTransfer:true, resolved:true, linkNumber:msg.chain_size,
            from:link.transferLost, hidden:false, faceDown:false, ...transferControlHistory(link),
            ...(link.secondLost ? {secondFrom:link.secondLost} : {}),
            ...(link.occupant === 'visible' ? {reoccupied:true} : {}),
            ...(link.occupant === 'set' ? {faceDownOccupant:true} : {}),
            ...(link.secondOccupant === 'visible' ? {secondReoccupied:true} : {}),
            ...(link.secondOccupant === 'set' ? {secondFaceDownOccupant:true} : {}) });
          const reason = link.secondLost ? 'Les deux cibles ont quitté leur Zone Monstre.' : 'Une cible a quitté sa Zone Monstre.';
          const occupied = [link.occupant,link.secondOccupant].filter(Boolean);
          const reuse = !occupied.length ? '' : occupied.includes('set')
            ? occupied.length === 1 ? ' Une zone est réoccupée face cachée.'
              : occupied.every(x => x === 'set') ? ' Les deux zones sont réoccupées face cachée.'
                : ' Les deux zones sont réoccupées, dont une face cachée.'
            : occupied.length === 2 ? ' Les deux zones sont réoccupées.'
              : ' Une zone est réoccupée.';
          const extra = link.extraDeckLinks?.size ? ' Retour à l’Extra Deck ' +
            (link.extraDeckLinks.size===1 ? 'au Maillon ' : 'aux Maillons ') + [...link.extraDeckLinks].join(' et ') + '.' : '';
          const returned = link.returnLinks?.size ? ' Le retour du bannissement ne rétablit pas la cible.' : '';
          log('Transfert Xyz sans effet au Maillon ' + msg.chain_size + '. ' + reason + extra + reuse + returned,link.source.owner);
        }
        if (link?.destroyedSlots?.size && link === context.resolvingLink && !link.negated) {
          const slots = Object.freeze([...link.destroyedSlots.values()]);
          add({ type: 'native-mass-destruction', resolved: true, card: link.card, linkNumber: msg.chain_size,
            sourceSide: link.source.owner, sourceZoneIndex: link.source.zoneIndex, slots });
          log(`${safeName(link.card).trim() || 'Effet'} détruit ${slots.length} carte${slots.length > 1 ? 's' : ''}.`, link.source.owner);
          link.destroyedSlots.clear();
        }
        if (link?.movedSlots?.size && link === context.resolvingLink && !link.negated) {
          for (const [destination, group] of link.movedSlots) {
            const slots = Object.freeze([...group.values()]);
            add({ type:'native-mass-move', resolved:true, card:link.card, linkNumber:msg.chain_size,
              sourceSide:link.source.owner, sourceZoneIndex:link.source.zoneIndex, destination, slots });
            const action = destination === 'hand' ? 'renvoie en main' : destination === 'deck' ? 'renvoie au Deck'
              : destination === 'extra-deck' ? 'renvoie à l’Extra Deck'
              : destination === 'graveyard' ? 'renvoie au Cimetière' : 'bannit';
            const graves = slots.filter(slot => slot.zoneType === 'graveyard');
            const origin = slots[0].zoneType === 'banished' ? 'parmi les cartes bannies'
              : [slots.length > graves.length && 'du Terrain',
              graves.length && (graves.length > 1 ? 'des Cimetières' : 'du Cimetière')].filter(Boolean).join(' et ');
            const count = slots.reduce((n,slot) => n + (slot.count ?? 1),0);
            log(`${safeName(link.card).trim() || 'Effet'} ${action} ${count} carte${count>1?'s':''} ${origin}.`,link.source.owner);
          }
          link.movedSlots.clear();
        }
        if (link?.appliedSpellTarget && link === context.resolvingLink && !link.negated && link.card) {
          add({ type: 'native-spell-result', resolved: true, card: link.card, linkNumber: msg.chain_size,
            sourceSide: link.source.owner, sourceZoneIndex: link.source.zoneIndex, ...refFields(link.appliedSpellTarget) });
        }
        if (link?.source.zoneType === 'field') add(resolvedFieldEvent(link, link.negated, context));
        for (const placement of link?.placedFields ?? []) {
          add(resolvedFieldEvent(placement, link.negated, context));
        }
        context.resolvingLink = null;
        clearMaterialEvidence(context);
      }
      break;
    }
    case MESSAGE.CHAIN_END:
      dropUnconfirmedReturns(context,context.resolvingLink);
      add({ type: 'chain-end' }); context.chains.clear(); context.confirmSourceLink = null;
      context.resolvingLink = null;
      clearMaterialEvidence(context); break;
    case MESSAGE.ATTACK: {
      context.activeAttack = null;
      context.battleDestroyed.clear();
      const source = ref(msg.card);
      const destination = msg.target ? ref(msg.target) : null;
      if (!battle.attackId || !['main', 'extra'].includes(source?.zoneType)
        || (msg.target && (!['main', 'extra'].includes(destination?.zoneType) || source.owner === destination.owner))) break;
      const card = existingPublicCard(msg.card, context);
      if (!card) break;
      const targetCard = msg.target ? existingPublicCard(msg.target, context) : null;
      const event = { type: destination ? 'attack-monster' : 'attack-direct', card,
        nativeAttackId: battle.attackId, nativeReplayConfirmed: battle.replayed === true,
        replayCount: battle.replayCount ?? 0,
        attackerSide: source.owner, target: destination?.owner ?? (source.owner === 'player' ? 'opponent' : 'player'),
        atkZoneType: source.zoneType, atkZoneIndex: source.zoneIndex,
        ...(destination ? { defZoneType: destination.zoneType, defZoneIndex: destination.zoneIndex,
          targetCard, targetFaceDown: !targetCard } : {}) };
      context.activeAttack = event;
      add(event);
      const objective = destination
        ? `la zone Monstre${destination.zoneType === 'extra' ? ' Extra' : ''} ${destination.zoneIndex + 1}`
        : 'directement';
      log(`${battle.replayed ? 'Replay. ' : ''}${safeName(card).trim() || 'Le monstre'} attaque ${objective}.`, source.owner);
      break;
    }
    case MESSAGE.BATTLE: {
      if (battle.evidence === 'BATTLE') {
        const impact = confirmedAttackImpact(msg, context, ref);
        context.activeAttack = null;
        if (impact) add(impact);
      }
      // Damage Step stats are authoritative calculation-local values, not boosts
      // inferred from a visible Field Spell or the difference between two stats.
      for (const [participant, loc] of [['attacker', msg.card], ['defender', msg.target]]) {
        const destination = ref(loc);
        if (!destination) continue;
        if (loc.destroyed) context.battleDestroyed.add(locKey(loc));
        if (!publicLocation(loc)) continue;
        const card = existingPublicCard(loc, context);
        const stats = exactStats(loc);
        add({ type: 'battle-stats', ...refFields(destination), participant,
          ...(loc.position === 1 || loc.position === 4 ? { position:pose(loc.position) } : {}),
          ...(card ? { card } : {}), nativeStats: stats, destroyed: loc.destroyed === true });
      }
      break;
    }
    case MESSAGE.ATTACK_DISABLED:
      add({ ...(context.activeAttack ?? {}), type: 'attack-negated', nativeAttackNegated: true });
      if (context.activeAttack) log('Attaque annulée.');
      context.activeAttack = null; break;
    case MESSAGE.DAMAGE_STEP_START:
    case MESSAGE.DAMAGE_STEP_END:
      add({ type: 'damage-step', stage: msg.type === MESSAGE.DAMAGE_STEP_START ? 'start' : 'end' });
      if (msg.type === MESSAGE.DAMAGE_STEP_END) {
        context.activeAttack = null;
        context.battleDestroyed.clear();
      }
      break;
    case MESSAGE.DAMAGE:
    case MESSAGE.RECOVER:
    case MESSAGE.PAY_LPCOST:
    case MESSAGE.LPUPDATE: {
      const change = publicLifeChange(msg, context);
      if (!change) break;
      add(change);
      const { target: side, amount, delta, lp } = change;
      const who = side === 'player' ? 'Le joueur' : 'L’adversaire';
      // Damage can exceed the LP the player had left. The log reports the
      // full native damage and the HUD shows the effective change down to 0.
      if (change.reason === 'damage' && amount) log(`${who} subit **${amount}** points de dégâts.`, 'danger');
      if (change.cost && amount) log(`${who} paie **${amount}** LP.`, side);
      if (change.reason === 'recover' && amount) log(`${who} récupère **${amount}** LP.`, side);
      if (change.reason === 'update' && delta) log(`${who} passe à **${lp}** LP.`, side);
      break;
    }
    case MESSAGE.ADD_COUNTER:
    case MESSAGE.REMOVE_COUNTER: {
      const destination = ref(msg);
      if (!destination) break;
      const card = context.publicCards.get(locKey(msg));
      // The count and location are public; hidden identity remains untouched.
      add({ type: 'counter-change', ...refFields(destination), counterType: msg.counter_type,
        count: msg.count, delta: msg.type === MESSAGE.ADD_COUNTER ? msg.count : -msg.count,
        ...(card ? { card, nativeStats: readNativePublicCardStats(msg, context) } : {}) });
      break;
    }
    case MESSAGE.BECOME_TARGET: {
      const current = context.chains.get(context.confirmSourceLink);
      if (!context.resolvingLink && current?.card && [33113958,6812770].includes(current.loc.code)
        && msg.cards?.length === 2 && msg.cards.every(loc => publicLocation(loc) && loc.location === LOCATION.MZONE)) {
        const hosts = msg.cards.map(ref);
        if (hosts.every(host => ['main','extra'].includes(host?.zoneType))) current.transferHosts = hosts;
      }
      for (const loc of msg.cards ?? []) {
        const destination = ref(loc);
        const link = context.chains.get(context.confirmSourceLink);
        if (!context.resolvingLink && msg.cards.length === 1 && [5318639, 14087893].includes(link?.loc.code)
          && fieldZone(destination)) link.spellTarget = destination;
        if (destination) add({ type: 'target', ...refFields(destination),
          ...(link && !context.resolvingLink ? { linkNumber: context.confirmSourceLink } : {}) });
      }
      break;
    }
    case MESSAGE.EQUIP:
    case MESSAGE.CARD_TARGET:
    case MESSAGE.CANCEL_TARGET: {
      const source = ref(msg.card); const destination = ref(msg.target);
      if (source && destination) add({ type: msg.type === MESSAGE.EQUIP ? 'equip'
        : msg.type === MESSAGE.CANCEL_TARGET ? 'cancel-target' : 'target', source, to: destination });
      break;
    }
    case MESSAGE.FIELD_DISABLED:
      add({ type: 'field-disabled', fieldMask: msg.field_mask }); break;
    case MESSAGE.SHUFFLE_DECK:
    case MESSAGE.SHUFFLE_HAND:
    case MESSAGE.SHUFFLE_EXTRA: {
      const side = sideFor(msg.player, context);
      if (side) add({ type: 'shuffle', target: side, zoneType: msg.type === MESSAGE.SHUFFLE_DECK
        ? 'deck' : msg.type === MESSAGE.SHUFFLE_HAND ? 'hand' : 'extra-deck' });
      break;
    }
    case MESSAGE.SHUFFLE_SET_CARD:
      for (const { from, to } of msg.cards ?? []) {
        markTransferOccupant(context, ref(from), null);
        markTransferOccupant(context, ref(to), null);
        forgetPublicSlot(from, context);
        forgetPublicSlot(to, context);
        add({ type: 'move', from: ref(from), to: ref(to), card: null, hidden: true, faceDown: true });
      }
      break;
    case MESSAGE.SWAP: {
      const first = ref(msg.card1); const second = ref(msg.card2);
      trackTransferHost(context, first, second, msg);
      const firstCard = publicLocation(msg.card1) ? publicCard(msg.card1.code, msg.card1, context, { query: false }) : null;
      const secondCard = publicLocation(msg.card2) ? publicCard(msg.card2.code, msg.card2, context, { query: false }) : null;
      if (first && second) add({ type: 'swap', from: first, to: second,
        card: firstCard, targetCard: secondCard, hidden: !firstCard || !secondCard });
      forgetPublicSlot(msg.card1, context); forgetPublicSlot(msg.card2, context);
      // SWAP reports pre-swap locations. Keep a revealed physical identity only
      // at its announced destination; a face-down participant stays anonymous.
      const rememberSwap = (source, {controller,location,sequence}) => {
        // Spreading the raw destination would read the other card's code.
        const loc = {controller,location,sequence,position:source.position};
        remember(loc, publicCard(source.code, loc, context), context, source.code);
      };
      if (firstCard) rememberSwap(msg.card1, msg.card2);
      if (secondCard) rememberSwap(msg.card2, msg.card1);
      break;
    }
    case MESSAGE.REMOVE_CARDS:
      for (const loc of msg.cards ?? []) {
        const destination = ref(loc);
        takeTemporaryHosts(context,loc);
        trackTransferHost(context, destination, null);
        forgetMovedLocation(loc, context); context.pendingSummons.delete(locKey(loc));
        if (destination) add({ type: 'move', from: destination, to: null, card: null, hidden: true });
      }
      break;
    case MESSAGE.TOSS_COIN:
    case MESSAGE.TOSS_DICE: {
      const event = publicRoll(msg, context);
      if (!event) break;
      add(event);
      const coin = msg.type === MESSAGE.TOSS_COIN;
      const who = event.target === 'player' ? 'Vous obtenez' : 'L’adversaire obtient';
      const faces = event.results.map(value => coin ? (value ? 'Face' : 'Pile') : String(value));
      log(`${who} **${faces.join(' · ')}** ${coin ? 'à pile ou face' : faces.length === 1 ? 'au dé' : 'aux dés'}.`, event.target);
      break;
    }
    case MESSAGE.HAND_RES: {
      // MSG_ROCK_PAPER_SCISSORS asks each player privately. Only MSG_HAND_RES
      // discloses both choices, including every tie before a replay.
      const controller = context.playerController;
      if (!isController(controller) || !Array.isArray(msg.results) || msg.results.length !== 2) break;
      const player = Object.getOwnPropertyDescriptor(msg.results, controller)?.value;
      const opponent = Object.getOwnPropertyDescriptor(msg.results, 1 - controller)?.value;
      if (![1, 2, 3].includes(player) || ![1, 2, 3].includes(opponent)) break;
      add({ type: 'hand-result', player, opponent, nativeHandConfirmed: true });
      log(`Vous jouez **${HAND_NAMES[player]}**, l’adversaire joue **${HAND_NAMES[opponent]}**.`);
      break;
    }
    default: break;
  }
  return { events, logs };
}
