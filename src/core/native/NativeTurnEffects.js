// Short-lived evidence from the public protocol. An effect *used* once per
// turn stays spent even if negated. A protection, on the other hand, must
// have resolved successfully. Neither is inferred from a paid cost.
const ULCANIX = 44455560, WABOKU = 12607053, PHANTOM = 30312361;
const effect = code => BigInt(code) << 20n;
const fieldKey = ref => ref?.location === 4 && [0, 1].includes(ref.controller)
  && Number.isInteger(ref.sequence) && ref.sequence >= 0 && ref.sequence <= 6
  && ref.overlay_sequence == null ? ref.controller * 7 + ref.sequence : null;

export function createNativeTurnEffects() {
  const links = new Map(), copies = new Map();
  let resolving, used = 0, protectedPlayers = 0;
  function reset() {
    links.clear();
    copies.clear();
    resolving = null;
    used = protectedPlayers = 0;
  }
  function forget(ref) {
    const key = fieldKey(ref);
    if (key == null) return;
    copies.delete(key);
    for (const [link, item] of links) if (item.source === key) links.delete(link);
  }
  return {
    reset,
    usedUlcanix(player) { return !!(used & (1 << player)); },
    waboku(player) { return !!(protectedPlayers & (1 << player)); },
    // Dragon Knight itself is named Dark Magician on the field. A name
    // change alone is never sufficient proof that effects were copied.
    activeCode(card, controller, sequence) {
      if (card.code !== PHANTOM) return card.code;
      const code = copies.get(controller * 7 + sequence);
      return code && card.alias === (code === 41721210 ? 46986414 : code) ? code : card.code;
    },
    observe(message, M) {
      if (!M || !Number.isInteger(message.type)) return;
      const link = message.chain_size, player = message.triggering_controller;
      switch (message.type) {
        case M.CHAINING:
          if (link === 1) { links.clear(); resolving = null; }
          if (!Number.isInteger(link) || link < 1 || ![0, 1].includes(player)) break;
          if (message.code === ULCANIX && message.triggering_location === 16
            && message.description === effect(ULCANIX) + 1n) used |= 1 << player;
          if (message.code === WABOKU && message.triggering_location === 8 && message.description === 0n) {
            links.set(link, { player, waboku: true });
          }
          if (message.code === PHANTOM && message.triggering_location === 4 && message.description === effect(PHANTOM)
            && fieldKey(message) != null && message.controller === player) {
            links.set(link, { player, source: fieldKey(message) });
          }
          break;
        case M.CHAIN_SOLVING:
          resolving = links.get(link);
          break;
        case M.MOVE:
          forget(message.from);
          forget(message.to);
          // Phantom copies only if its own resolution actually banishes
          // a monster face up. No queries of either player's private zones.
          if (resolving?.source != null && message.from?.controller === resolving.player
            && [4, 16].includes(message.from.location) && message.to?.location === 32
            && [1, 4, 5].includes(message.to.position) && message.reason === 0x40) {
            resolving.copy = message.card;
          }
          break;
        case M.POS_CHANGE:
          if (message.position & 10) forget(message);
          break;
        case M.SWAP:
          forget(message.card1);
          forget(message.card2);
          break;
        case M.CHAIN_SOLVED: {
          const item = links.get(link);
          if (item?.waboku) protectedPlayers |= 1 << item.player;
          if (item?.copy) copies.set(item.source, item.copy);
          links.delete(link);
          resolving = null;
          break;
        }
        case M.CHAIN_DISABLED:
        case M.CHAIN_NEGATED:
          links.delete(link);
          resolving = null;
          break;
        case M.CHAIN_END:
          links.clear();
          resolving = null;
          break;
        case M.NEW_TURN:
        case M.WIN:
          reset();
          break;
      }
    }
  };
}
