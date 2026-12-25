import test from 'node:test';
import assert from 'node:assert/strict';
import { DUELIST_AVATARS, DUELIST_SERIES, getDuelistAvatar } from '../src/content/DuelistAvatarCatalog.js';
import { getDuelistAvatarUnlockState } from '../src/content/DuelistAvatarProgress.js';
import { DuelistAvatarPicker, DUELIST_AVATAR_PAGE_SIZE, filterDuelistAvatars, normalizeDuelistAvatarSearch } from '../src/ui/DuelistAvatarPicker.js';
import { renderDuelistAvatarPortrait } from '../src/ui/DuelistAvatarPortrait.js';

test('human silhouette markup is complete, deterministic and contains no active or external content', () => {
  for (const avatar of DUELIST_AVATARS) {
    const svg = renderDuelistAvatarPortrait(avatar);
    assert.match(svg, /^<svg\s/);
    assert.match(svg, /viewBox="0 0 240 288"/);
    assert.match(svg, /<path\s/);
    assert.match(svg, /role="img" aria-label="/);
    assert.match(svg, /<\/svg>$/);
    assert.doesNotMatch(svg, /<(?:script|foreignObject|image|use)\b|\son\w+\s*=|\shref\s*=|\bNaN\b|\bundefined\b|javascript:/i);
    assert.equal(renderDuelistAvatarPortrait(avatar), svg);
    assert.match(renderDuelistAvatarPortrait(avatar, { decorative: true }), /aria-hidden="true" focusable="false"/);
  }
});

test('saved avatar metadata cannot replace the canonical portrait or introduce markup', () => {
  assert.equal(renderDuelistAvatarPortrait({
    id: 'yugi',
    name: '<script>stolen()</script>',
    visual: { hairColor: '" onload="stolen()', accessory: '<image href="javascript:stolen()">' }
  }), renderDuelistAvatarPortrait('yugi'));
  const svg = renderDuelistAvatarPortrait('yugi', {
    label: '<img src=x onerror="stolen()">', className: 'x" onload="stolen()'
  });
  assert.match(svg, /&lt;img src=x onerror=&quot;stolen\(\)&quot;&gt;/);
  assert.doesNotMatch(svg, /<img|\sonload="stolen|\sonerror="stolen/);
});

test('emblematic protagonists have different visible silhouettes across the eight series', () => {
  const portraits = DUELIST_SERIES.map(series => {
    const avatar = DUELIST_AVATARS.find(entry => entry.seriesId === series.id && entry.unlock.type === 'starter');
    assert.ok(avatar, `${series.id} has an available protagonist`);
    return renderDuelistAvatarPortrait(avatar, { decorative: true })
      .replace(/data-avatar-portrait="[^"]+"/, '');
  });
  assert.equal(new Set(portraits).size, DUELIST_SERIES.length);
  assert.notEqual(renderDuelistAvatarPortrait('yugi'), renderDuelistAvatarPortrait('kaiba'));
});

test('search ignores accents and includes the original names and localized aliases', () => {
  assert.equal(normalizeDuelistAvatarSearch('  NÉOS À é  '), 'neos a e');
  for (const id of ['yugi', 'kaiba', 'joey', 'jaden', 'yusei', 'yuma', 'yuya', 'playmaker', 'yuga', 'yudias']) {
    const avatar = getDuelistAvatar(id);
    assert.ok(avatar);
    for (const alias of [avatar.name, ...(avatar.aliases || [])]) {
      assert.ok(filterDuelistAvatars({ query: alias.toUpperCase() }).some(entry => entry.id === id), `${id}: ${alias}`);
    }
  }
  assert.equal(filterDuelistAvatars({ query: '<script>not-a-duellist</script>' }).length, 0);
});

test('series and availability filters partition the actual unlock state', () => {
  const context = { statistics: { duels: 12, wins: 3, losses: 8, draws: 1 }, campaignProgress: { missions: {} }, earnedAvatarIds: [] };
  const available = filterDuelistAvatars({ status: 'available', context });
  const locked = filterDuelistAvatars({ status: 'locked', context });
  assert.equal(available.length + locked.length, DUELIST_AVATARS.length);
  assert.ok(available.length > 0 && locked.length > 0);
  assert.ok(available.every(avatar => getDuelistAvatarUnlockState(avatar, context).unlocked));
  assert.ok(locked.every(avatar => !getDuelistAvatarUnlockState(avatar, context).unlocked));
  for (const series of DUELIST_SERIES) {
    const entries = filterDuelistAvatars({ seriesId: series.id, context });
    assert.ok(entries.length > 0);
    assert.ok(entries.every(avatar => avatar.seriesId === series.id));
  }
});

function profileNodes() {
  const nodes = new Map();
  return {
    dataset: {},
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    replaceChildren() { this.innerHTML = ''; },
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, profileNodes());
      return nodes.get(selector);
    }
  };
}

test('the live picker uses only catalogue names, series, initials and unlock conditions for every profile', () => {
  const rootElement = profileNodes();
  const dialogElement = profileNodes();
  const picker = new DuelistAvatarPicker({ rootElement, dialogElement });
  const detail = dialogElement.querySelector('#duelist-avatar-detail');
  const grid = dialogElement.querySelector('#duelist-avatar-grid');
  const profile = detail.querySelector('.duelist-avatar-profile');
  const media = /<(?:svg|img|canvas|video|object|picture)\b|data-duelist-avatar-mode|\b(?:url|image-set)\s*\(/i;
  assert.doesNotMatch(rootElement.innerHTML + dialogElement.innerHTML + detail.innerHTML, media);
  assert.match(rootElement.innerHTML, /data-avatar-profile="yugi">YM</);
  assert.match(profile.innerHTML, /Yugi Moto/);
  const seen = new Set();
  for (let page = 0; page < DUELIST_AVATARS.length / DUELIST_AVATAR_PAGE_SIZE; page++) {
    picker.page = page;
    picker.render();
    assert.doesNotMatch(grid.innerHTML, media);
    const rows = [...grid.innerHTML.matchAll(/data-duelist-avatar-preview="([^"]+)"/g)];
    assert.equal(rows.length, DUELIST_AVATAR_PAGE_SIZE);
    for (const [, id] of rows) {
      const avatar = getDuelistAvatar(id);
      const series = DUELIST_SERIES.find(item => item.id === avatar.seriesId);
      picker._previewCard({ ...profileNodes(), dataset: { duelistAvatarPreview: id } });
      assert.equal(detail.dataset.duelistAvatarId, id);
      assert.doesNotMatch(profile.innerHTML, media);
      assert.ok(profile.innerHTML.includes(`data-avatar-profile="${id}"`));
      assert.ok(profile.innerHTML.includes(`>${avatar.name}</h3>`));
      assert.ok(profile.innerHTML.includes(series.label));
      assert.ok(!profile.innerHTML.includes(avatar.description));
      assert.match(profile.innerHTML, /id="duelist-avatar-condition"/);
      seen.add(id);
    }
  }
  assert.equal(seen.size, DUELIST_AVATARS.length);
  picker.query = '<script>unknown</script>';
  picker.render();
  assert.ok(detail.hidden);
  assert.equal(profile.innerHTML, '');
  assert.equal(grid.innerHTML, '');
  picker.dispose();
});

test('saved metadata and unknown IDs cannot inject a character or override the displayed identity', () => {
  const rootElement = profileNodes();
  const dialogElement = profileNodes();
  const saved = { selectedAvatarId: 'jaden', name: 'Unknown', aliases: ['<img src=x>'], portrait: 'fake' };
  const picker = new DuelistAvatarPicker({ rootElement, dialogElement, getProfile: () => saved });
  assert.match(rootElement.innerHTML, /data-avatar-profile="jaden">JY</);
  assert.match(rootElement.innerHTML, /Jaden Yuki/);
  assert.doesNotMatch(rootElement.innerHTML, /Unknown|<img|fake/);
  saved.selectedAvatarId = '<img src=x>';
  picker.render();
  assert.match(rootElement.innerHTML, /data-avatar-profile="yugi">YM</);
  assert.doesNotMatch(rootElement.innerHTML, /<img/);
  picker.dispose();
});
