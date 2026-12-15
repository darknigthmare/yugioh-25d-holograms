// The sandbox pauses its End Phase with isDiscarding. The native core
// supplies its own SELECT_CARD prompt and owns both limits and responses.
export function handLimitExcess(game) {
  const limit = game?.turn?.handLimit;
  if (!game?.isDiscarding || game.currentTurn !== 'player' || game.currentPhase !== 'end'
    || game._duelEnded || game.winner || typeof game.activateNativeAction === 'function'
    || !Number.isSafeInteger(limit) || limit < 0) return 0;
  return Math.max(0, game.playerHand.length - limit);
}

// Each discard synchronously triggers another render, including the ones
// before the last pick. Keep a single prompt throughout the entire batch.
const pending = new WeakSet();

export async function requestHandLimitDiscard(game, decide, isCurrent) {
  const count = handLimitExcess(game);
  if (!count || pending.has(game)) return false;
  const cards = new Map(game.playerHand.map(card => [String(card.uid), card]));
  if (cards.size !== game.playerHand.length) return false;
  pending.add(game);
  try {
    const selected = await decide({
      side: 'player', type: 'hand-limit', required: true, multiple: true, discard: true,
      minimum: count, maximum: count, title: 'CARTES À DÉFAUSSER', confirmLabel: 'DÉFAUSSER',
      description: `Fin de tour · Gardez ${game.turn.handLimit} carte${game.turn.handLimit > 1 ? 's' : ''} en main.`,
      candidates: game.playerHand.map(({ uid, name }, index) => ({
        uid: String(uid), name, label: `${name} — Votre main · Carte ${index + 1}`
      }))
    });
    // Validate all copies before removing any. The sandbox API takes a real
    // uid, not the printed card number or a position in the shrinking hand.
    if (!isCurrent() || handLimitExcess(game) !== count || !Array.isArray(selected)
      || selected.length !== count || new Set(selected).size !== count
      || game.playerHand.length !== cards.size
      || !game.playerHand.every(card => cards.get(String(card.uid)) === card)
      || !selected.every(uid => cards.has(uid))) return false;
    for (const uid of selected) {
      if (!isCurrent() || !handLimitExcess(game) || !game.discardCard(cards.get(uid).uid)) return false;
    }
    return true;
  } finally {
    pending.delete(game);
  }
}
