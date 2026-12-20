// Public Field Zone coordinates per link. The native query exposes the chain
// but not its targets. Record neither card identities nor face-down contents.
export function createFieldTargetTracker() {
  const links = new Map();
  let collecting = null;
  return {
    observe(message, { OcgMessageType:M, OcgLocation:L }) {
      const link = message.chain_size;
      switch (message.type) {
        case M.CHAINING:
          if (link === 1) links.clear();
          collecting = Number.isInteger(link) && link > 0 ? link : null;
          if (collecting) links.set(collecting, 0);
          break;
        case M.BECOME_TARGET:
          if (!collecting) break;
          for (const ref of message.cards ?? []) {
            if (ref.location === L.SZONE && ref.sequence === 5 && ref.overlay_sequence == null
              && (ref.controller === 0 || ref.controller === 1)) {
              links.set(collecting, links.get(collecting) | (1 << ref.controller));
            }
          }
          break;
        case M.CHAINED:
        case M.CHAIN_SOLVING:
          collecting = null;
          break;
        case M.CHAIN_DISABLED:
        case M.CHAIN_NEGATED:
        case M.CHAIN_SOLVED:
          links.delete(link);
          if (link === collecting) collecting = null;
          break;
        case M.CHAIN_END:
        case M.NEW_TURN:
        case M.WIN:
          links.clear();
          collecting = null;
          break;
      }
    },
    targets(link) { return links.get(link) ?? 0; }
  };
}

// The core sets STATUS_DESTROY_CONFIRMED before it offers destruction
// replacements. Only the AI's own Field status is needed. A different card
// may now occupy a targeted slot, or the effect may have no targets at all.
export function fieldProtectionState(ownField, confirmedFlag, targets) {
  const status = ownField?.nativeQuery?.status;
  const threatened = confirmedFlag && Number.isInteger(status)
    ? Boolean(status & confirmedFlag) : undefined;
  return { occupied:Boolean(ownField), threatened, targets };
}

// Multi-Universe and Autumn can save either player's Field. The core has
// already checked GY eligibility. Older queries without a status flag can
// still use the public targets recorded for the current link.
export function fieldProtectionChoice(prompt, field) {
  if (!field || prompt.controller !== prompt.player || prompt.location !== 16
    || prompt.overlay_sequence != null || (prompt.code !== 885016 && prompt.code !== 101403071)
    || (prompt.description !== 96n && prompt.description !== 96)) return undefined;
  if (!field.occupied) return false;
  if (typeof field.threatened === 'boolean') return field.threatened;
  return !field.targets || Boolean(field.targets & (1 << prompt.player));
}
