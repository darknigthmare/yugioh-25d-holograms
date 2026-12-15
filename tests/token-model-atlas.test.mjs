import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TOKEN_PRESENTATION_CATALOG, getTokenPresentationProfile } from '../src/ui/TokenMonsterProfiles.js';
import { filterTokenAtlasProfiles, formatTokenAtlasStat, normalizeTokenAtlasSearch, tokenAtlasComparison, TokenModelAtlas } from '../src/ui/TokenModelAtlas.js';
import { TokenModelAtlasPreview, disposeTokenAtlasModel, prepareTokenAtlasPresentation, createTokenModelAtlasPreview } from '../src/ui/TokenModelAtlasPreview.js';
import { DuelistAvatarPreviewLifecycle } from '../src/ui/DuelistAvatarPreviewLifecycle.js';

function previewFixture() {
  const calls = [];
  const host = { isConnected: true, clientWidth: 360, clientHeight: 400, dataset: {} };
  const renderer = {
    domElement: { dataset: {}, setAttribute(name, value) { calls.push(['attribute', name, value]); }, remove() { calls.push(['remove']); } },
    setSize(width, height) { calls.push(['size', width, height]); }, render() { calls.push(['render']); },
    dispose() { calls.push(['dispose-renderer']); }, forceContextLoss() { calls.push(['context-loss']); }
  };
  const preview = Object.assign(Object.create(TokenModelAtlasPreview.prototype), {
    host, document: { hidden: false }, window: {}, disposed: false, visible: true, intersecting: true,
    defense: false, angle: 0, model: null, listeners: [], pointer: null,
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(37, 1, .1, 80),
    floor: new THREE.Mesh(new THREE.CircleGeometry(2, 12), new THREE.MeshStandardMaterial()), renderer
  });
  preview.scene.add(preview.floor);
  return { preview, host, calls };
}

test('comparison pairs every public Token presentation with its art or exact portrait and only offers a generator separately', () => {
  const cells = new Set();
  let direct = 0, creator = 0, printed = 0;
  for (const profile of TOKEN_PRESENTATION_CATALOG) {
    const main = tokenAtlasComparison(profile.presentationId);
    if (!profile.modelAvailable) {
      assert.equal(main, null);
      continue;
    }
    const secondary = tokenAtlasComparison(profile.presentationId, true);
    if (main.kind === 'portrait') {
      assert.equal(profile.kind, 'duel');
      assert.match(main.path, /^\/tokens\/portraits\/[a-f0-9]{16}\.webp$/);
      assert.ok(Number.isInteger(main.index) && main.index >= 0 && main.index < 64);
      cells.add(main.path + '#' + main.index);
      assert.notEqual(main.path, profile.referenceArtPath);
      if (main.hasCreator) {
        assert.equal(secondary.kind, 'generator');
        assert.equal(secondary.path, profile.referenceArtPath);
        assert.equal(profile.referenceKind, 'generator');
        creator++;
      } else assert.deepEqual(main, secondary);
    } else {
      assert.equal(main.kind, 'illustration');
      assert.equal(main.path, profile.referenceArtPath);
      assert.deepEqual(main, secondary);
      if (profile.kind === 'duel') direct++;
      else printed++;
    }
  }
  assert.deepEqual([direct, cells.size, creator, printed], [143, 97, 96, 124]);
  for (const id of ['__proto__', 'duel:0', { referenceArtPath: '/invented.jpg' }]) assert.equal(tokenAtlasComparison(id), null);
});

test('all 97 portrait fits respect the original camera margin at both narrow and wide aspects', () => {
  const { preview, host } = previewFixture();
  const point = new THREE.Vector3();
  for (const profile of filterTokenAtlasProfiles({ source: 'portrait' })) {
    preview.setAvatar(profile.presentationId);
    preview.alignPortrait();
    assert.equal(host.dataset.tokenCamera, 'portrait');
    assert.equal(preview.angle, -.31);
    assert.equal(preview.camera.fov, 34);
    for (const [width,height] of [[268,290],[590,350]]) {
      host.clientWidth = width;
      host.clientHeight = height;
      preview.render();
      preview.camera.updateMatrixWorld();
      let extent = 0;
      preview.model.traverse(part => {
        const positions = part.geometry?.attributes.position;
        if (!positions) return;
        for (let i=0; i<positions.count; ++i) {
          point.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld).project(preview.camera);
          extent = Math.max(extent, Math.abs(point.x)*width, Math.abs(point.y)*height);
        }
      });
      assert.ok(Math.abs(extent/Math.min(width,height) - 1/1.105) < 1e-5, profile.presentationId);
    }
  }
  preview.setAvatar('duel:73915052');
  preview.alignPortrait();
  assert.equal(host.dataset.tokenCamera, 'free');
  assert.equal(preview.camera.fov, 37);
  preview.dispose();
});

test('zoom preserves the active Token effect and only updates the camera', () => {
  const { preview, host } = previewFixture();
  preview.setAvatar('duel:69811711');
  preview.seek('summon', .5);
  const { effect, model } = preview;
  preview.alignPortrait();
  preview.setTokenZoom(4);
  assert.equal(preview.camera.zoom, 2 * host.clientWidth/host.clientHeight);
  preview.setTokenZoom(NaN);
  preview.setTokenZoom(-1);
  assert.equal(preview.camera.zoom, .75 * host.clientWidth/host.clientHeight);
  assert.equal(preview.model, model);
  assert.equal(preview.effect, effect);
  preview.recenter();
  assert.equal(preview.camera.fov, 37);
  assert.equal(host.dataset.tokenCamera, 'free');
  preview.dispose();
});

test('all 240 duel Tokens support both action previews, scrubbing and safe disposal', () => {
  const { preview, host } = previewFixture();
  const permanent = preview.scene.children.length;
  const attacks = new Set();
  for (const profile of filterTokenAtlasProfiles({ kind: 'duel' })) {
    preview.setAvatar(profile.presentationId);
    const still = preview.scene.children.length;
    for (const kind of ['summon', 'attack']) {
      preview.seek(kind, .42);
      const fx = preview.effect;
      assert.equal(preview.pose.kind, kind);
      assert.equal(host.dataset.effect, fx.profile.id);
      if (kind === 'summon') assert.equal(fx.profile.id, 'special-summon');
      else attacks.add(fx.profile.id);
      assert.equal(fx.group.parent, preview.scene);
      assert.ok(fx.group.children.length);
      preview.seek(kind, .77);
      assert.equal(preview.effect, fx);
      preview.recenter();
      assert.equal(preview.scene.children.length, still);
      assert.equal(fx.group.parent, null);
      assert.equal(preview.effect, null);
      assert.equal(host.dataset.effect, undefined);
    }
  }
  assert.ok(attacks.size > 2);
  preview._disposeCurrentModel();
  assert.equal(preview.scene.children.length, permanent);
  preview.dispose();
});

test('Atlas preserves the angle on pose changes, clears transient effects and respects reduced motion and mute', () => {
  const { preview, host } = previewFixture();
  const [first, second] = filterTokenAtlasProfiles({ source: 'portrait' });
  assert.ok(first && second);
  preview.window.matchMedia = () => ({ matches: true });
  preview.setAvatar(first.presentationId);
  const cues = [];
  const atlas = Object.assign(Object.create(TokenModelAtlas.prototype), {
    dialogElement: { querySelectorAll: () => [] }, selectedId: first.presentationId,
    previewLifecycle: { preview }, previewState: 'ready', visible: true,
    audio: { muted: () => false, attack: cue => cues.push(cue), summon: cue => cues.push(cue) }
  });
  preview.tilt(105);
  preview.rotateBy(.25);
  atlas.setPose('defense');
  assert.equal(host.dataset.tokenElevation, '75');
  atlas.play('attack');
  assert.equal(host.dataset.tokenPose, 'attack');
  assert.equal(preview.angle, .25);
  assert.equal(preview.frame, null);
  assert.deepEqual(cues, [host.dataset.effect]);
  atlas.audio.muted = () => true;
  atlas.play('summon');
  assert.equal(host.dataset.effect, 'special-summon');
  assert.equal(cues.length, 1);
  preview.setAvatar(second.presentationId);
  atlas.play('attack');
  assert.equal(host.dataset.effect, undefined, 'a stale selection must not start an effect');
  assert.equal(host.dataset.tokenElevation, '0');
  preview.dispose();
});

test('Atlas filters keep exact native codes, presentation identities and record categories', () => {
  const categories = ['duel', 'decorative', 'placeholder'].map(kind => filterTokenAtlasProfiles({ kind }));
  assert.equal(categories.reduce((total, entries) => total + entries.length, 0), TOKEN_PRESENTATION_CATALOG.length);
  assert.equal(new Set(TOKEN_PRESENTATION_CATALOG.map(entry => entry.presentationId)).size, TOKEN_PRESENTATION_CATALOG.length);
  for (const entries of categories) assert.ok(entries.every(entry => entry.kind === entries[0]?.kind));
  for (const code of ['73915052', '73915053', '73915054', '73915055']) {
    const entries = filterTokenAtlasProfiles({ kind: 'duel', query: code });
    assert.ok(entries.some(entry => entry.cardId === code), `Sheep Token ${code} remains distinct`);
    assert.ok(filterTokenAtlasProfiles({ kind: 'duel', query: 'mouton' }).some(entry => entry.cardId === code));
  }
  const placeholders = filterTokenAtlasProfiles({ kind: 'placeholder' });
  assert.ok(placeholders.length >= 3);
  assert.ok(placeholders.every(entry => !entry.modelAvailable));
  assert.equal(filterTokenAtlasProfiles({ query: '<script>no-token</script>' }).length, 0);
});

test('search handles French accents and human race/attribute labels without altering source stats', () => {
  assert.equal(normalizeTokenAtlasSearch('  BÊTE TÉNÈBRES  '), 'bete tenebres');
  for (const entry of TOKEN_PRESENTATION_CATALOG.filter(profile => profile.kind === 'duel').slice(0, 20)) {
    assert.ok(filterTokenAtlasProfiles({ query: entry.name.toUpperCase(), race: entry.race, attribute: entry.attribute }).some(result => result.presentationId === entry.presentationId));
  }
  assert.equal(formatTokenAtlasStat(-2), '?');
  assert.equal(formatTokenAtlasStat(null), '—');
  assert.equal(formatTokenAtlasStat(undefined), '—');
  assert.equal(formatTokenAtlasStat(0), '0');
  assert.equal(formatTokenAtlasStat(1234), '1234');
});

test('illustrated companions are searchable in French and in the printed names', () => {
  for (const [query, id] of [
    ['Yugi Magicien Sombre', 'commemorative:LDK2-ENT01'],
    ['Yugi Dark Magician', 'commemorative:LDK2-ENT01'],
    ['Kaiba Dragon Blanc Yeux Bleus', 'commemorative:LDK2-ENT02'],
    ['Joey Dragon Noir Yeux Rouges', 'commemorative:LDK2-ENT03']
  ]) {
    assert.ok(filterTokenAtlasProfiles({ query }).some(entry => entry.presentationId === id), query);
  }
});

test('actual Token preview rejects unknown or placeholder identities while preserving its current model', () => {
  const { preview } = previewFixture();
  const profile = TOKEN_PRESENTATION_CATALOG.find(entry => entry.kind === 'duel' && entry.modelAvailable);
  preview.setAvatar(profile.presentationId);
  const model = preview.model;
  assert.equal(preview.profile, getTokenPresentationProfile(profile.presentationId));
  assert.throws(() => preview.setAvatar('duel:unknown'));
  const placeholder = TOKEN_PRESENTATION_CATALOG.find(entry => entry.kind === 'placeholder');
  assert.throws(() => preview.setAvatar(placeholder.presentationId));
  assert.equal(preview.model, model);
  preview.dispose();
});

test('actual Token preview keeps one renderer on swaps and releases old geometry and pose resources', () => {
  const { preview, host, calls } = previewFixture();
  const entries = TOKEN_PRESENTATION_CATALOG.filter(entry => entry.kind === 'duel' && entry.modelAvailable).slice(0, 2);
  const renderer = preview.renderer;
  preview.setAvatar(entries[0].presentationId);
  const old = preview.model;
  const oldRig = old.userData.poseRig;
  let geometryDisposals = 0;
  old.traverse(object => object.geometry?.addEventListener('dispose', () => geometryDisposals++));
  preview.setAvatar(entries[1].presentationId);
  assert.ok(geometryDisposals > 0);
  assert.equal(oldRig.disposed, true);
  assert.equal(old.parent, null);
  assert.equal(preview.renderer, renderer);
  assert.equal(host.dataset.tokenCardId, entries[1].cardId);
  assert.equal(host.dataset.tokenPresentationId, entries[1].presentationId);
  preview.rotateBy(Math.PI / 8);
  const angle = preview.angle;
  const oldAttack = preview.model;
  preview.setPose('defense');
  assert.notEqual(preview.model, oldAttack);
  assert.equal(oldAttack.userData.poseRig.disposed, true);
  assert.equal(preview.angle, angle);
  assert.equal(host.dataset.tokenPose, 'defense');
  const defense = preview.model;
  assert.equal(preview.setPose('unsupported'), false);
  assert.equal(preview.model, defense);
  preview.dispose(); preview.dispose();
  assert.equal(calls.filter(call => call[0] === 'dispose-renderer').length, 1);
  assert.equal(calls.filter(call => call[0] === 'context-loss').length, 1);
});

test('shared group resources are released once even when referenced by multiple Token meshes', () => {
  const model = new THREE.Group();
  const geometry = new THREE.BoxGeometry();
  const material = new THREE.MeshStandardMaterial();
  model.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
  let geometries = 0, materials = 0, rigs = 0;
  geometry.addEventListener('dispose', () => geometries++); material.addEventListener('dispose', () => materials++);
  model.userData.poseRig = { dispose() { rigs++; } };
  disposeTokenAtlasModel(model);
  assert.deepEqual([geometries, materials, rigs], [1, 1, 1]);
  assert.equal(model.children.length, 0);
});

test('verified commemoratives render every illustrated subject and release the whole scene when returning to a Token', async () => {
  const expected = new Map([['commemorative:YGLD-ENTKN', 'atem'], ['commemorative:LDK2-ENT01', 'atem'], ['commemorative:LDK2-ENT02', 'kaiba'], ['commemorative:LDK2-ENT03', 'joey']]);
  const { preview, host } = previewFixture();
  const renderer = preview.renderer;
  for (const [id, avatarId] of expected) {
    const profile = await prepareTokenAtlasPresentation(id);
    assert.equal(profile.cardId, null);
    assert.equal(profile.tokenAnatomy, null);
    for (const key of ['atk', 'def', 'level', 'race', 'attribute']) assert.equal(profile[key], null);
    const previous = preview.compositionModel;
    preview.setAvatar(id);
    if (previous) assert.equal(previous.disposed, true);
    assert.equal(preview.compositionModel.avatarId, avatarId);
    assert.equal(preview.model.userData.avatarId, avatarId);
    assert.deepEqual(preview.compositionModel.subjects.map(subject => subject.name), profile.illustratedCharacters);
    assert.equal(preview.compositionModel.subjects.length, id.endsWith('YGLD-ENTKN') ? 1 : 2);
    for (const subject of preview.compositionModel.subjects) {
      assert.ok(subject.group.isObject3D);
      let vertices = 0;
      subject.group.traverse(object => { vertices += object.geometry?.attributes.position.count || 0; });
      assert.ok(vertices > 0, `${subject.name} must have actual 3D geometry`);
    }
    assert.equal(host.dataset.tokenCardId, '');
    assert.equal(host.dataset.tokenAvatarId, avatarId);
    assert.equal(host.dataset.tokenModelKind, 'illustration-composition');
    assert.equal(host.dataset.tokenPose, 'illustration');
    assert.equal(host.dataset.tokenSubjectCount, String(profile.illustratedCharacters.length));
    assert.equal(preview.renderer, renderer);
    assert.equal(preview.setPose('defense'), false);
    preview.rotateBy(.5);
    assert.equal(preview.angle, .5);
  }
  const composition = preview.compositionModel;
  const token = TOKEN_PRESENTATION_CATALOG.find(profile => profile.kind === 'duel' && profile.modelAvailable);
  preview.setAvatar(token.presentationId);
  assert.equal(composition.disposed, true);
  assert.equal(preview.compositionModel, null);
  assert.equal(host.dataset.tokenAvatarId, '');
  assert.equal(host.dataset.tokenModelKind, 'token-monster');
  assert.equal(host.dataset.tokenCardId, token.cardId);
  preview.dispose();
});

test('a character resource load finishing after close never constructs a renderer or mounts a canvas', async () => {
  const profile = getTokenPresentationProfile('commemorative:LDK2-ENT02');
  const result = await createTokenModelAtlasPreview({ isConnected: true }, profile, { isActive: () => false });
  assert.equal(result, null);
  let creations = 0;
  const atlas = Object.assign(Object.create(TokenModelAtlas.prototype), {
    disposed: false, visible: true, previewRequest: 0, selectedId: profile.presentationId,
    dialogElement: { querySelector() { return { hidden: true }; } }, previewHost: { isConnected: true },
    previewLifecycle: { show() { creations++; }, hide() {} }, _setPreviewState() {}, closeDialog() {}
  });
  const operation = atlas._showPreview();
  atlas.close();
  await operation;
  assert.equal(creations, 0);
});

test('a Token preview import finishing after Atlas close cannot mount a late canvas', async () => {
  let resolve;
  const gate = new Promise(done => { resolve = done; });
  let active = true, creations = 0;
  const lifecycle = new DuelistAvatarPreviewLifecycle({ isActive: () => active, loadPreview: () => gate });
  const host = { isConnected: true };
  const promise = lifecycle.show({ id: 'duel:73915052' }, host);
  active = false; lifecycle.hide();
  resolve({ createDuelistAvatarPreview3D() { creations++; throw new Error('Must never construct after close'); } });
  assert.equal(await promise, false);
  assert.equal(creations, 0);
  assert.equal(lifecycle.preview, null);
});

test('Atlas close disposes its public preview before delegating modal/focus restoration', () => {
  const calls = [];
  const dialogElement = { name: 'token-atlas-modal' };
  const atlas = Object.assign(Object.create(TokenModelAtlas.prototype), {
    disposed: false, visible: true, dialogElement,
    previewLifecycle: { hide() { calls.push('release-preview'); } },
    closeDialog(dialog) { assert.equal(dialog, dialogElement); calls.push('restore-modal-focus'); }
  });
  atlas.close();
  assert.equal(atlas.visible, false);
  assert.deepEqual(calls, ['release-preview', 'restore-modal-focus']);
});
