const SIDES = ['player', 'opponent'];
import { MASS_PROFILES, MOVE_PROFILES, moveProfile, acceptsMoveOrigin } from './MassDestructionProfiles.js';
const BOARD_SLOT_COUNTS = Object.freeze({ main: 5, spell: 5, extra: 2, field: 1 });
const SUMMON_VISUAL_PROFILES = Object.freeze({
  fusion: 'fusion-summon', synchro: 'synchro-summon', xyz: 'xyz-summon',
  link: 'link-summon', ritual: 'ritual-summon', pendulum: 'pendulum-summon',
  flip: 'flip-summon', special: 'special-summon', normal: 'summon', tribute: 'summon'
});
const FIELD_RULE_VISUALS = Object.freeze({
  'sanctuary-protection-cinematic': Object.freeze({ profile: 'sanctuary-protection', kind: 'shield', poseKind: 'casting' }),
  'skyscraper-boost-cinematic': Object.freeze({ profile: 'skyscraper-boost', kind: 'activate', poseKind: 'attack' }),
  'ancient-forest-destruction-cinematic': Object.freeze({ profile: 'ancient-forest-destruction', kind: 'destroy', poseKind: 'recoil' }),
  'dark-city-boost-cinematic': Object.freeze({ profile: 'dark-city-boost', kind: 'activate', poseKind: 'attack', changeKind: 'atk-increase' }),
  'shien-mist-reduction-cinematic': Object.freeze({ profile: 'shien-mist-reduction', kind: 'activate', poseKind: 'recoil', changeKind: 'atk-decrease' }),
  'canyon-damage-cinematic': Object.freeze({ profile: 'canyon-damage', kind: 'activate', poseKind: 'recoil', changeKind: 'damage-double' }),
  'temple-minds-eye-cinematic': Object.freeze({ profile: 'temple-minds-eye', kind: 'activate', poseKind: 'casting', changeKind: 'damage-fixed' })
});

/** Only the applied public result crosses this boundary; no live stats do. */
function publicFieldRuleChange(event, kind) {
  if (!kind) return null;
  const boundedNumber = value => Number.isInteger(value) && value >= 0 && value <= 1000000;
  const value = kind === 'atk-increase' ? event.bonus : kind === 'atk-decrease' ? event.reduction
    : kind === 'damage-double' ? 2 : 1000;
  if (!boundedNumber(value) || value === 0) return null;
  const result = { kind, value, sourceCount: Number.isInteger(event.sourceCount)
    && event.sourceCount >= 1 && event.sourceCount <= 2 ? event.sourceCount : 1 };
  if (kind.startsWith('atk-')) {
    if (boundedNumber(event.calculatedAtk)) result.calculatedAtk = event.calculatedAtk;
  } else {
    if (boundedNumber(event.originalDamage)) result.originalDamage = event.originalDamage;
    if (boundedNumber(event.modifiedDamage)) result.modifiedDamage = event.modifiedDamage;
    if (SIDES.includes(event.damageSide)) result.damageSide = event.damageSide;
    result.directAttack = event.directAttack === true;
  }
  return Object.freeze(result);
}

function concealed(card) {
  return !card || card.isSetFaceDown || card.faceDown || card.hidden || card.isHidden || card.private;
}

function publicCard(card) {
  if (concealed(card)) return null;
  return Object.freeze(Object.fromEntries(
    ['id', 'name', 'name_en', 'race', 'attribute', 'type'].map(field => [
      field, String(card[field] ?? '').slice(0, field === 'id' ? 12 : 120)
    ])
  ));
}

/** Project only the one public quantity relevant to this successful procedure.
 * Never inspect the identities of materials or a later occupant of this slot. */
function publicSummonDetail(event) {
  const bounded = (n, max) => Number.isInteger(n) && n > 0 && n <= max;
  switch (event.summonType) {
    case 'tribute':
      return bounded(event.tributeCount, 5) ? { tributes:event.tributeCount } : null;
    case 'ritual':
      return bounded(event.ritualMaterialCount, 12) ? { offerings:event.ritualMaterialCount } : null;
    case 'special':
      return event.nativeRevivalConfirmed !== true && event.card.isToken === true ? { token:true } : null;
    case 'fusion':
      return bounded(event.fusionMaterialCount, 12) ? { strands: event.fusionMaterialCount } : null;
    case 'synchro': {
      const value = event.card.nativeStats?.level;
      return bounded(value, 13) ? { level: value } : null;
    }
    case 'xyz': {
      const value = event.card.nativeStats?.rank;
      return bounded(value, 13) ? { rank: value } : null;
    }
    case 'link': {
      const markers = event.card.nativeStats?.linkMarkers;
      return bounded(markers, 0x1ef) && !(markers & 0x10) ? { markers } : null;
    }
    case 'pendulum':
      return bounded(event.pendulumGroup, 1e9) ? { group: event.pendulumGroup } : null;
    default: return null;
  }
}

function publicGroupSlots(slots, moveId) {
  // Two rows of five per side, two Field Zones and two shared Extra Zones.
  if (!Array.isArray(slots) || !slots.length || slots.length > 24) return null;
  const refs = [];
  const seen = new Set();
  for (const slot of slots) {
    if (concealed(slot)) return null;
    const { owner, zoneType, zoneIndex } = slot ?? {};
    if (!SIDES.includes(owner) || (moveId && !acceptsMoveOrigin(moveId,zoneType))) return null;
    if (moveId && (zoneType === 'graveyard' || zoneType === 'banished')) {
      const key = owner + ':' + zoneType;
      if (seen.has(key) || zoneIndex !== undefined || !Number.isInteger(slot.count) || slot.count < 1 || slot.count > 150) return null;
      seen.add(key);
      refs.push(Object.freeze({owner,zoneType,count:slot.count}));
      continue;
    }
    if (!Object.hasOwn(BOARD_SLOT_COUNTS, zoneType)
      || !Number.isInteger(zoneIndex) || zoneIndex < 0 || zoneIndex >= BOARD_SLOT_COUNTS[zoneType]) return null;
    const key = publicMonsterVisualKey(zoneType === 'extra' ? 'shared' : owner, zoneType, zoneIndex);
    if (seen.has(key)) return null;
    seen.add(key);
    refs.push(Object.freeze({ owner, zoneType, zoneIndex }));
  }
  return refs;
}

// The HUD and audio mixer use the same validated slot list as the 3D view.
// A source can be public even when one or more destroyed cards were Set.
export function publicGroupResult(event) {
  if (event?.type === 'native-field-return') {
    if (concealed(event) || event.hidden !== false || event.faceDown !== false || event.resolved !== true
      || event.negated || !SIDES.includes(event.sourceSide) || typeof event.summoned !== 'boolean'
      || !Number.isSafeInteger(event.group) || event.group < 1 || event.group > 1e9) return null;
    const {sourceZone = 'banished'} = event;
    if (sourceZone !== 'graveyard' && sourceZone !== 'banished') return null;
    const slots = publicGroupSlots(event.slots,null);
    if (!slots || slots.some(slot => !['main','extra'].includes(slot.zoneType))
      || (!event.summoned && slots.length !== 1)) return null;
    if (event.graveyardCount !== undefined) {
      const n = event.graveyardCount;
      if (sourceZone !== 'graveyard' || !event.summoned || !Number.isInteger(n) || n < 1 || n >= slots.length) return null;
      return { profile:'mixed-return', slots, sourceZone, graveyardCount:n, destination:'monster' };
    }
    if (sourceZone === 'graveyard') {
      if (!event.summoned || slots.length < 2) return null;
      return { profile:slots.length === 2 ? 'revival-pair' : 'revival-wave', slots, sourceZone, destination:'monster' };
    }
    const profile = !event.summoned ? 'field-reentry' : slots.length > 1 ? 'field-wave' : 'field-release';
    return { profile,slots,sourceZone,destination:'monster' };
  }
  const move = event?.type === 'native-mass-move';
  if ((!move && event?.type !== 'native-mass-destruction') || concealed(event) || event.resolved !== true
    || event.negated === true || !SIDES.includes(event.sourceSide)
    || !Number.isInteger(event.sourceZoneIndex) || event.sourceZoneIndex < 0 || event.sourceZoneIndex >= 5
    || !Number.isInteger(event.linkNumber) || event.linkNumber < 1 || event.linkNumber > 255) return null;
  if (concealed(event.card)) return null;
  const id = event.card.id;
  if (!['string','number'].includes(typeof id) || !/^\d{1,9}$/.test(id)) return null;
  const slots = publicGroupSlots(event.slots,move ? Number(id) : null);
  if (!slots) return null;
  if (move) {
    const { destination } = event;
    const profile = moveProfile(Number(id),destination);
    return profile ? { profile,slots,destination } : null;
  }
  const profile = MASS_PROFILES[Number(id)];
  return profile ? { profile,slots } : null;
}

function monsterEntries(game, side) {
  if (typeof game?.getMonsterEntries === 'function') return game.getMonsterEntries(side);
  const main = (game?.[`${side}Monsters`] || []).flatMap((card, zoneIndex) => (
    card ? [{ card, zoneType: 'main', zoneIndex }] : []
  ));
  const extra = (game?.extraMonsterZones || []).flatMap((entry, zoneIndex) => (
    entry?.controllerId === side ? [{ card: entry.card, zoneType: 'extra', zoneIndex }] : []
  ));
  return [...main, ...extra];
}

export function publicMonsterVisualKey(owner, zoneType, zoneIndex) {
  return `${owner}:${zoneType}:${zoneIndex}`;
}

/** Only already revealed field monsters cross into the decorative renderer. */
export function createPublicFieldHolograms(game, positionResolver = () => undefined) {
  return Object.freeze(SIDES.flatMap(owner => monsterEntries(game, owner).flatMap(entry => {
    // Check visibility before touching any identity, text or artwork property.
    if (concealed(entry.card)) return [];
    const zoneType = entry.zoneType === 'extra' ? 'extra' : 'main';
    const zoneIndex = Number(entry.zoneIndex);
    if (!Number.isInteger(zoneIndex) || zoneIndex < 0 || zoneIndex >= (zoneType === 'extra' ? 2 : 5)) return [];
    const ref = { owner, zoneType, zoneIndex };
    const worldPosition = positionResolver(ref);
    return [Object.freeze({
      ...ref,
      key: publicMonsterVisualKey(owner, zoneType, zoneIndex),
      faceUp: true,
      position: entry.card.position === 'defense' ? 'defense' : 'attack',
      card: Object.freeze({ id: String(entry.card.id ?? '').slice(0, 12) }),
      ...(Array.isArray(worldPosition) ? { worldPosition: Object.freeze([...worldPosition]) } : {})
    })];
  })));
}

// A public readout for the optional Duel Gazer. Never pass card or instance
// identities to the HUD. Require explicit public position and current stats.
export function publicGazerReadout(game) {
  return Object.freeze(SIDES.flatMap(owner => monsterEntries(game, owner).flatMap(({card,zoneIndex,zoneType}) => {
    if (concealed(card) || card.isSetFaceDown !== false) return [];
    if (card.nativePosition != null && ![1, 4].includes(card.nativePosition)) return [];
    if (!['main','extra'].includes(zoneType) || !Number.isInteger(zoneIndex)
        || zoneIndex < 0 || zoneIndex >= (zoneType === 'main' ? 5 : 2)) return [];
    const defense = card.position === 'defense';
    if (!defense && card.position !== 'attack') return [];
    if (defense && (card.isLinkMonster || card.extra_type === 'link')) return [];
    const value = defense ? card.currentDef : card.currentAtk;
    if (!Number.isSafeInteger(value) || value < 0) return [];
    return [Object.freeze({owner,zoneIndex,zoneType,stat:defense?'DEF':'ATK',value})];
  })));
}

/** Animation payloads are reconstructed, never forwarded with live card state. */
export function createPublicCombatVisual(event, game, positionResolver = () => undefined) {
  if (!event || event.faceDown === true || event.hidden === true || event.private === true) return null;
  const type = event.type;
  if (type === 'summon' && event.nativeReturnGrouped === true) return null;
  let owner = event.attackerSide || event.target;
  let kind;
  let source;
  let target;
  let card = null;
  let targetCard = null;
  let profile;
  let targetPoseKind;
  let destructionSlots = null, secondPile;
  let summonDetail = null;
  let ruleChange = null;
  const zoneRef = (side, zoneType, zoneIndex) => ({ owner: side, zoneType: zoneType || 'main', zoneIndex });
  const impact = type === 'attack-impact';
  const declaration = (type === 'attack-direct' || type === 'attack-monster') && Boolean(event.nativeAttackId);
  if (type === 'attack-direct' || type === 'attack-monster' || impact) {
    if (impact && (event.nativeBattleConfirmed !== true || !event.nativeAttackId
      || typeof event.direct !== 'boolean')) return null;
    const direct = impact ? event.direct : type === 'attack-direct';
    owner = direct ? (event.target === 'player' ? 'opponent' : 'player') : event.attackerSide;
    source = zoneRef(owner, event.atkZoneType, event.atkZoneIndex);
    // A native batch may already have replaced the attacker in this slot.
    // Its public declaration is the authority for this attack's palette.
    const entry = !declaration && !impact && monsterEntries(game, owner)
      .find(item => item.zoneType === source.zoneType && item.zoneIndex === source.zoneIndex);
    card = publicCard(entry?.card || event.card);
    if (!card) return null;
    const opponent = owner === 'player' ? 'opponent' : 'player';
    target = direct ? { owner: opponent, direct: true } : zoneRef(opponent, event.defZoneType, event.defZoneIndex);
    kind = 'attack';
  } else if (['summon', 'flip-summon', 'destroy', 'reborn-cinematic'].includes(type)) {
    if (type === 'destroy' && event.nativeMassDestruction === true) return null;
    source = zoneRef(owner, event.zoneType, event.zoneIndex);
    kind = type === 'destroy' ? 'destroy' : 'summon';
    if (kind === 'summon' && (event.nativeSummonConfirmed === false || event.negated === true)) return null;
    card = publicCard(event.card);
    if (kind === 'summon') {
      // A revived Fusion is an ordinary Special Summon. Printed card type
      // alone cannot identify the procedure that actually succeeded.
      if (event.nativeSummonConfirmed === true) {
        if (!card || !['main', 'extra'].includes(source.zoneType) || !Number.isInteger(source.zoneIndex)
          || source.zoneIndex < 0 || source.zoneIndex >= BOARD_SLOT_COUNTS[source.zoneType]) return null;
        profile = event.summonType === 'special' && event.nativeRevivalConfirmed === true
          && event.revivalFrom?.zoneType === 'graveyard' ? 'revival'
          : SUMMON_VISUAL_PROFILES[event.summonType] || 'summon';
        if (type === 'summon') summonDetail = publicSummonDetail(event);
      } else if (type === 'reborn-cinematic') profile = 'revival';
      else if (type === 'flip-summon') profile = 'flip-summon';
    }
  } else if (type === 'toggle-position' && event.publicReveal === true && event.nativePositionChange === true) {
    source = zoneRef(owner, event.zoneType, event.zoneIndex);
    card = publicCard(event.card);
    if (!card || !['main', 'extra'].includes(source.zoneType)) return null;
    kind = 'activate';
    profile = 'card-reveal';
  } else if (type === 'chain-negated' || type === 'attack-negated') {
    owner = type === 'attack-negated' ? event.attackerSide : event.target;
    source = zoneRef(owner, type === 'attack-negated' ? event.atkZoneType : event.zoneType,
      type === 'attack-negated' ? event.atkZoneIndex : event.zoneIndex);
    card = publicCard(event.card);
    if (!card) return null;
    kind = 'negate';
  } else if (type === 'field-source-change') {
    if (event.resolved !== true || event.active !== true || event.negated === true) return null;
    source = zoneRef(owner, 'field', 0);
    card = publicCard(event.card);
    if (!card) return null;
    kind = 'activate';
  } else if (Object.hasOwn(FIELD_RULE_VISUALS, type)) {
    const fieldVisual = FIELD_RULE_VISUALS[type];
    owner = event.sourceSide;
    if (!SIDES.includes(owner) || !SIDES.includes(event.target)
      || !['main', 'extra'].includes(event.zoneType || 'main')
      || !Number.isInteger(event.zoneIndex) || event.zoneIndex < 0
      || event.zoneIndex >= (event.zoneType === 'extra' ? 2 : 5)) return null;
    source = zoneRef(owner, 'field', 0);
    target = zoneRef(event.target, event.zoneType, event.zoneIndex);
    card = publicCard(event.card);
    if (!card) return null;
    // Ancient Forest resolves after movement: the old zone is enough to bind
    // roots, and target identity is deliberately never read, even in the GY.
    if (type !== 'ancient-forest-destruction-cinematic' && event.targetFaceDown !== true) {
      targetCard = publicCard(event.targetCard);
    }
    ({ kind, profile, poseKind: targetPoseKind } = fieldVisual);
    ruleChange = publicFieldRuleChange(event, fieldVisual.changeKind);
    if (fieldVisual.changeKind && !ruleChange) return null;
  } else if (type === 'native-mass-destruction' || type === 'native-mass-move' || type === 'native-field-return') {
    const result = publicGroupResult(event);
    if (!result) return null;
    profile = result.profile;
    destructionSlots = result.slots;
    owner = event.sourceSide;
    if (type === 'native-field-return') {
      kind = event.summoned ? 'summon' : 'activate';
      source = { owner, zoneType:result.sourceZone };
      if (result.graveyardCount) {
        const pile = {owner,zoneType:'banished'};
        secondPile = { graveyardCount:result.graveyardCount, banishedSource:positionResolver(pile) || pile };
      }
    } else {
      kind = 'activate';
      card = publicCard(event.card);
      source = zoneRef(owner, 'spell', event.sourceZoneIndex);
    }
  } else if (type === 'native-spell-result') {
    if (event.resolved !== true || event.negated === true || !SIDES.includes(event.target)) return null;
    card = publicCard(event.card);
    if (!card) return null;
    if (Number(card.id) === 5318639 && ['spell', 'field'].includes(event.zoneType)) profile = 'typhoon';
    else if (Number(card.id) === 14087893 && ['main', 'extra'].includes(event.zoneType)) profile = 'moon';
    else return null;
    kind = 'activate';
    owner = event.sourceSide;
    source = zoneRef(owner, 'spell', event.sourceZoneIndex);
    target = zoneRef(event.target, event.zoneType, event.zoneIndex);
  } else if (['mystical-space-typhoon-cinematic', 'book-of-moon-cinematic'].includes(type)) {
    kind = 'activate';
    source = zoneRef(owner, event.zoneType, event.zoneIndex);
    card = publicCard(event.card);
  } else if (['flip-destroy-cinematic', 'spell-recovery-cinematic', 'deck-search-cinematic'].includes(type)) {
    owner = event.sourceSide || event.target;
    kind = 'activate';
    source = zoneRef(owner, event.sourceZoneType, event.sourceZoneIndex);
    card = publicCard(event.card);
    target = type === 'flip-destroy-cinematic'
      ? zoneRef(event.target, event.zoneType, event.zoneIndex)
      : { owner, direct: true };
  } else if (['activate', 'activate-monster-effect', 'effect-protect', 'raigeki-cinematic', 'mirror-force-cinematic'].includes(type)) {
    kind = ['effect-protect', 'mirror-force-cinematic'].includes(type) ? 'shield' : 'activate';
    source = zoneRef(owner, event.zoneType || (type === 'activate' ? 'spell' : 'main'), event.zoneIndex);
    card = publicCard(event.card);
    // A native declaration starts a Chain. Its larger Field motif belongs to
    // the subsequent successful field-source-change, after resolution.
    if (type === 'activate' && event.nativeChain === true && (source.zoneType === 'field'
      || [5318639, 14087893].includes(Number(card?.id)))) profile = 'spell-rune';
    if (type === 'activate' && event.nativeChain === true && MOVE_PROFILES[Number(card?.id)]) {
      profile = [42703248,64697431,18895832,5758500,67169062,51790181,90928333,96947648,
        81191584,99995595,32441317,95286165,48976825,6343408,68663748,23701465,76766706,64014615]
        .includes(Number(card.id)) ? 'spell-rune' : 'trap-rune';
    }
    if (type === 'activate' && event.nativeChain === true && MASS_PROFILES[Number(card?.id)]) {
      profile = [44095762, 53582587, 38411870, 1224927].includes(Number(card.id)) ? 'trap-rune' : 'spell-rune';
    }
    // Cinematic callbacks follow actual effect resolution, not text heuristics.
    if (type === 'raigeki-cinematic') card = Object.freeze({ id: '12580477', race: 'Normal', type: 'Spell Card' });
  } else {
    return null;
  }
  if (!SIDES.includes(owner)) return null;
  const locate = ref => {
    if (!ref || ref.direct) return ref;
    // A pile has one visible anchor, irrespective of the card's ordinal.
    // Hand effects originate at the controller's console, even if a hand
    // index happened to coincide with an occupied Monster Zone.
    if (ref.zoneType === 'hand') return { owner: ref.owner, direct: true };
    if (['deck', 'graveyard', 'banished', 'extra-deck'].includes(ref.zoneType)) {
      return positionResolver({ owner: ref.owner, zoneType: ref.zoneType }) || { owner: ref.owner, direct: true };
    }
    if (!Number.isInteger(ref.zoneIndex)) return ref;
    const position = positionResolver(ref);
    return Array.isArray(position) && kind === 'attack'
      ? [position[0], position[1] + 1.5, position[2]] : position || ref;
  };
  profile ||= type === 'mystical-space-typhoon-cinematic' ? 'typhoon'
    : type === 'book-of-moon-cinematic' ? 'moon' : undefined;
  // Retain public zone coordinates separately from absolute aim points so a
  // creature can animate without exposing the duel's internal card instance.
  const sourceRef = source && SIDES.includes(source.owner)
    && ['main', 'extra', 'field'].includes(source.zoneType)
    && Number.isInteger(source.zoneIndex)
      ? Object.freeze({ ...source }) : undefined;
  const targetRef = target && !target.direct && SIDES.includes(target.owner)
    && ['main', 'extra'].includes(target.zoneType)
    && Number.isInteger(target.zoneIndex)
      ? Object.freeze({ ...target }) : undefined;
  const origin = type === 'native-field-return' ? positionResolver(source) || source : locate(source);
  return Object.freeze({ kind, source: origin,
    ...(type === 'native-field-return' ? {returnSlots:Object.freeze(destructionSlots), ...secondPile} : {}), ...(sourceRef ? { sourceRef } : {}),
    ...(kind === 'summon' && event.nativeSummonConfirmed === true ? { nativeSummonConfirmed: true } : {}),
    ...(destructionSlots ? { destructionSlots: Object.freeze(destructionSlots.map(slot => slot.count
      ? positionResolver({ owner:slot.owner, zoneType:slot.zoneType }) || slot : locate(slot))) } : {}),
    ...(summonDetail ? { summonDetail: Object.freeze(summonDetail) } : {}),
    ...(target ? { target: locate(target) } : {}), ...(targetRef ? { targetRef } : {}),
    ...(card ? { card } : {}), ...(profile ? { profile } : {}),
    ...(targetCard ? { targetCard } : {}),
    ...(declaration ? { attackStage: 'charge' } : {}),
    ...(impact ? { attackStage: 'impact' } : {}),
    ...(type === 'attack-negated' && event.nativeAttackNegated === true ? { nativeAttackNegated: true } : {}),
    ...(ruleChange ? { ruleChange } : {}),
    ...(targetPoseKind ? { poseTarget: 'target', poseKind: targetPoseKind } : {}) });
}
