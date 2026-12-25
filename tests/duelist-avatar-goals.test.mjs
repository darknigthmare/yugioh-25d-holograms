import assert from 'node:assert/strict';
import test from 'node:test';
import { DUELIST_AVATARS } from '../src/content/DuelistAvatarCatalog.js';
import { getDuelistAvatarGoals, getDuelistAvatarUnlockState, selectDuelistAvatar } from '../src/content/DuelistAvatarProgress.js';
import { SOLO_MISSIONS, createCampaignProgress } from '../src/content/SoloCampaign.js';
import { filterDuelistAvatars } from '../src/ui/DuelistAvatarPicker.js';

function campaign(count) {
  const progress = createCampaignProgress();
  for (const mission of SOLO_MISSIONS.slice(0, count)) {
    progress.missions[mission.id] = { attempts: 1, wins: 1, bestMedal: 3 };
  }
  return progress;
}

test('fresh collection offers the earliest unearned group in every track', () => {
  const goals = getDuelistAvatarGoals();
  assert.deepEqual(goals.map(({ type, current, target, avatarIds }) => [type, current, target, avatarIds.length]), [
    ['duels', 0, 3, 8], ['wins', 0, 1, 1], ['medals', 0, 3, 4], ['mission', 0, 1, 1]
  ]);
  assert.equal(goals[3].mission, SOLO_MISSIONS[0]);
  for (const goal of goals) {
    const result = filterDuelistAvatars({ status: 'goal-' + goal.type });
    assert.deepEqual(result.map(item => item.id), goal.avatarIds);
    for (const id of goal.avatarIds) assert.equal(selectDuelistAvatar(null, id).accepted, false);
  }
  assert.deepEqual(filterDuelistAvatars({ status: 'goal-duels', seriesId: 'dm', query: 'Tristan' }).map(item => item.id), ['tristan']);
  assert.deepEqual(filterDuelistAvatars({ status: 'goal-wins', query: 'xyz' }), []);
});

test('campaign goals keep real mission numbering across the two missions without avatar rewards', () => {
  for (const count of [8, 9, 10]) {
    const context = { campaignProgress: campaign(count) };
    const goal = getDuelistAvatarGoals(context).find(goal => goal.type === 'mission');
    assert.deepEqual([goal.current, goal.target, goal.mission.id, goal.avatarIds], [count, 11, 'measured-resistance', ['earth']]);
  }
  const partial = campaign(4);
  delete partial.missions[SOLO_MISSIONS[1].id];
  const goals = getDuelistAvatarGoals({ campaignProgress: partial });
  assert.equal(goals.find(item => item.type === 'mission').target, 2);
  assert.equal(goals.find(item => item.type === 'medals').current, 3);
});

test('imported unlocks survive statistic resets and disappear from upcoming goals', () => {
  const earnedAvatarIds = Object.freeze(['mokuba', 'syrus', 'solomon', 'rebecca']);
  const goals = getDuelistAvatarGoals({ earnedAvatarIds });
  assert.deepEqual(goals.map(goal => [goal.target, goal.avatarIds.length]), [[3, 7], [3, 5], [3, 3], [2, 2]]);
  assert.ok(goals.every(goal => goal.avatarIds.every(id => !earnedAvatarIds.includes(id))));
  const complete = { earnedAvatarIds: DUELIST_AVATARS.map(item => item.id) };
  assert.deepEqual(getDuelistAvatarGoals(complete), []);
  assert.deepEqual(filterDuelistAvatars({ status: 'goal-wins', context: complete }), []);
});

test('all 181 unlockable avatars appear at their true milestone, with no locked repeat and no fake win', () => {
  const offered = new Set();
  for (let n = 0; n <= 36; n++) {
    const context = { campaignProgress: campaign(Math.floor(n / 3)), statistics: { duels: n, wins: n } };
    for (const goal of getDuelistAvatarGoals(context)) {
      assert.ok(goal.target > goal.current);
      for (const id of goal.avatarIds) {
        offered.add(id);
        assert.equal(getDuelistAvatarUnlockState(id, context).unlocked, false);
      }
    }
  }
  assert.deepEqual(offered, new Set(DUELIST_AVATARS.filter(item => item.unlock.type !== 'starter').map(item => item.id)));
  const corrupt = { statistics: { duels: 2, wins: 100, losses: 2 } };
  assert.equal(getDuelistAvatarGoals(corrupt).find(item => item.type === 'wins').current, 0);
  const trap = Object.defineProperty({}, 'statistics', { get() { throw Error('getter'); } });
  assert.deepEqual(getDuelistAvatarGoals(trap), getDuelistAvatarGoals());
});
