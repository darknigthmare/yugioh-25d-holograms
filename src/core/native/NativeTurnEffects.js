// Short-lived evidence from the public protocol. An effect *used* once per
// turn stays spent even if negated. A protection, on the other hand, must
// have resolved successfully. Neither is inferred from a paid cost.
const ULCANIX = 44455560, WABOKU = 12607053, PHANTOM = 30312361;
const SHIFTER = 91800273, LANCEA = 34267821;
const TIME_SEAL = 35316708, OFFERINGS = 19230407, RECKLESS = 37576645;
const MORGANITE = 19403423, SWALLOW = 10505300, PENALTY_GAME = 967928;
const faceUp = ref => [1, 4, 5].includes(ref?.position);
const effect = code => BigInt(code) << 20n;
const fieldKey = ref => ref?.location === 4 && [0, 1].includes(ref.controller)
  && Number.isInteger(ref.sequence) && ref.sequence >= 0 && ref.sequence <= 6
  && ref.overlay_sequence == null ? ref.controller * 7 + ref.sequence : null;

export function createNativeTurnEffects({firstTurnDraw=false} = {}) {
  const links = new Map(), copies = new Map();
  const skips = [0, 0];
  let opening = true, choosingPenalty = null, blockedDraws = 0, drawBlocked = false;
  let doubleDraw = 0, permanentDraw = 0, turnPlayer = null, beforeDraw = false, drawingTwo = false;
  let resolving, used = 0, protectedPlayers = 0, redirectTurns = 0, noBanish = false;
  function clearTurn() {
    links.clear();
    copies.clear();
    resolving = null;
    used = protectedPlayers = redirectTurns = 0;
    noBanish = false;
    beforeDraw = false;
    drawingTwo = false;
    choosingPenalty = null;
    drawBlocked = false;
  }
  function reset() {
    clearTurn();
    skips.fill(0);
    doubleDraw = permanentDraw = blockedDraws = 0;
    opening = true;
    turnPlayer = null;
  }
  function forget(ref) {
    const key = fieldKey(ref);
    if (key == null) return;
    copies.delete(key);
    for (const [link, item] of links) if (item.source === key) links.delete(link);
  }
  // Position changes and control transfers do not cause the monster to
  // leave the field. Remap both links in progress and resolved copies.
  // A swap is simultaneous, so never overwrite the other slot first.
  function relocate(from, to, swap = false) {
    const a = fieldKey(from), b = fieldKey(to);
    if (a == null || b == null || (!swap && (!faceUp(from) || !faceUp(to)))) {
      forget(from);
      forget(to);
      return;
    }
    if (a === b) return;
    if (!swap) forget(to);
    if (!faceUp(from)) forget(from);
    if (!faceUp(to)) forget(to);
    const left = copies.get(a), right = copies.get(b);
    copies.delete(a);
    copies.delete(b);
    if (left) copies.set(b, left);
    if (right) copies.set(a, right);
    for (const item of links.values()) {
      if (item.source === a) item.source = b;
      else if (item.source === b) item.source = a;
    }
  }
  return {
    reset,
    shifter() { return redirectTurns > 0; },
    lancea() { return noBanish; },
    pendingDraw(player, regular) {
      if (!beforeDraw || player !== turnPlayer) return null;
      if (drawBlocked || (opening && !firstTurnDraw)) return 0;
      return drawingTwo ? 2 : regular;
    },
    nextDraw(player, regular, offset=0) {
      // Forecast without consuming any state. Only the player's own turns
      // advance a skip. Penalty Game! and Slower Swallow expire even if
      // that turn's Draw Phase is skipped by Time Seal.
      const owner = 1 << player;
      if (skips[player] > offset || (!offset && (blockedDraws & owner))) return 0;
      return (permanentDraw | (offset ? 0 : doubleDraw)) & owner ? 2 : regular;
    },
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
        case M.HINT:
          // OPSELECTED identifies which of Penalty Game!'s two public
          // options was chosen. Only the first prevents the next draw.
          if (choosingPenalty && message.hint_type === 4 && message.player === choosingPenalty.player
            && message.hint === effect(PENALTY_GAME)) {
            links.set(choosingPenalty.link, { blockDraw: 1 - message.player });
          }
          break;
        case M.CHAINED:
        case M.CHAIN_SOLVING:
          choosingPenalty = null;
          if (message.type === M.CHAIN_SOLVING) resolving = links.get(link);
          break;
        case M.CHAINING:
          choosingPenalty = null;
          if (link === 1) { links.clear(); resolving = null; }
          if (!Number.isInteger(link) || link < 1 || ![0, 1].includes(player)) break;
          if (message.code === ULCANIX && message.triggering_location === 16
            && message.description === effect(ULCANIX) + 1n) used |= 1 << player;
          if (message.code === SHIFTER && message.triggering_location === 2 && message.description === 0n) {
            links.set(link, { shifter: true });
          }
          if (message.code === LANCEA && [2, 4].includes(message.triggering_location)
            && message.description === effect(LANCEA) + 1n) links.set(link, { lancea: true });
          if (message.code === WABOKU && message.triggering_location === 8 && message.description === 0n) {
            links.set(link, { player, waboku: true });
          }
          if (message.triggering_location === 8 && message.description === 0n
            && [TIME_SEAL, OFFERINGS, RECKLESS].includes(message.code)) {
            links.set(link, { skip: message.code === TIME_SEAL ? 1 - player : player,
              count: message.code === RECKLESS ? 2 : 1 });
          }
          if (message.code === PENALTY_GAME && message.triggering_location === 8 && message.description === 0n) {
            choosingPenalty = { link, player };
          }
          if (message.code === MORGANITE && message.triggering_location === 8 && message.description === effect(MORGANITE)) {
            links.set(link, { player, permanentDraw:true });
          }
          if (message.code === SWALLOW && message.triggering_location === 4 && message.description === 0n) {
            links.set(link, { player, doubleDraw:true });
          }
          if (message.code === PHANTOM && message.triggering_location === 4 && message.description === effect(PHANTOM)
            && fieldKey(message) != null && message.controller === player) {
            links.set(link, { player, source: fieldKey(message) });
          }
          break;
        case M.MOVE:
          relocate(message.from, message.to);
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
          relocate(message.card1, message.card2, true);
          break;
        case M.CHAIN_SOLVED: {
          const item = links.get(link);
          if (item?.waboku) protectedPlayers |= 1 << item.player;
          if (item?.shifter) redirectTurns = 2;
          if (item?.lancea) noBanish = true;
          // Simultaneous skips cover the same turns. A link removed by a
          // negation or a disable must never change the future draw budget.
          if (item?.skip != null) skips[item.skip] = Math.max(skips[item.skip], item.count);
          if (item?.blockDraw != null) blockedDraws |= 1 << item.blockDraw;
          if (item?.permanentDraw) permanentDraw |= 1 << item.player;
          if (item?.doubleDraw) doubleDraw |= 1 << item.player;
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
          choosingPenalty = null;
          links.clear();
          resolving = null;
          break;
        case M.NEW_TURN: {
          const remaining = Math.max(0, redirectTurns - 1);
          clearTurn();
          redirectTurns = remaining;
          opening = turnPlayer === null;
          turnPlayer = message.player;
          // When the phase is skipped there is no NEW_PHASE DRAW message.
          drawingTwo = Boolean((doubleDraw | permanentDraw) & (1 << turnPlayer));
          // Penalty Game! expires on this turn even when Time Seal skips
          // the phase and the core emits no NEW_PHASE DRAW notification.
          drawBlocked = Boolean(blockedDraws & (1 << turnPlayer));
          blockedDraws &= ~(1 << turnPlayer);
          if (skips[turnPlayer]) skips[turnPlayer]--;
          doubleDraw &= ~(1 << turnPlayer);
          break;
        }
        case M.NEW_PHASE:
          beforeDraw = message.phase === 1;
          break;
        case M.DRAW:
          if (message.player === turnPlayer) beforeDraw = false;
          break;
        case M.WIN:
          reset();
          break;
      }
    }
  };
}
