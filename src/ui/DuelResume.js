import { decodeReplay, encodeReplay, MAX_DUEL_RESPONSES, replayChecksum } from '../core/native/NativeDuelReplay.js';
import { MatchController } from './MatchController.js';
import { TCGMatchClock } from './TCGMatchClock.js';

const MAX_SAVE = 512 * 1024;
const invalid = () => { throw new Error('Sauvegarde de Duel invalide ou incompatible.'); };

export function encodeDuelSave(state) {
  const body = encodeReplay({ ...state, version: 1 });
  const result = replayChecksum(body).toString(16) + ':' + body;
  if (result.length > MAX_SAVE) invalid();
  return result;
}

export function readDuelSave(text) {
  if (typeof text !== 'string' || text.length > MAX_SAVE) invalid();
  const separator = text.indexOf(':');
  const body = text.slice(separator + 1);
  if (separator < 1 || text.slice(0, separator) !== replayChecksum(body).toString(16)) invalid();
  const state = decodeReplay(body);
  const record = state?.record;
  const decks = (pair, min, max) => Array.isArray(pair) && pair.length === 2 &&
    pair.every(cards => Array.isArray(cards) && cards.length >= min && cards.length <= max &&
      cards.every(code => Number.isInteger(code) && code > 0 && code <= 999999999));
  if (state?.version !== 1 || !['strict', 'native'].includes(state.mode)
    || !['kaiba', 'joey', 'yugi', 'custom'].includes(state.deck)
    || !['easy', 'normal', 'hard'].includes(state.difficulty)
    || !Number.isSafeInteger(state.turn) || state.turn < 1 || !Number.isSafeInteger(state.startedAt)
    || state.startedAt < 1 || !Number.isSafeInteger(state.savedAt) || state.savedAt < 1
    || !['player', 'opponent'].includes(record?.startingPlayer)
    || !Array.isArray(record.steps) || record.steps.length > MAX_DUEL_RESPONSES
    || !decks(record.main, 40, 60) || !decks(record.extra, 0, 15) || !decks(record.shuffled, 40, 60)
    || (state.match !== null && (typeof state.match !== 'string' || state.mode !== 'strict'))
    || (state.clock !== null && !state.match)) invalid();
  return state;
}

export function resolveDuelSave(state, engineOptions) {
  const { record } = state;
  if (state.match !== null) {
    const controller = MatchController.deserialize(state.match, { engineOptions });
    const launch = controller.getDuelLaunchConfig();
    const timed = controller.getViewModel().tournamentPolicy === 'TCG_EU_SWISS';
    if (!launch || launch.formatId !== 'TCG_ADVANCED' || launch.firstPlayerId !== record.startingPlayer
      || !launch.decks.player || !launch.decks.opponent || timed !== Boolean(state.clock)) invalid();
    if (timed && new TCGMatchClock({ snapshot: state.clock }).sideLabel() !== null) invalid();
    return { controller, launch };
  }
  const resolve = code => engineOptions.resolveCard(code) || invalid();
  const decks = {};
  for (const [i, side] of ['player', 'opponent'].entries()) {
    decks[side] = { mainDeck: record.main[i].map(resolve), extraDeck: record.extra[i].map(resolve) };
  }
  return { controller: null, launch: null, decks };
}
