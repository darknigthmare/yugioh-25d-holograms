import archive from '../../docs/audits/artifacts/token-game-references-v49.json' with { type: 'json' };

// Secondary views only: game-specific pictures never become native Token faces.
export const TOKEN_GAME_REFERENCES = Object.freeze(Object.fromEntries(archive.entries.flatMap(row =>
  row.nativeCodes.map(code => [String(code), Object.freeze({...row, nativeCodes:Object.freeze(row.nativeCodes)})]))));
