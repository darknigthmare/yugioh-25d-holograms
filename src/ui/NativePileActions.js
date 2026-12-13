// A pile's position is for presentation only. Commands retain the prompt's
// opaque action id, including procedures with multiple copies or effects.
const locations = { extra: 64, graveyard: 16, banished: 32 };
const names = { extra: 'Extra Deck', graveyard: 'Cimetière', banished: 'Cartes bannies' };
export const BROWSE_PILE = 'browse-current-pile';

export function nativePileActions(game, zoneType, cards, actions) {
  if (!Object.hasOwn(locations, zoneType) || typeof game?.activateNativeAction !== 'function'
    || game.currentTurn !== 'player' || !['main1', 'main2', 'battle'].includes(game.currentPhase)
    || game.isResolvingAction || game.isDiscarding || game.pendingSummon || game.pendingExtraSummon) return null;
  const player = game.controllerForSide('player');
  const boardRef = { side: 'player', zoneType };
  const legal = (actions?.nativeActions ?? []).filter(action => (
    action.nativeRef?.controller === player && ['SELECT_ACTIVATE', 'SELECT_SPECIAL_SUMMON'].includes(action.kind)
  ));
  const choices = [];
  const byUid = new Map();
  for (const action of legal) {
    if (action.nativeRef.location !== locations[zoneType] || !action.cardUid) continue;
    if (!byUid.has(action.cardUid)) byUid.set(action.cardUid, []);
    byUid.get(action.cardUid).push(action);
  }
  const pendulum = zoneType === 'extra' && actions?.canPendulumSummon && legal.find(action =>
    action.kind === 'SELECT_SPECIAL_SUMMON' && action.nativeRef.location === 8 && action.card?.isPendulumScale);
  if (!byUid.size && !pendulum) return null;
  const visible = cards.filter(card => card && !card.hidden && !card.private && !card.isHidden
    && card.controllerId === 'player' && card.uid);
  const totals = new Map();
  const copies = new Map();
  for (const card of visible) {
    const code = String(card.id);
    totals.set(code, (totals.get(code) ?? 0) + 1);
  }
  for (const card of visible) {
    const code = String(card.id);
    const count = (copies.get(code) ?? 0) + 1;
    copies.set(code, count);
    const duplicate = totals.get(code) > 1;
    const commands = byUid.get(card.uid);
    if (!commands) continue;
    commands.forEach((action, index) => {
      const label = [action.label, duplicate && 'Exemplaire ' + count,
        card.isFaceUpInExtraDeck && 'Face recto', commands.length > 1 && 'Option ' + (index + 1)]
        .filter(Boolean).join(' · ');
      choices.push({ value: action.id, label, artId: code, boardRef, printCard: card });
    });
  }
  // The Pendulum procedure is offered by a scale. It may include cards from
  // either the hand or face-up Extra Deck. Never pre-select a particular one.
  if (pendulum) choices.push({ value: pendulum.id, label: 'Choisir les monstres Pendule', boardRef });
  if (!choices.length) return null;
  return { type: 'native-pile-actions', side: 'player', title: names[zoneType],
    description: 'Choisissez une action disponible ou consultez toute la pile.',
    choices, required: false };
}
