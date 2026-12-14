// The native stream can disclose a location without disclosing its occupant.
// Reconstruct only the visible address. Never forward a card, hand index,
// overlay index, pile ordinal, native query, or mutable game reference.
const fields = Object.freeze({ main: 5, extra: 2, spell: 5, field: 1, pendulum: 2 });
const effects = new Set(['target', 'cancel-target', 'equip', 'chain-negated', 'counter-change']);

function concealed(value) {
  return value?.private === true || value?.hidden === true || value?.faceDown === true
    || value?.isHidden === true || value?.isSetFaceDown === true;
}

function address(loc, allowPile = false) {
  if (!loc || concealed(loc)) return null;
  const owner = loc.owner ?? loc.target;
  if (!['player', 'opponent'].includes(owner)) return null;
  const zoneType = loc.zoneType;
  if (allowPile && ['graveyard', 'banished'].includes(zoneType)) return Object.freeze({ owner, zoneType });
  if (typeof zoneType !== 'string' || !Object.hasOwn(fields, zoneType)) return null;
  const index = loc.zoneIndex;
  if (!Number.isInteger(index) || index < 0 || index >= fields[zoneType]) return null;
  if (zoneType === 'pendulum') return Object.freeze({ owner, zoneType: 'spell', zoneIndex: index * 4 });
  return Object.freeze({ owner, zoneType, zoneIndex: index });
}

const validLink = n => Number.isInteger(n) && n >= 1 && n <= 255;

export function isBoardEffectEvent(event) {
  return !!event && !concealed(event) && (effects.has(event.type)
    || (event.type === 'move' && event.to?.zoneType === 'banished'));
}

export function publicBoardEffect(event) {
  if (!isBoardEffectEvent(event)) return null;
  const type = event.type;
  if (type === 'move') {
    // Only the arrival is public. Its source may be a private hand or deck.
    // A corresponding destroy event owns any explosion in the former slot.
    const anchor = address(event.to, true);
    if (!anchor || event.hidden !== false || event.faceDown !== false || !event.card || concealed(event.card)) return null;
    return Object.freeze({ kind: 'banish', anchor });
  }
  if (type === 'chain-negated') {
    const anchor = address(event, true);
    if (!anchor || !validLink(event.linkNumber) || event.stage !== 'negated' || event.negated !== true
      || !['activation', 'effect'].includes(event.negation) || !event.card || concealed(event.card)) return null;
    return Object.freeze({ kind: 'negate-' + event.negation, anchor, linkNumber: event.linkNumber });
  }
  if (type === 'counter-change') {
    const anchor = address(event);
    const { count, delta, counterType } = event;
    if (!anchor || !Number.isInteger(counterType) || counterType < 0 || counterType > 65535
      || !Number.isInteger(count) || count < 1 || count > 65535 || (delta !== count && delta !== -count)) return null;
    return Object.freeze({ kind: delta > 0 ? 'counter-add' : 'counter-remove', anchor, amount: count });
  }
  // BECOME_TARGET supplies a direct address. EQUIP, CARD_TARGET and
  // CANCEL_TARGET supply two addresses. Neither form requires a card lookup.
  if (type === 'target' && !event.to && !event.source) {
    const anchor = address(event, true);
    if (!anchor || (event.linkNumber !== undefined && !validLink(event.linkNumber))) return null;
    return Object.freeze({ kind: type, anchor, ...(event.linkNumber ? { linkNumber: event.linkNumber } : {}) });
  }
  const source = address(event.source), anchor = address(event.to);
  if (!source || !anchor) return null;
  return Object.freeze({ kind: type, source, anchor });
}

// The core can repeat the same negation or declaration. Unnumbered changes
// can legitimately happen twice in a row and need object identity instead.
export function boardEffectKey(effect, chainSequence) {
  if (!effect?.linkNumber) return null;
  const base = `board:${chainSequence}:${effect.linkNumber}`;
  if (effect.kind !== 'target') return `${base}:negation`;
  const { owner, zoneType, zoneIndex } = effect.anchor;
  return `${base}:target:${zoneType === 'extra' ? 'shared' : owner}:${zoneType}:${zoneIndex ?? ''}`;
}
