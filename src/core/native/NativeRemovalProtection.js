// Public, continuous effects that can leave a legal Shaddoll GY trigger
// with only friendly targets. This is a tactical pre-check. The target
// prompt and resolution still come exclusively from the native core.
const KNIGHT = 41721210, ULTIMATE_SPIRIT = 89604813, D_FORCE = 6186304, PLASMA = 83965310;
const ONARI = 49451215, CARRIAGE = 14512825, STROMBERG = 72283691;
const DEFENSE_ZONE = 59687381, METALSILVER = 33114323, REEMERGENCE = 7610394;
const protectedSets = new Map([
  [27784944, 0x109], // The Weather Painter Aurora
  [54358015, 0x7b],  // Galaxy Stealth Dragon
  [23965033, 0x4]    // Amazoness Augusta
]);
// STATUS_* from the pinned constant.lua.
const DISABLED = 0x1, EFFECT_ENABLED = 0x400, FORBIDDEN = 0x4000000;
const enabled = card => Boolean(card?.status & EFFECT_ENABLED) && !(card.status & (DISABLED | FORBIDDEN));
const faceUp = slot => slot?.position === 1 || slot?.position === 4 || slot?.position === 5;

// Evil Eye Reemergence has two distinct effects. Only its successfully
// resolved GY effect protects the activating player's Evil Eye Spells/Traps.
// The payment (banish) alone is insufficient. Keep the public link number
// until it is negated or resolved, including across processing-budget yields.
export function createRemovalProtectionTracker() {
  const links = new Map();
  let protectedPlayers = 0;
  return {
    reset() {
      links.clear();
      protectedPlayers = 0;
    },
    protectsEvilEye(player) { return Boolean(protectedPlayers & (1 << player)); },
    observe(message, M) {
      if (!M || !Number.isInteger(message.type)) return;
      const link = message.chain_size;
      switch (message.type) {
        case M.CHAINING:
          if (link === 1) links.clear();
          if (Number.isInteger(link) && link > 0 && message.code === REEMERGENCE
            && message.triggering_location === 16 && message.description === (BigInt(REEMERGENCE) << 20n) + 1n
            && [0, 1].includes(message.triggering_controller)) {
            links.set(link, message.triggering_controller);
          }
          break;
        case M.CHAIN_SOLVED: {
          const player = links.get(link);
          if (player !== undefined) protectedPlayers |= 1 << player;
          links.delete(link);
          break;
        }
        case M.CHAIN_NEGATED:
        case M.CHAIN_DISABLED:
          links.delete(link);
          break;
        case M.CHAIN_END:
          links.clear();
          break;
        case M.NEW_TURN:
        case M.WIN:
          this.reset();
          break;
      }
    }
  };
}

// A live Metalsilver Armor equipped to its controller's monster prevents
// targeting other monsters in either GY. A single Spell/Trap leaves Ariel
// useful. Only public type and position are needed here, never identities.
function onlyProtectedMonsters(runtime, controller, zones, rows, Q) {
  if (!Q.EQUIP_CARD || !Q.TYPE || !(zones.grave_size > 0)
    || !rows.some(card => card?.code === METALSILVER && enabled(card)
      && card.equipCard?.controller === controller && card.equipCard.location === 4)) return false;
  for (let sequence = 0; sequence < zones.grave_size; sequence++) {
    const card = runtime.queryCard({ controller, location: 16, sequence, flags: Q.TYPE | Q.POSITION });
    if (!card?.isPublic || !faceUp(card) || !(card.type & 1)) return false;
  }
  return true;
}

function publicEffectReader(runtime, controller, zones, equip = false) {
  const Q = runtime?.constants?.OcgQueryFlags;
  if (!Q?.STATUS || !Q.CODE || !Q.POSITION || !Q.ALIAS || typeof runtime.queryCard !== 'function'
    || !Array.isArray(zones?.monsters) || !Array.isArray(zones.spells)) return null;
  const flags = Q.CODE | Q.POSITION | Q.STATUS | Q.ALIAS;
  // Never query an entire opposing zone. Set cards count as occupied,
  // but cannot be identified, even to decide archetype membership.
  return function read(slot, sequence, location) {
    if (!faceUp(slot)) return null;
    const card = runtime.queryCard({ controller, location, sequence,
      flags: equip && location === 8 ? flags | (Q.EQUIP_CARD ?? 0) : flags });
    return card?.isPublic && faceUp(card) ? card : null;
  };
}

// A negated Plasma still satisfies D - Force by current name.
// D - Force itself must be live. Read monsters only if needed.
function activeForce(rows, monsters) {
  const plasma = card => card?.alias === PLASMA;
  return rows.some(card => card?.code === D_FORCE && enabled(card))
    && (rows.some(plasma) || monsters().some(plasma));
}

// Imperial Order may leave a legal activation which cannot replace the draw.
// Resolve only a face-up offer at the player's own public address.
export function liveDrawSource(runtime, controller, zones, ref) {
  const read = publicEffectReader(runtime, controller, zones);
  if (!read) return true;
  const slot = (ref.location === 8 ? zones.spells : zones.monsters)[ref.sequence];
  const card = read(slot, ref.sequence, ref.location);
  return card?.code === ref.code && enabled(card);
}

export function nativeDrawCount(runtime, controller, zones, regular) {
  const read = publicEffectReader(runtime, controller, zones);
  if (!read) return regular;
  const rows = zones.spells.map((slot, index) => read(slot, index, 8));
  if (activeForce(rows, () => zones.monsters.map((slot, index) => read(slot, index, 4)))) return 0;
  const active = rows.filter(enabled);
  // Mystical Cards of Light needs another face-up copy. Only the
  // source of the draw effect has to be enabled (c48356796.drawcon).
  if (active.some(card => card.code === 17052477) // Guarded Treasure
    || (active.some(card => card.code === 48356796)
      && rows.filter(card => card?.alias === 48356796).length >= 2)) return 2;
  return regular;
}

export function nativeRemovalProtection(runtime, controller, zones, cardReader) {
  const read = publicEffectReader(runtime, controller, zones, true);
  if (!read) return null;
  const Q = runtime.constants.OcgQueryFlags;
  const monsters = zones.monsters.map((slot, index) => read(slot, index, 4));
  const active = zones.monsters.map((slot, index) => {
    const card = monsters[index];
    return enabled(card) ? runtime.turnEffects?.activeCode(card, controller, index) ?? card.code : null;
  }).filter(Boolean);
  const rows = zones.spells.map((slot, index) => read(slot, index, 8));
  const grave = active.includes(ULTIMATE_SPIRIT)
    || onlyProtectedMonsters(runtime, controller, zones, rows, Q);
  if (active.includes(KNIGHT)) return { grave, spells: true };

  const sets = active.map(code => protectedSets.get(code)).filter(Boolean);
  if (activeForce(rows, () => monsters)) {
    return { grave, spells: true };
  }
  if (runtime.removalProtection?.protectsEvilEye(controller)) sets.push(0x129);
  const fieldProtected = active.includes(ONARI);
  const castleProtected = active.includes(CARRIAGE);
  const columnProtected = rows[5]?.code === DEFENSE_ZONE && enabled(rows[5]);
  // Check each occupied slot. A protected Field may coexist with a free
  // Trap, or with another card protected by a different continuous effect.
  const spells = zones.spells.some(Boolean) && zones.spells.every((slot, index) => {
    if (!slot) return true;
    if (index === 5 && fieldProtected) return true;
    if (index < 5 && columnProtected && zones.monsters[index]) return true;
    const card = rows[index];
    if (!card) return false;
    if (castleProtected && card.alias === STROMBERG) return true;
    return sets.length > 0 && Boolean(cardReader?.(card.code)?.setcodes?.some(set => sets.includes(set & 0xfff)));
  });
  return { grave, spells };
}
