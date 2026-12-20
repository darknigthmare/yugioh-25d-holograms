// Public, continuous effects that can leave a legal Shaddoll GY trigger
// with only friendly targets. This is a tactical pre-check. The target
// prompt and resolution still come exclusively from the native core.
const KNIGHT = 41721210, ULTIMATE_SPIRIT = 89604813, D_FORCE = 6186304, PLASMA = 83965310;
const protectedSets = new Map([
  [27784944, 0x109], // The Weather Painter Aurora
  [54358015, 0x7b],  // Galaxy Stealth Dragon
  [23965033, 0x4]    // Amazoness Augusta
]);
// STATUS_* from the pinned constant.lua.
const DISABLED = 0x1, EFFECT_ENABLED = 0x400, FORBIDDEN = 0x4000000;
const enabled = card => Boolean(card?.status & EFFECT_ENABLED) && !(card.status & (DISABLED | FORBIDDEN));
const faceUp = slot => slot?.position === 1 || slot?.position === 4 || slot?.position === 5;

export function nativeRemovalProtection(runtime, controller, zones, cardReader) {
  const Q = runtime?.constants?.OcgQueryFlags;
  if (!Q?.STATUS || !Q.CODE || !Q.POSITION || !Q.ALIAS || typeof runtime.queryCard !== 'function'
    || !Array.isArray(zones?.monsters) || !Array.isArray(zones.spells)) return null;
  const flags = Q.CODE | Q.POSITION | Q.STATUS | Q.ALIAS;
  // Never query an entire opposing zone. Set cards count as occupied,
  // but cannot be identified, even to decide archetype membership.
  function read(slot, sequence, location) {
    if (!faceUp(slot)) return null;
    const card = runtime.queryCard({ controller, location, sequence, flags });
    return card?.isPublic && faceUp(card) ? card : null;
  }
  const monsters = zones.monsters.map((slot, index) => read(slot, index, 4)).filter(Boolean);
  const active = monsters.filter(enabled);
  const grave = active.some(card => card.code === ULTIMATE_SPIRIT);
  if (active.some(card => card.code === KNIGHT)) return { grave, spells: true };

  const sets = active.map(card => protectedSets.get(card.code)).filter(Boolean);
  // D - Force requires a face-up Plasma by current name. A negated
  // Plasma still satisfies that condition. D - Force itself must be live.
  const plasma = card => card?.alias === PLASMA;
  const rows = zones.spells.map((slot, index) => read(slot, index, 8));
  if (rows.some(card => card?.code === D_FORCE && enabled(card)) && [...monsters, ...rows].some(plasma)) {
    return { grave, spells: true };
  }
  const spells = sets.length > 0 && zones.spells.some(Boolean) && zones.spells.every((slot, index) => {
    if (!slot) return true;
    const card = rows[index];
    return card && cardReader?.(card.code)?.setcodes?.some(set => sets.includes(set & 0xfff));
  });
  return { grave, spells };
}
