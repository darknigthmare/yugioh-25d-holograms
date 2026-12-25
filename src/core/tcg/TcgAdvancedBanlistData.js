import snapshot from './TcgAdvanced20261019.json' with { type: 'json' };

// The October table and the archived September table use the same CDB.
// Keep the original identity aliases for both, including alternate artwork.
export { TCG_DECK_COPY_ALIASES } from './TcgSeptember2026.js';
export const TCG_ADVANCED_BANLIST_METADATA = Object.freeze(snapshot.metadata);
export const CURRENT_TCG_BANLIST_ID = TCG_ADVANCED_BANLIST_METADATA.id;
export const TCG_ADVANCED_BANLIST_ENTRIES = Object.freeze(snapshot.entries.map(
  entry => Object.freeze({ ...entry, codes: Object.freeze(entry.codes) })
));
