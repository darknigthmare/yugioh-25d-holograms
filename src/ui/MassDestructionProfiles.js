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
export const MOVE_PROFILES = Object.freeze({
  42703248:'trunade', 64697431:'hey-trunade', 5650082:'storming-mirror', 81665333:'retreat',
  20522190:'dark-mirror', 18895832:'system-down', 63193536:'over-capacity', 15155568:'sword-flash'
});
export const moveDestination = id => !Object.hasOwn(MOVE_PROFILES,id) ? null
  : [42703248,64697431,5650082,81665333].includes(Number(id)) ? 'hand' : 'banished';
