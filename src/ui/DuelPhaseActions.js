// The strict game's current OCG prompt owns phase permissions. Only the
// sandbox needs to infer permissions from the ordinary turn sequence.
export function duelPhaseActions(game, actions = game?.getAvailableActions?.('player'), blocked = false) {
  const phase = game?.currentPhase;
  const native = typeof game?.activateNativeAction === 'function';
  const ready = !blocked && game?.currentTurn === 'player'
    && !game._duelEnded && !game.winner && !game.nativeError
    && !game.isResolvingAction && !game.isDiscarding
    && !game.pendingSummon && !game.pendingExtraSummon;
  const idle = ready && (!game.chain?.chainStatus || game.chain.chainStatus === 'idle');
  const battle = native ? ready && !!actions?.canBattlePhase
    : idle && phase === 'main1' && game.turnCount > 1;
  const main2 = native ? ready && !!actions?.canMainPhase2 : idle && phase === 'battle';
  const end = native ? ready && !!actions?.canEndPhase
    : idle && ['main1', 'battle', 'main2'].includes(phase);
  const next = battle ? 'battle' : main2 ? 'main2' : phase === 'main2' && end ? 'end' : null;
  return { battle, main2, end, next };
}

export function requestDuelPhase(game, command, blocked = false) {
  if (blocked || !game) return false;
  const legal = duelPhaseActions(game);
  const target = command === 'next' ? legal.next : command;
  if (!['battle', 'main2', 'end'].includes(target) || !legal[target]) return false;
  return game.changePhase(target);
}
