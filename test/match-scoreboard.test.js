import assert from 'node:assert/strict';
import test from 'node:test';
import { MatchController } from '../src/ui/MatchController.js';

test('the HUD reads only public score data, independently of Deck and history size', () => {
  const match = new MatchController();
  assert.deepEqual(match.getScoreboard(), { status: 'idle', label: '', summary: '', next: '' });
  match.startMatch({ playerIds: ['opponent', 'player'], firstPlayerId: 'opponent' });
  const publicScore = match.engine.getScoreboard();
  assert.deepEqual(Object.keys(publicScore).sort(),
    ['doubleLoss', 'gameNumber', 'lastDuelDrawn', 'playerIds', 'scores', 'status', 'winnerId']);
  publicScore.playerIds.reverse();
  publicScore.scores.player = 2;
  assert.deepEqual(match.getViewModel().playerIds, ['opponent', 'player']);
  match.engine.getMatchState = () => assert.fail('A HUD refresh must not clone private Decks');
  assert.equal(match.getScoreboard().label, 'MATCH · DUEL 1\nVous 0-0 IA');
});

test('next-Duel display reflects the chooser, changed order, restored order and decisive point', () => {
  const match = new MatchController();
  match.startMatch();
  match.recordDuelResult('opponent');
  assert.deepEqual(match.getScoreboard(), {
    status: 'between_games', label: 'MATCH · DUEL 1\nVous 0-1 IA',
    summary: 'Vous 0-1 IA\nBalle de Match pour l’IA', next: 'Duel 2 · Choisissez qui commence'
  });
  match.chooseFirstPlayer('player', 'opponent');
  assert.equal(match.getScoreboard().next, 'Duel 2 · L’IA commence');
  match.chooseFirstPlayer('player', 'player');
  const restored = MatchController.deserialize(match.serialize());
  assert.equal(restored.getScoreboard().next, 'Duel 2 · Vous commencez');
  restored.prepareNextDuel();
  assert.equal(restored.getScoreboard().next, '');
  restored.recordDuelResult('player');
  assert.equal(restored.getScoreboard().next, 'Duel 3 · L’IA choisit qui commence');
  assert.match(restored.getScoreboard().summary, /^Vous 1-1 IA\nLa prochaine victoire/);
  restored.chooseFirstPlayer('opponent', 'opponent');
  restored.prepareNextDuel();
  restored.recordDuelResult('draw');
  assert.equal(restored.getScoreboard().next, 'Duel 4 · Nouveau tirage au sort');
  restored.recordRandomMethodWinner('player');
  assert.match(restored.getScoreboard().summary, /^Vous 1-1 IA\nDuel nul · La prochaine victoire/);
  assert.equal(restored.getScoreboard().next, 'Duel 4 · Choisissez qui commence');
  restored.chooseFirstPlayer('player', 'opponent');
  restored.prepareNextDuel();
  assert.equal(restored.getScoreboard().label, 'MATCH · DUEL 4\nVous 1-1 IA');
  restored.recordDuelResult('player');
  assert.deepEqual(restored.getScoreboard(), {
    status: 'complete', label: 'MATCH GAGNÉ\nVous 2-1 IA', summary: '', next: ''
  });
});

test('a drawn opening Duel gives neither side a Match point and Swiss expiry never implies a winner', () => {
  const match = new MatchController();
  match.startMatch({ tournamentPolicy: 'TCG_EU_SWISS' });
  match.recordDuelResult(null);
  assert.match(match.getScoreboard().summary, /^Vous 0-0 IA\nDuel nul · Deux victoires/);
  match.recordRandomMethodWinner('opponent');
  match.chooseFirstPlayer('opponent', 'player');
  match.prepareNextDuel();
  match.recordDuelResult('player');
  assert.match(match.getScoreboard().summary, /Balle de Match pour vous/);
  match.endMatchAtTime();
  assert.deepEqual(match.getScoreboard(), {
    status: 'complete', label: 'DOUBLE DÉFAITE\nVous 1-0 IA', summary: '', next: ''
  });
});

test('custom Match seats keep their labels instead of assuming the solo ordering', () => {
  const match = new MatchController();
  match.startMatch({ playerIds: ['a', 'b'], playerLabels: { a: 'Azur', b: 'Rose' } });
  match.recordDuelResult('a');
  assert.match(match.getScoreboard().summary, /^Azur 1-0 Rose\nBalle de Match pour Azur$/);
  assert.equal(match.getScoreboard().next, 'Duel 2 · Rose choisit qui commence');
  match.chooseFirstPlayer('b', 'a');
  assert.equal(match.getScoreboard().next, 'Duel 2 · Azur commence');
});
