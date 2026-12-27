import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TOKEN_PRESENTATION_CATALOG, getTokenPresentationProfile } from '../src/ui/TokenMonsterProfiles.js';
import { filterTokenAtlasProfiles, formatTokenAtlasStat, normalizeTokenAtlasSearch, tokenAtlasComparison, tokenAtlasPrint, tokenAtlasSource, TokenModelAtlas } from '../src/ui/TokenModelAtlas.js';
import { TokenModelAtlasPreview, disposeTokenAtlasModel, prepareTokenAtlasPresentation } from '../src/ui/TokenModelAtlasPreview.js';
import { existsSync, readFileSync } from 'node:fs';
import { applyTokenFace, tokenFace } from '../src/ui/TokenPortraits.js';
import { cardIdentity } from '../src/ui/CardIdentity.js';
import { tokenAtlasCreators, tokenAtlasGenerators, tokenCreatorEffect, tokenFrenchName } from '../src/ui/TokenModelAtlas.js';
import { loadNativeAuditInputs } from '../scripts/native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';

const localFile = path => existsSync(new URL('../public' + path, import.meta.url));

test('all 429 reverse associations preserve the precise duel identity including every alias and variant', () => {
  const rows = tokenAtlasGenerators();
  const duel = filterTokenAtlasProfiles({kind:'duel'});
  const links = rows.flatMap(card => card.links);
  assert.equal(rows.length, 243);
  assert.equal(links.length, 429);
  assert.equal(new Set(links.map(l => l.tokenId)).size, 240);
  assert.equal(new Set(links.map(l => l.createdId)).size, 223);
  assert.deepEqual(['direct','alias','variant'].map(kind => links.filter(l => l.kind === kind).length), [264,161,4]);
  for (const row of rows) {
    const expected = duel.filter(t => tokenAtlasCreators(t).some(g => g.code === row.code));
    assert.deepEqual(new Set(row.links.map(l => l.tokenId)), new Set(expected.map(t => t.code)));
    for (const query of [row.identity.fr,row.identity.en,'CID '+row.identity.cid,row.identity.passcode,
      ...row.identity.editions.flatMap(id=>[id,id.replace('-','')])].filter(Boolean)) {
      assert.ok(tokenAtlasGenerators(query).includes(row),query);
    }
  }
  assert.deepEqual(tokenAtlasGenerators('Bouc Emissaire')[0].links.map(l=>l.tokenId),[73915052,73915053,73915054,73915055]);
  assert.deepEqual(tokenAtlasGenerators('etcofr024')[0].links.map(l=>l.kind),['direct','variant']);
  for (const query of ['0','CID 0000','123456789','__proto__']) assert.deepEqual(tokenAtlasGenerators(query),[]);
});

test('French Token names preserve separate identities, verified print variants and unknown translations', () => {
  const duel = filterTokenAtlasProfiles({kind:'duel'});
  assert.deepEqual(duel.filter(t=>!tokenFrenchName(t)).map(t=>t.code),[18905770]);
  assert.equal(duel.filter(t=>(t.ot & 2) && tokenFrenchName(t)).length,235);
  const lookup = query => filterTokenAtlasProfiles({kind:'duel',query});
  for (const token of duel.filter(tokenFrenchName)) assert.ok(lookup(tokenFrenchName(token)).includes(token));
  assert.deepEqual(lookup('Jeton fantome').map(x=>x.code),[35268888,69890968]);
  assert.deepEqual(lookup('Jeton Feu Noir').map(x=>x.code),[46173680,46173681]);
  assert.deepEqual(lookup('Jeton Double Je').map(x=>x.code),[28355719]);
  assert.deepEqual(lookup('Lord of Darkness Token'),lookup('Dark Creator Token'));
  assert.equal(tokenFrenchName({ ...duel[0] }),null);
});

test('all Token faces are pinned direct illustrations, with no synthetic fallback', () => {
  const sources = { direct: 0, generator: 0, none: 0 };
  for (const profile of filterTokenAtlasProfiles({ kind: 'duel' })) {
    const source = tokenAtlasSource(profile);
    sources[source]++;
    const face = tokenFace(profile.cardId);
    const view = tokenAtlasComparison(profile.presentationId);
    const node = { dataset: {}, style: {} };
    assert.equal(applyTokenFace(node, profile.cardId), source === 'direct');
    if (source !== 'direct') {
      assert.equal(face, undefined);
      assert.equal(view, null);
      assert.equal(tokenAtlasPrint(profile.presentationId), null);
      assert.deepEqual(node, { dataset: {}, style: {} });
      continue;
    }
    assert.equal(view.kind, 'illustration');
    assert.equal(view.path, profile.referenceArtPath);
    assert.deepEqual(face, { path: view.path });
    assert.match(view.path, /^\/tokens\/(reference\/\d+\.jpg|reviewed\/\d+\.png)$/);
    assert.ok(localFile(view.path));
    assert.equal(node.dataset.tokenFace, 'illustration');
    assert.equal(node.style.backgroundImage, `url("${view.path}")`);
    assert.equal(node.style.backgroundSize, 'contain');
  }
  assert.deepEqual(sources, { direct: 143, generator: 96, none: 1 });
  assert.equal(filterTokenAtlasProfiles({ source: 'missing' }).length, 97);
  assert.equal(filterTokenAtlasProfiles({ source: 'portrait' }).length, 0);
});

test('a reused card tile clears the old image before falling back to data', () => {
  const node = { dataset: {}, style: {} };
  assert.equal(applyTokenFace(node, '73915052'), true);
  assert.equal(applyTokenFace(node, '1799465'), false);
  assert.equal(node.style.backgroundImage, '');
  assert.equal(node.dataset.tokenFace, undefined);
  for (const id of ['__proto__', null, { id: 73915052 }, -1, NaN, 69811711, '73915052/../']) {
    assert.equal(tokenFace(id), undefined);
  }
});

test('creator images require an explicit choice and a match to the selected Token', () => {
  const creators = filterTokenAtlasProfiles({ source: 'generator' });
  assert.equal(creators.length, 96);
  for (const p of creators) {
    const view = tokenAtlasComparison(p.presentationId, true);
    assert.equal(view.kind, 'generator');
    assert.equal(view.path, p.referenceArtPath);
    assert.equal(view.path, '/tokens/generators/' + p.referenceSourceCardCode + '.jpg');
    assert.ok(localFile(view.path));
    assert.match(view.caption, /^Carte génératrice · /);
    assert.ok(p.generatorCodes.includes(p.referenceSourceCardCode));
    assert.equal(tokenAtlasSource({ ...p, referenceArtPath: '/tokens/reference/73915052.jpg' }), 'none');
  }
  for (const id of ['__proto__', 'duel:69811711', 'duel:0', { referenceArtPath: '/invented.jpg' }]) {
    assert.equal(tokenAtlasComparison(id, true), null);
    assert.equal(tokenAtlasPrint(id), null);
  }
});

test('full cards use the exact printed image even when a native code is an alias', () => {
  const printPaths = new Set();
  let prints = 0, duel = 0, commemoratives = 0;
  for (const p of filterTokenAtlasProfiles({ source: 'direct' })) {
    const view = tokenAtlasComparison(p.presentationId);
    assert.equal(view.path, p.referenceArtPath);
    assert.ok(localFile(view.path));
    const full = tokenAtlasPrint(p.presentationId);
    if (p.physicalSetCode) {
      assert.equal(view.path, '/tokens/commemorative/' + p.physicalSetCode + '.png');
      assert.equal(full, null);
      commemoratives++;
    } else if (p.referenceKind === 'printed-token') {
      assert.equal(full, null);
    } else {
      assert.equal(full.path, view.path.replace('/reference/', '/cards/'));
      assert.ok(localFile(full.path));
      printPaths.add(full.path);
      if (p.kind === 'duel') duel++; else prints++;
    }
  }
  assert.deepEqual([printPaths.size, prints, duel, commemoratives], [120,120,129,4]);
  assert.equal(tokenAtlasPrint('duel:18027139').path, '/tokens/cards/11050416.jpg');
});

test('generator CID, French title, printed number and edition select existing identities', () => {
  const duel = filterTokenAtlasProfiles({ kind: 'duel' });
  const generators = new Set(duel.flatMap(p => p.generatorCodes));
  assert.equal(generators.size, 243);
  for (const code of generators) {
    const identity = cardIdentity(code);
    assert.ok(identity?.cid);
    const result = filterTokenAtlasProfiles({ query: 'CID ' + identity.cid, kind: 'duel' });
    const linked = { 69811711: 46647145, 98596597: 23116809 };
    assert.deepEqual(result, duel.filter(p => {
      const source = linked[p.code] ? getTokenPresentationProfile('duel:' + linked[p.code]) : p;
      return source.generatorCodes.some(c => cardIdentity(c).cid === identity.cid);
    }));
  }
  for (const query of ['Transcigale', 'Transcicada', 'CID 14839', 'CID:14839', 'IGAS-FR030', '01799464', '1799465']) {
    assert.deepEqual(filterTokenAtlasProfiles({ query }).map(p => p.cardId), ['1799465'], query);
  }
  assert.equal(filterTokenAtlasProfiles({ kind: 'duel', query: 'CID 4818' }).length, 4);
  assert.equal(filterTokenAtlasProfiles({ query: '00000000' }).length, 0);
  assert.equal(filterTokenAtlasProfiles({ query: 'CID 99999999' }).length, 0);
  assert.ok(filterTokenAtlasProfiles({ query: 'LC04-EN004', kind: 'duel' }).some(p => p.cardId === '73915052'));
});

test('all Token generator links lead to an archived creation site and a real catalogue entry', async () => {
  const { resources } = await loadNativeAuditInputs();
  const inventory = JSON.parse(readFileSync(new URL('../docs/audits/artifacts/token-monster-inventory-2026-10-11/lua-token-generators.json', import.meta.url)));
  const sites = new Map(inventory.tokenCodeSources.map(({nativeCard, creationSites}) =>
    [nativeCard.code, new Set(creationSites.map(site => site.generatorCode))]));
  const duel = filterTokenAtlasProfiles({ kind: 'duel' });
  const cards = new Set(), illustrated = new Set();
  let pairs = 0, direct = 0, aliases = 0, variants = 0, withImages = 0;
  for (const token of duel) {
    const links = tokenAtlasCreators(token);
    assert.ok(links.length);
    if (sites.has(token.code)) direct++;
    else if (token.nativeAliasCode) aliases++;
    else variants++;
    const code = sites.has(token.code) ? token.code : token.nativeAliasCode || ({69811711: 46647145, 98596597: 23116809})[token.code];
    assert.deepEqual(new Set(links.map(entry => entry.code)), sites.get(code));
    if (links.some(link => link.path)) withImages++;
    for (const entry of links) {
      pairs++;
      cards.add(entry.code);
      assert.equal(entry.tokenCode, code);
      assert.equal(Number(entry.identity.passcode), entry.code);
      assert.ok(entry.identity.cid && entry.identity.editions.length);
      if (entry.path) {
        assert.ok(localFile(entry.path));
        assert.ok(entry.path.endsWith('/' + entry.code + '.jpg'));
        illustrated.add(entry.code);
      }
      const effect = tokenCreatorEffect(token, entry.code, { resources, toolkit });
      assert.ok(effect.text.length);
      assert.equal(effect.text, toolkit.createNativeCardTemplate(resources, entry.code).desc);
      assert.equal(effect.limit, toolkit.createNativeTcgCardTemplate(resources, entry.code)?.tcgCopyLimit ?? null);
    }
  }
  assert.deepEqual({ direct, aliases, variants, pairs, withImages }, { direct: 223, aliases: 15, variants: 2, pairs: 429, withImages: 129 });
  assert.deepEqual([cards.size, illustrated.size], [243, 107]);
  assert.equal(filterTokenAtlasProfiles({ kind: 'decorative' }).filter(p => tokenAtlasCreators(p).length).length, 120);
});

test('two compatible Token variants expose related creators without borrowing art or overriding their IDs', () => {
  for (const [id, summonedCode, names] of [
    [69811711, 46647145, ['Girsu', 'CID 15010', 'ETCO-FR024', '69811710']],
    [98596597, 23116809, ['Goka', 'CID 6864', 'DUOV-FR043', '23116808']]
  ]) {
    const token = getTokenPresentationProfile('duel:' + id);
    const summoned = getTokenPresentationProfile('duel:' + summonedCode);
    assert.equal(token.nativeAliasCode, 0);
    assert.equal(token.directlyCreatedByArchivedScripts, false);
    for (const k of ['name','race','attribute','level','atk','def']) assert.equal(token[k], summoned[k]);
    assert.deepEqual(tokenAtlasCreators(token).map(entry => entry.code), summoned.generatorCodes);
    assert.deepEqual(tokenAtlasCreators({ ...token }), []);
    assert.equal(tokenCreatorEffect(token, 89631139, {}), null);
    for (const query of names) {
      const result = filterTokenAtlasProfiles({query, kind:'duel'});
      assert.ok(result.includes(token) && result.includes(summoned), query);
    }
  }
  assert.equal(tokenAtlasComparison('duel:69811711', true), null);
  assert.equal(tokenAtlasComparison('duel:98596597').path, '/tokens/reference/98596597.jpg');
  assert.deepEqual(tokenAtlasCreators(getTokenPresentationProfile('commemorative:LDK2-ENT01')), []);
});

test('the public Atlas never loads 3D previews, synthetic portraits or native placeholders', () => {
  for (const file of ['TokenModelAtlas.js', 'TokenModelAtlas.css', 'TokenPortraits.js']) {
    const text = readFileSync(new URL('../src/ui/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /TokenModelAtlasPreview|TokenPortraits\.json|\/portraits\/|DuelistAvatarPreview|<canvas/);
  }
  const visible = filterTokenAtlasProfiles();
  assert.equal(visible.length, 364);
  assert.equal(visible.filter(p => p.kind === 'decorative').length, 124);
  assert.equal(new Set(visible.map(p => p.presentationId)).size, visible.length);
  assert.equal(filterTokenAtlasProfiles({ kind: 'placeholder' }).length, 0);
  for (const entry of TOKEN_PRESENTATION_CATALOG.filter(p => p.kind === 'placeholder')) {
    assert.equal(tokenAtlasComparison(entry.presentationId), null);
    assert.equal(filterTokenAtlasProfiles({ query: entry.cardId }).length, 0);
  }
});

test('Atlas close restores the caller once and does not depend on WebGL', () => {
  const dialogElement = {};
  const calls = [];
  const atlas = Object.assign(Object.create(TokenModelAtlas.prototype), {
    disposed: false, visible: true, dialogElement,
    closeDialog(dialog) { calls.push(dialog); }
  });
  atlas.close();
  atlas.close();
  assert.equal(atlas.visible, false);
  assert.deepEqual(calls, [dialogElement]);
});

test('Atlas filters keep exact native codes, presentation identities and record categories', () => {
  for (const code of ['73915052', '73915053', '73915054', '73915055']) {
    const entries = filterTokenAtlasProfiles({ kind: 'duel', query: code });
    assert.ok(entries.some(entry => entry.cardId === code), `Sheep Token ${code} remains distinct`);
    assert.ok(filterTokenAtlasProfiles({ kind: 'duel', query: 'mouton' }).some(entry => entry.cardId === code));
  }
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

// Compatibility coverage for the archived renderer, excluded from the public Atlas.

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

test('archived renderer — all six crops use the print size and keep their original clipping and framing', async () => {
  const { preview, host } = previewFixture();
  const count = geometry => (geometry.index || geometry.attributes.position).count;
  try {
    for (const id of ['commemorative:YGLD-ENTKN', 'commemorative:LDK2-ENT01', 'commemorative:LDK2-ENT02',
      'commemorative:LDK2-ENT03', 'duel:43664495', 'duel:58371672']) {
      await prepareTokenAtlasPresentation(id);
      host.clientWidth = 480;
      host.clientHeight = preview.renderer.domElement.height = 512;
      preview.setAvatar(id);
      const full = new Map();
      preview.model.traverse(mesh => { if (mesh.isMesh) full.set(mesh, mesh.geometry); });
      host.clientWidth = 224;
      preview.render();
      const frame = preview.camera.projectionMatrix.clone();
      const reduced = new Map();
      for (const [mesh, source] of full) {
        assert.equal(mesh.material.clippingPlanes.length, 4);
        if (mesh.geometry === source) continue;
        assert.ok(count(mesh.geometry) < count(source));
        assert.equal(mesh.geometry.attributes.position, source.attributes.position);
        assert.equal(mesh.geometry.attributes.normal, source.attributes.normal);
        reduced.set(mesh, mesh.geometry);
      }
      // Only the already faceted jewels and their tiny glints have no eligible grids.
      assert.equal(reduced.size > 0, id !== 'duel:58371672', id);
      preview.setTokenZoom(1.38);
      for (const [mesh, geometry] of reduced) assert.equal(mesh.geometry, geometry);
      preview.setTokenZoom(1.6);
      for (const [mesh, geometry] of full) assert.equal(mesh.geometry, geometry);
      preview.setTokenZoom(1);
      assert.ok(preview.camera.projectionMatrix.equals(frame));
      for (const [mesh, geometry] of reduced) assert.equal(mesh.geometry, geometry);
    }
  } finally { preview.dispose(); }
});

test('archived renderer — all 97 portrait fits respect the original camera margin at both narrow and wide aspects', () => {
  const { preview, host } = previewFixture();
  const point = new THREE.Vector3();
  for (const profile of filterTokenAtlasProfiles({ source: "missing" })) {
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

test('archived renderer — zoom preserves the active Token effect and only updates the camera', () => {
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

test('archived renderer — all 240 duel Tokens support both action previews, scrubbing and safe disposal', () => {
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

test('archived renderer — actual Token preview rejects unknown or placeholder identities while preserving its current model', () => {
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

test('archived renderer — actual Token preview keeps one renderer on swaps and releases old geometry and pose resources', () => {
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

test('archived renderer — shared group resources are released once even when referenced by multiple Token meshes', () => {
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

test('archived renderer — verified commemoratives render every illustrated subject and release the whole scene when returning to a Token', async () => {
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
