// The native stream can disclose a location without disclosing its occupant.
// Reconstruct only the visible address. Never forward a card, hand index,
// overlay index, pile ordinal, native query, or mutable game reference.
const fields = Object.freeze({ main: 5, extra: 2, spell: 5, field: 1, pendulum: 2 });
const effects = new Set(['target', 'cancel-target', 'equip', 'chain-negated', 'counter-change', 'discard']);
const arrivals = Object.freeze({ graveyard: 'graveyard', banished: 'banish', 'extra-deck': 'extra-return' });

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
    || (event.type === 'move' && typeof event.to?.zoneType === 'string' && Object.hasOwn(arrivals, event.to.zoneType)));
}

// Only the arrival is public. The source can be a private hand or Deck.
// A hand movement alone does not establish a discard. The engine must say so.
// The audio path never needs a card (even a public one) or a slot ordinal.
export function publicPileArrival(event) {
  if (!event || concealed(event)) return null;
  if (event.type === 'discard') {
    if (event.publicDiscard !== true || !['player', 'opponent'].includes(event.target)) return null;
    return Object.freeze({ kind: 'discard', anchor: Object.freeze({ owner: event.target, zoneType: 'graveyard' }) });
  }
  if (event.type !== 'move' || event.hidden !== false || event.faceDown !== false || concealed(event.to)) return null;
  const { owner, zoneType } = event.to ?? {};
  if (!['player', 'opponent'].includes(owner) || typeof zoneType !== 'string' || !Object.hasOwn(arrivals, zoneType)) return null;
  const kind = zoneType === 'graveyard' && event.nativeDiscard === true ? 'discard' : arrivals[zoneType];
  return Object.freeze({ kind, anchor: Object.freeze({ owner, zoneType }) });
}

export function publicBoardEffect(event) {
  if (!isBoardEffectEvent(event)) return null;
  const type = event.type;
  if (type === 'move' || type === 'discard') {
    const arrival = publicPileArrival(event);
    if (type === 'move' && arrival && (!event.card || concealed(event.card))) return null;
    return arrival;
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
