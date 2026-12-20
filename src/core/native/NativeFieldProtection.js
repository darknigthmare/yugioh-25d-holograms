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

// A replacement prompt comes from the core, which has already checked GY
// eligibility. Multi-Universe and Autumn may save either player's Field.
// The target mask is zero for non-targeting effects. Preserve the existing
// default when both Fields may be threatened and no target was announced.
export function fieldProtectionChoice(prompt, field) {
  if (!field || prompt.controller !== prompt.player || prompt.location !== 16
    || prompt.overlay_sequence != null || (prompt.code !== 885016 && prompt.code !== 101403071)
    || (prompt.description !== 96n && prompt.description !== 96)) return undefined;
  if (!field.occupied) return false;
  return !field.targets || Boolean(field.targets & (1 << prompt.player));
}
