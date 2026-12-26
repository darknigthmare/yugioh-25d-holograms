// Canonical and alternate public sources. No target identities are needed.
export const MASS_PROFILES = Object.freeze({
  17655904: 'burst-stream', 2314238: 'dark-magic-attack', 49702428: 'burning-attack', 75190122: 'burning-magic',
  69162969: 'lightning-vortex', 38411870: 'needle-ceiling', 1224927: 'catastrophe', 18591904: 'final-destiny',
  12580477: 'raigeki', 12580478: 'raigeki', 53129443: 'dark-hole',
  18144506: 'feather-duster', 18144507: 'feather-duster', 18144508: 'feather-duster',
  14532163: 'lightning-storm', 14532164: 'lightning-storm', 19613556: 'heavy-storm',
  44095762: 'mirror-force', 53582587: 'torrential-tribute'
});

// These Spells and Traps have a known public group destination. The native
// translator must still confirm each departure, including any redirections.
const moves = {
  42703248:['trunade','hand'], 64697431:['hey-trunade','hand'],
  5650082:['storming-mirror','hand'], 81665333:['retreat','hand'],
  20522190:['dark-mirror','banished'], 18895832:['system-down','banished','both'],
  63193536:['over-capacity','banished'], 15155568:['sword-flash','banished'],
  5758500:['soul-release','banished','graveyard'], 95472621:['big-burn','banished','graveyard'],
  81172176:['fiend-comedian','banished','graveyard'], 81172177:['fiend-comedian','banished','graveyard'],
  47475363:['drowning-mirror','deck'], 48216773:['escape-device','deck'],
  67169062:['pot-avarice','deck','graveyard'], 98954106:['jar-avarice','deck','graveyard'],
  46652477:['transmigration','deck','graveyard'], 51790181:['benevolence','deck','graveyard'],
  21840375:['hidden-spellbook','deck','graveyard']
};
export const MOVE_PROFILES = Object.freeze(Object.fromEntries(
  Object.entries(moves).map(([id,[profile]]) => [id,profile])));
export const moveDestination = id => Object.hasOwn(moves,id) ? moves[id][1] : null;
export function acceptsMoveOrigin(id,zoneType) {
  if (!Object.hasOwn(moves,id)) return false;
  const source = moves[id][2] ?? 'field';
  return source === 'both' || source === (zoneType === 'graveyard' ? 'graveyard' : 'field');
}
