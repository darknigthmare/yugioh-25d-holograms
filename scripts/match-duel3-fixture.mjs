import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { STARTER_CARDS, EXTRA_DECK_CARDS } from '../src/cards.js';
import { MatchController } from '../src/ui/MatchController.js';
import { TCGMatchClock } from '../src/ui/TCGMatchClock.js';

// Generate a legal checkpoint with the production serializers. The first
// two results are fixtures, never reported as Duels played by the browser.
export function duelThreeSave({ draw = false, now = Date.now() } = {}) {
  const main = STARTER_CARDS.filter(c => c.type === 'Normal Monster');
  const extra = id => EXTRA_DECK_CARDS.find(c => String(c.id) === id);
  const deck = {
    mainDeck: main.slice(0, 20).flatMap(c => [c, c]),
    extraDeck: [extra('44508094')],
    sideDeck: [STARTER_CARDS.find(c => String(c.id) === '2084239'), extra('77637979')]
  };
  const exchange = (before, section, index, sideIndex) => {
    const after = structuredClone(before);
    [after[section][index], after.sideDeck[sideIndex]] = [after.sideDeck[sideIndex], after[section][index]];
    return after;
  };
  const controller = new MatchController();
  controller.startMatch({ decks: { player: deck, opponent: deck }, tournamentPolicy: 'TCG_EU_SWISS' });
  controller.recordDuelResult('opponent');
  controller.chooseFirstPlayer('player', 'opponent');
  const second = exchange(deck, 'mainDeck', 0, 0);
  assert.ok(controller.prepareNextDuel({ player: second }).valid);
  controller.recordDuelResult(draw ? 'draw' : 'player');
  if (draw) controller.recordRandomMethodWinner('player');
  controller.chooseFirstPlayer(draw ? 'player' : 'opponent', 'player');
  const third = exchange(second, 'extraDeck', 0, 1);
  // A non-default AI choice makes accidental recomputation observable.
  const opponent = exchange(deck, 'mainDeck', 4, 0);
  assert.ok(controller.stageSideDeck('player', third).valid);
  assert.ok(controller.stageSideDeck('opponent', opponent).valid);
  let wall = now - 15 * 60_000;
  const clock = new TCGMatchClock({ wallNow: () => wall, monotonicNow: () => wall });
  wall = now - 40_000;
  clock.beginSiding();
  wall = now;
  return {
    version: 1, controller: controller.serialize(), selectedDeckId: 'custom',
    aiDifficulty: 'hard', clock: clock.serialize(), savedAt: now
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(duelThreeSave({ draw: process.argv.includes('--draw') })));
}
