import { validDecisionCheckpoint } from '../core/native/NativeDecisionCheckpoint.js';
import { nativeDecisionKind } from '../core/native/NativeDuelDecisions.js';
import { decodeReplay, encodeReplay, MAX_DUEL_RESPONSES, replayChecksum, replayMatchesLists } from '../core/native/NativeDuelReplay.js';
import { playableMission, canPlay, validStake } from '../content/StarCircuit.js';
import { getMission, getMissionStatus } from '../content/SoloCampaign.js';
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
    || (record.priority !== undefined && (!Number.isInteger(record.priority) || record.priority < 1
      || record.priority > 255 || record.confirmed !== undefined || state.selection != null))
    || !validDecisionCheckpoint(record) || ((record.confirmed !== undefined || record.transition) && state.selection != null)
    || !decks(record.main, 40, 60) || !decks(record.extra, 0, 15) || !decks(record.shuffled, 40, 60)
    || (state.match !== null && (typeof state.match !== 'string' || state.mode !== 'strict'))
    || (state.clock !== null && !state.match)) invalid();
  if (state.campaign != null) {
    const mission = playableMission(state.campaign.id);
    const {stake,round,revision}=state.campaign;
    if (mission?.venue ? !validStake(mission,stake) || !Number.isSafeInteger(round) || round<0
      || !Number.isInteger(revision) || revision<0 || revision>0xffffffff
      : stake!==undefined || round!==undefined || revision!==undefined) invalid();
    if (!mission || state.mode !== 'strict' || state.match !== null
      || (mission.venue?.riding?.version?record.riding?.format!=='riding-anime-'+mission.venue.riding.version:record.riding!==undefined)
      || state.difficulty !== mission.aiDifficulty || record.startingPlayer !== mission.firstPlayerId
      || !replayMatchesLists(record, [mission.playerDeck, mission.opponentDeck],
        [mission.playerExtraDeck, mission.opponentExtraDeck])
      || typeof state.campaign.resultId !== 'string' || !/^[a-zA-Z0-9._:-]{1,128}$/.test(state.campaign.resultId)) invalid();
  }
  return state;
}

// The menu can open before the catalogue has loaded. Only use validated
// public numbers here and never the saved labels, drafts or card lists.
export function resumeMatchLabel(match) {
  const { status, games, gameNumber, scores } = JSON.parse(match)?.engine?.state ?? {};
  if (status !== 'active' || !Array.isArray(games) || gameNumber !== games.length + 1
    || ![0, 1].includes(scores?.player) || ![0, 1].includes(scores?.opponent)
    || scores.player + scores.opponent > games.length) return 'Match TCG';
  return `Match TCG · Duel ${gameNumber} · Vous ${scores.player}-${scores.opponent} IA`;
}

const decisionLabels = {
  banish:'bannissement', show:'carte à montrer', discard:'défausse', tribute:'Sacrifice', detach:'détachement', target:'cible',
  SELECT_EFFECTYN:'activation de l’effet', SELECT_YESNO:'réponse', SELECT_OPTION:'option',
  SELECT_CARD:'sélection de cartes', SELECT_UNSELECT_CARD:'sélection de cartes',
  SELECT_CHAIN:'réponse à la Chaîne', SELECT_PLACE:'zone', SELECT_DISFIELD:'zone',
  SELECT_POSITION:'position', SELECT_COUNTER:'compteurs', SELECT_SUM:'sélection de cartes',
  SORT_CARD:'ordre des cartes', SORT_CHAIN:'ordre des effets',
  ROCK_PAPER_SCISSORS:'pierre, feuille, ciseaux', ANNOUNCE_RACE:'Type', ANNOUNCE_ATTRIB:'Attribut',
  ANNOUNCE_CARD:'annonce de carte', ANNOUNCE_NUMBER:'nombre'
};

// Only public Chain progress and generic choices. Never echo a stored hint,
// value, position, card name or opponent action in the start screen.
export function resumeCheckpointLabel({record,selection}) {
  if (record.transition) {
    const {chain,link,stage} = record.transition;
    const label = 'Chaîne ' + chain;
    if (stage === 'start') return label + ' · Début de Chaîne';
    if (stage === 'end') return label + ' · Chaîne terminée';
    const detail = {detach:'détachement',send:'envoi au Cimetière',banish:'bannissement',discard:'défausse',lp:'paiement de LP'}[record.transition.cost];
    const action = {costReturn:'Retour sur le Terrain après bannissement en coût',shown:'Carte montrée',solving:'en résolution',resolved:'résolu',negated:'activation annulée',disabled:'effet annulé',
      counter:'Compteurs retirés', counterEnd:'Activation enregistrée après retrait de compteurs',
      payment:'Paiement du coût · étape ' + record.transition.payments + (detail ? ' · ' + detail : ''),
      paid:'Coût payé · activation enregistrée'};
    return label + ' · Maillon ' + link + ' · ' + action[stage];
  }
  if (record.priority) return 'Priorité au Maillon ' + record.priority;
  const {confirmed,pending,decision} = record;
  if (!decision) return confirmed ? 'Choix confirmé' : selection ? 'Sélection à terminer' : '';
  const status = confirmed ? 'Choix confirmé' : selection ? 'Sélection à terminer' : 'Choix en attente';
  const kind = nativeDecisionKind({type:confirmed ?? pending});
  const label = decision.side === 'opponent' ? 'adversaire'
    : decisionLabels[decision.action] || decisionLabels[kind];
  const link = decision.link ? 'Maillon ' + decision.link + (decision.resolving ? ' en résolution' : '') : '';
  return [link,status,label].filter(Boolean).join(' · ');
}

export function resolveDuelSave(state, engineOptions, progress, circuit) {
  const { record } = state;
  if (state.campaign) {
    const { id, resultId } = state.campaign;
    const mission = playableMission(id);
    if (mission?.venue) {
      if (!canPlay(circuit,mission,state.campaign)) invalid();
      return { controller:null, launch:null, mission };
    }
    if (!Array.isArray(progress?.processedResultIds) || !getMissionStatus(progress, id)?.unlocked
      || progress.processedResultIds.includes(resultId)) invalid();
    // initGameInstance rebuilds the exact decks from the mission definition.
    // The core verifies every identifier, order, shuffle and choice on replay.
    return { controller: null, launch: null, mission: getMission(id) };
  }
  if (state.match !== null) {
    const controller = MatchController.deserialize(state.match, { engineOptions });
    const launch = controller.getDuelLaunchConfig();
    const timed = controller.getViewModel().tournamentPolicy === 'TCG_EU_SWISS';
    if (!launch || launch.formatId !== 'TCG_ADVANCED' || launch.firstPlayerId !== record.startingPlayer
      || !launch.decks.player || !launch.decks.opponent || timed !== Boolean(state.clock)) invalid();
    const seats = [launch.decks.player, launch.decks.opponent];
    if (!replayMatchesLists(record, seats.map(deck => deck.mainDeck), seats.map(deck => deck.extraDeck))) invalid();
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

// A selection is not a response. Keep only the indices offered by one
// verified prompt, never pictures, labels, wire references or hand slots.
const partialKinds = new Set(['SELECT_CARD', 'SELECT_SUM', 'SELECT_TRIBUTE', 'SELECT_PLACE', 'SELECT_DISFIELD']);
export function partialSelection(record, request, values) {
  if (!record || !request?.multiple || request.side !== 'player'
    || !Array.isArray(values) || !values.length || values.length > 255
    || !Array.isArray(request.candidates) || values.length > (request.maximum ?? request.candidates.length)) return null;
  const kind = request.nativeKind;
  if (request.boardSequence === 'order' && ['SORT_CARD','SORT_CHAIN'].includes(kind)) {
    if (request.sort?.index !== 0 || request.sort.total !== request.candidates.length || request.sort.total > 128
      || new Set(values).size !== values.length) return null;
    for (const n of values) if (!Number.isInteger(n) || n < 0 || n >= request.sort.total
      || !request.candidates.some(item => item.value === n)) return null;
    return { trace:record.trace, kind, values:[...values] };
  }
  if (request.boardSequence === 'counters' && kind === 'SELECT_COUNTER') {
    if (request.counter?.index !== 0 || values.length !== request.candidates.length) return null;
    let total = 0;
    for (const [i,n] of values.entries()) {
      if (!Number.isInteger(n) || n < 0 || n > request.candidates[i].count) return null;
      total += n;
    }
    return total > 0 && total <= request.counter.total ? { trace:record.trace, kind, values:[...values] } : null;
  }
  if (!partialKinds.has(kind)) return null;
  const accepted = [];
  for (const value of values) {
    if (typeof value !== 'string' || !/^(?:0|[1-9]\d{0,2})$/.test(value) || accepted.includes(value)
      || !request.candidates.some(card => card.uid === value)
      || (request.canAddToSelection && !request.canAddToSelection(accepted, value))) return null;
    accepted.push(value);
  }
  return { trace: record.trace, kind: request.nativeKind, values: accepted };
}

export function restoredSelection(record, request, saved) {
  if (!saved || saved.kind !== request.nativeKind || saved.trace !== record?.trace) return [];
  return partialSelection(record, request, saved.values)?.values ?? [];
}

// Buffer only public messages. Publish after the engine has verified the
// complete transcript. Rebuild mission objectives using the same tracker
// as live play, without persisting user-editable counts or achievement flags.
export function replayHistory(tracker, limit, journal = null) {
  const logs = [{ message: 'Le duel commence !', type: 'duel-start' }];
  const chain = [];
  let locks = null;
  return {
    observe(state, messages) {
      tracker?.observeState(state);
      journal?.observe(state.turnCount, messages);
      for (const { events, logs: entries } of messages) {
        for (const event of events) {
          if (event.private || event.type === 'inspect') continue;
          tracker?.recordAnimation(event);
          if (event.type === 'field-disabled') locks = event;
          if (event.type === 'chain-pop' && event.linkNumber === 1) chain.length = 0;
          if (['chain-pop', 'chain-end', 'chain-negated', 'chain-resolve', 'target'].includes(event.type)
            || (chain.length && ['swap', 'move'].includes(event.type) && chain.at(-1).type !== 'chain-end')) {
            chain.push(event);
          }
        }
        logs.push(...entries);
        if (logs.length > limit) logs.splice(0, logs.length - limit);
      }
    },
    publish(addLog, board, controller) {
      journal?.publish();
      journal = null;
      for (const { message, type } of logs) addLog(message, type);
      if (locks) board.handle(locks, controller);
      for (const event of chain) board.handle(event, controller);
      logs.length = chain.length = 0;
      locks = null;
    }
  };
}
