import assert from 'node:assert/strict';
import test from 'node:test';
import {
  islands, radius, bridges, posts, archives, beacon, destinations, endings,
  distance, approach, landAt, walkable, step, routeTo, nextPost, travelState
} from '../src/content/BeaconStory.js';
import {
  SOLO_CHAPTERS, SOLO_MISSIONS, createCampaignProgress, getMissionStatus, recordMissionResult
} from '../src/content/SoloCampaign.js';

test('each island has its four actual missions, a readable archive and room to interact', () => {
  assert.equal(islands.length, 3);
  assert.equal(archives.length, islands.length);
  assert.deepEqual(posts.map(post => post.mission), SOLO_MISSIONS);
  assert.equal(destinations.length, 16);
  assert.equal(new Set(destinations.map(d => d.id)).size, destinations.length);
  for (const [region, chapter] of SOLO_CHAPTERS.entries()) {
    const local = posts.filter(post => post.region === region);
    assert.equal(local.length, 4);
    for (const post of local) {
      assert.equal(post.mission.chapterId, chapter.id);
      assert.equal(post.id, post.mission.id);
      assert.equal(post.title, post.mission.opponentName);
      assert.equal(post.lines.length, 3);
      assert.ok(post.lines.every(line => line.trim()));
    }
    assert.equal(archives[region].region, region);
    assert.ok(archives[region].text.trim());
  }
  for (const destination of destinations) {
    assert.equal(landAt(destination), destination.region);
    assert.equal(walkable(destination), false);
    assert.equal(walkable(approach(destination)), true);
    assert.equal(landAt(approach(destination)), destination.region);
  }
});

test('manual walking slides along a bank and cannot enter posts, pillars or water', () => {
  const edge = { x: radius - .05, z: 0 };
  assert.deepEqual(step(edge, .1, .1), { x: edge.x, z: .1 });
  assert.deepEqual(step(edge, .1, 0), edge);
  assert.deepEqual(step(edge, 0, 0), edge);
  const post = posts[0];
  const near = { x: post.x, z: post.z + .9 };
  assert.equal(walkable(near), true);
  assert.deepEqual(step(near, 0, -.2), near);
  for (const island of islands) for (const sign of [-1, 1]) {
    assert.equal(walkable({ x: island.x + sign * 3.95, z: island.z }), false);
  }
  assert.equal(bridges.length, 3);
  for (const bridge of bridges) {
    assert.equal(landAt(bridge), -1);
    assert.equal(walkable(bridge), true);
    const { x, z, angle } = bridge;
    assert.equal(walkable({ x: x + 3 * Math.cos(angle), z: z - 3 * Math.sin(angle) }), false);
  }
});

test('all 272 guided journeys from spawn and interaction points stay on dry paths between waypoints', () => {
  const starts = [travelState(null).spot, ...destinations.map(approach)];
  for (const start of starts) for (const target of destinations) {
    const route = routeTo(start, target);
    assert.deepEqual(route.at(-1), approach(target), target.id);
    let p = start;
    for (const q of route) {
      assert.ok(walkable(q), target.id);
      // The same points can lie on different surfaces on either side of a gap.
      const slices = Math.ceil(distance(p, q) / .1);
      for (let i = 1; i < slices; i++) {
        const point = { x: p.x + (q.x - p.x) * i / slices, z: p.z + (q.z - p.z) * i / slices };
        assert.ok(walkable(point), target.id + ' ' + JSON.stringify(point));
      }
      p = q;
    }
  }
});

test('the travel notebook restores valid bridge positions and known discoveries only', () => {
  const progress = createCampaignProgress();
  const fresh = travelState(null, progress);
  assert.ok(walkable(fresh.spot));
  assert.equal(landAt(fresh.spot), 0);
  assert.deepEqual(fresh.found, []);
  assert.equal(fresh.intro, false);
  const { x, z } = bridges[1];
  const raw = { version: 1, intro: true, found: [archives[2].id, 'invalid', archives[2].id, archives[0].id],
    spot: { x, z, y: 30 }, missions: { [posts[0].id]: { bestMedal: 3 } }, ending: 'tide' };
  const clean = travelState(raw, progress);
  assert.deepEqual(clean, { version: 1, intro: true, found: [archives[0].id, archives[2].id], spot: { x, z }, ending: null });
  assert.deepEqual(travelState(JSON.parse(JSON.stringify(clean)), progress), clean);
  assert.deepEqual(travelState({ ...raw, version: 2 }, progress), fresh);
  assert.deepEqual(travelState({ version: 1, intro: 'true', found: archives[0].id }, progress), fresh);
  for (const spot of [null, { x: Infinity, z }, { x, z: NaN }, { x: '0', z: 5 }, { x: 100, z: 100 }, ...destinations]) {
    assert.deepEqual(travelState({ ...raw, spot }, progress).spot, fresh.spot);
  }
  assert.deepEqual(progress, createCampaignProgress());
});

test('only twelve campaign wins open the beacon, and only a complete archive permits the second ending', () => {
  let progress = createCampaignProgress();
  const found = archives.map(a => a.id);
  const state = (ending, items = found) => travelState({ version: 1, found: items, ending }, progress);
  assert.equal(recordMissionResult(progress, posts[1].id, 'player', { resultId: 'locked' }).accepted, false);
  for (const post of posts) {
    assert.equal(nextPost(progress), post);
    assert.ok(getMissionStatus(progress, post.id).unlocked);
    for (const outcome of ['opponent', 'draw']) {
      const result = recordMissionResult(progress, post.id, outcome, { resultId: outcome + post.id });
      assert.ok(result.accepted);
      progress = result.progress;
      assert.equal(nextPost(progress), post);
    }
    assert.equal(state('dawn').ending, null);
    assert.equal(state('tide').ending, null);
    const win = recordMissionResult(progress, post.id, 'player', { resultId: 'win-' + post.id });
    assert.ok(win.accepted && win.completed);
    progress = win.progress;
  }
  assert.equal(nextPost(progress), beacon);
  assert.equal(state('dawn', []).ending, 'dawn');
  assert.equal(state('tide', [found[0], found[1], found[1]]).ending, null);
  assert.equal(state('tide').ending, 'tide');
  assert.equal(state('unknown').ending, null);
  assert.notDeepEqual(endings.dawn, endings.tide);
  assert.equal(travelState(state('tide'), createCampaignProgress()).ending, null);
});
