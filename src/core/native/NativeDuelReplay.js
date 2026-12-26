// The state itself is never deserialized. The pinned engine reconstructs
// every zone, chain, count and decision from its original inputs.
export const MAX_DUEL_RESPONSES = 2048;
export function encodeReplay(value) {
  return JSON.stringify(value, (_, item) => typeof item === 'bigint' ? String(item) + 'n' : item);
}

export function decodeReplay(text) {
  return JSON.parse(text, (_, value) => typeof value === 'string' && /^\d{1,20}n$/.test(value)
    ? BigInt(value.slice(0, -1)) : value);
}

// Detect accidental corruption and divergence, including differing prompts.
// This local checksum does not authenticate data from an untrusted author.
export function replayChecksum(text, prior = 2166136261) {
  let hash = prior;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export function replayRevision(resources) {
  const sources = resources.manifest?.sources;
  return ['ocgcore-38d04c9f', 'tcg-mr5-1', sources?.scripts?.commit, sources?.database?.commit].join('/');
}

const code = card => Number(card.id ?? card.code);
export const deckCodes = deck => deck.map(code);
export function verifyReplay(record, resources, startingPlayer, main, extra) {
  const equal = (a, b) => Array.isArray(a) && a.length === b.length && a.every((id, i) => id === b[i]);
  if (record.revision !== replayRevision(resources) || record.startingPlayer !== startingPlayer
    || !Array.isArray(record.seed) || record.seed.length !== 4
    || record.seed.some(word => typeof word !== 'bigint' || word < 0n || word > 0xffffffffffffffffn)
    || !Array.isArray(record.steps) || record.steps.length > MAX_DUEL_RESPONSES
    || !Number.isInteger(record.trace)
    || main.some((deck, i) => !equal(record.main?.[i], deckCodes(deck))
      || !equal(record.extra?.[i], deckCodes(extra[i]))
      || !Array.isArray(record.shuffled?.[i]) || !equal([...record.shuffled[i]].sort(), deckCodes(deck).sort()))) {
    throw new Error('Données du Duel incompatibles.');
  }
}

// Reorder only the cards that passed ordinary Deck validation, including
// the correct number of copies. No original metadata comes from storage.
export function orderedReplayMain(deck, order) {
  const remaining = [...deck];
  return order.map(id => remaining.splice(remaining.findIndex(card => code(card) === id), 1)[0]);
}
