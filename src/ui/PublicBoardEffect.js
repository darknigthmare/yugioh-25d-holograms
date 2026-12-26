// The native stream can disclose a location without disclosing its occupant.
// Reconstruct only the visible address. Never forward a card, hand index,
// overlay index, pile ordinal, native query, or mutable game reference.
const fields = Object.freeze({ main: 5, extra: 2, spell: 5, field: 1, pendulum: 2 });
const effects = new Set(['target', 'cancel-target', 'equip', 'chain-negated', 'chain-resolve', 'counter-change', 'discard', 'token-use', 'token-departure', 'xyz-transfer']);
const arrivals = Object.freeze({ graveyard: 'graveyard', banished: 'banish', 'extra-deck': 'extra-return' });
const deckPile = zone => zone === 'deck' || zone === 'extra-deck';
const fieldZone = zone => typeof zone === 'string' && Object.hasOwn(fields, zone);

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
  if (!event || concealed(event)) return false;
  if (event.type === 'toggle-position') return event.nativeStanceChange === true && event.publicReveal === false;
  if (event.type === 'move' && event.nativeMaterial) return true;
  if (event.type === 'shuffle' || event.type === 'reveal') return deckPile(event.zoneType);
  if (event.type !== 'move' && event.type !== 'swap') return effects.has(event.type);
  const zone = event.to?.zoneType;
  if (event.type === 'move' && typeof zone === 'string' && Object.hasOwn(arrivals, zone)) return true;
  // Leave the summon and activation paths untouched. Hand and Deck origins
  // must never become a visible point or a hint at a hidden index.
  return fieldZone(zone) && fieldZone(event.from?.zoneType);
}

// No query of the actual host, the material, its overlay index or the
// destination pile. A revealed face-down card has a separate reveal effect.
export function publicMonsterSignal(event) {
  if (!event || concealed(event) || event.hidden !== false || event.faceDown !== false) return null;
  const stance = event.type === 'toggle-position';
  const ref = stance ? event : event.nativeMaterial;
  if (!['main','extra'].includes(ref?.zoneType)) return null;
  const anchor = address(ref);
  if (!anchor) return null;
  if (stance) {
    if (event.nativePositionChange !== true || event.nativeStanceChange !== true || event.publicReveal !== false
      || !['attack','defense'].includes(event.position)) return null;
    return Object.freeze({ kind:'stance-'+event.position, anchor });
  }
  if (event.type !== 'move' || event.nativeDestroyed || concealed(event.to)) return null;
  if (ref.change === 'detach' && event.to?.zoneType === 'graveyard') return Object.freeze({ kind:'xyz-detach', anchor });
  if (ref.change === 'attach' && event.to?.zoneType === 'overlay') return Object.freeze({ kind:'xyz-attach', anchor });
  return null;
}

// Project only the public movement, without reading any card or identity.
// Pendulum / Spell slots can be two names for one physical position.
export function publicBoardTransfer(event) {
  if (!event || concealed(event) || event.hidden !== false) return null;
  const swap = event.type === 'swap';
  if (!swap && (event.type !== 'move' || event.faceDown !== false || event.nativeDestroyed)) return null;
  const anchor = address(event.to);
  if (!anchor) return null;
  const source = address(event.from);
  if (!source) return null;
  const sameSide = source.owner === anchor.owner;
  if (source.zoneType === anchor.zoneType && source.zoneIndex === anchor.zoneIndex
    && (sameSide || (swap && anchor.zoneType === 'extra'))) return null;
  const kind = swap ? 'swap' : sameSide ? 'relocate' : 'control';
  return Object.freeze({ kind, anchor, source });
}

// A confirmed shuffle/reveal never gives a slot, a card count, or an order.
export function publicDeckSignal(event) {
  if (!event || concealed(event) || !deckPile(event.zoneType)
    || !['player', 'opponent'].includes(event.target)) return null;
  const { target:owner, zoneType, type } = event;
  if (type !== 'shuffle' && !(type === 'reveal' && event.publicReveal === true)) return null;
  return Object.freeze({ kind:type, anchor:Object.freeze({ owner, zoneType }) });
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
  if (event.type !== 'move' || event.nativeMassMove || event.hidden !== false || event.faceDown !== false || concealed(event.to)) return null;
  const { owner, zoneType } = event.to ?? {};
  if (!['player', 'opponent'].includes(owner) || typeof zoneType !== 'string' || !Object.hasOwn(arrivals, zoneType)) return null;
  const kind = zoneType === 'graveyard' && event.nativeDiscard === true ? 'discard' : arrivals[zoneType];
  return Object.freeze({ kind, anchor: Object.freeze({ owner, zoneType }) });
}

// Only confirmed departures carry a public Token receipt. Its former
// address is sufficient even when another monster has taken that slot.
const tokenUses = new Set(['tribute','cost','release','link','synchro','fusion','ritual']);
function tokenDeparture(event) {
  if (event.hidden !== false || event.faceDown !== false || !['main','extra'].includes(event.zoneType)) return null;
  const anchor = address(event);
  if (!anchor || anchor.owner !== event.target) return null;
  const use = event.type === 'token-use' ? event.nativeTokenUse : null;
  if (event.type === 'token-use' ? !tokenUses.has(use) : event.nativeTokenEffect !== true) return null;
  const card = event.card;
  if (!card || concealed(card) || card.isToken !== true || card.isSetFaceDown !== false || card.controllerId !== anchor.owner) return null;
  return Object.freeze({ kind:'token-' + (use || 'departure'), anchor });
}

export function publicBoardEffect(event) {
  if (!isBoardEffectEvent(event)) return null;
  const type = event.type;
  if (type === 'xyz-transfer') {
    if (event.nativeTransfer !== true || event.hidden !== false || event.faceDown !== false
      || event.nativeDestroyed) return null;
    const source = address(event.from), anchor = address(event.to);
    if (![source, anchor].every(host => ['main','extra'].includes(host?.zoneType))) return null;
    if (source.zoneType === anchor.zoneType && source.zoneIndex === anchor.zoneIndex
      && (source.owner === anchor.owner || anchor.zoneType === 'extra')) return null;
    return Object.freeze({ kind:type, source, anchor });
  }
  if (type === 'token-use' || type === 'token-departure') return tokenDeparture(event);
  if (type === 'toggle-position' || (type === 'move' && event.nativeMaterial)) {
    const signal = publicMonsterSignal(event);
    if (!signal || !event.card || concealed(event.card)) return null;
    return signal;
  }
  if (type === 'reveal' || type === 'shuffle') {
    const signal = publicDeckSignal(event);
    if (signal && type === 'reveal' && (!event.card || concealed(event.card))) return null;
    return signal;
  }
  if (type === 'swap' || (type === 'move' && fieldZone(event.to?.zoneType))) {
    const transfer = publicBoardTransfer(event);
    if (!transfer || !event.card || concealed(event.card)
      || (type === 'swap' && (!event.targetCard || concealed(event.targetCard)))) return null;
    return transfer;
  }
  if (type === 'move' || type === 'discard') {
    const arrival = publicPileArrival(event);
    if (type === 'move' && arrival && (!event.card || concealed(event.card))) return null;
    return arrival;
  }
  if (type === 'chain-resolve') {
    // A solved link confirms resolution only. It does not imply that its
    // target still exists or that the operation was applied.
    if (event.stage !== 'resolved' || event.negated !== false || !validLink(event.linkNumber)) return null;
    const anchor = address(event, true);
    if (!anchor || !event.card || concealed(event.card)) return null;
    return Object.freeze({ kind:'resolve', anchor, linkNumber:event.linkNumber });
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
  if (effect.kind !== 'target') return `${base}:outcome`;
  const { owner, zoneType, zoneIndex } = effect.anchor;
  return `${base}:target:${zoneType === 'extra' ? 'shared' : owner}:${zoneType}:${zoneIndex ?? ''}`;
}
