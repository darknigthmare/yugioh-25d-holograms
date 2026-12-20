// Feed every recorded Token through the native projection and actual title
// renderer on both sides. Synthetic query inputs, not 480 live WASM duels.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame } from '../src/core/native/NativeDuelGame.js';
import { createCardPrint } from '../src/ui/CardPrint.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { tokenFrenchNameById } from '../src/ui/TokenNames.js';
import { tokenFrenchName } from '../src/ui/TokenModelAtlas.js';

class Element {
  children = [];
  dataset = {};
  style = {};
  appendChild(node) { this.children.push(node); }
  setAttribute(name, value) { this[name] = value; }
  set innerHTML(_) { assert.fail('Printed text must not be interpreted as HTML'); }
}
const documentRef = { createElement: tag => {
  assert.equal(tag, 'span');
  return new Element();
} };
const find = (face, name) => face.children.find(child => child.className === 'card-print-' + name);
const { resources, coreModule: constants } = await loadNativeAuditInputs();
const game = new NativeDuelGame();
game.resources = resources;
game.runtime = { constants };
const { OcgType: T, OcgLocation: L, OcgPosition: P } = constants;
const codes = new Set([...resources.cards.values()].filter(card => (card.type & T.TOKEN) && (card.type & T.MONSTER)).map(card => card.code));
assert.deepEqual(codes, new Set(TOKEN_MONSTER_PROFILES.map(p => p.code)));
const rows = [];
for (const token of TOKEN_MONSTER_PROFILES) {
  const { code, name } = token;
  const data = resources.cards.get(code);
  const french = tokenFrenchNameById(code);
  assert.equal(french, tokenFrenchName(token));
  assert.equal(name, resources.metadata.get(code).name);
  assert.equal(token.nativeAliasCode, data.alias);
  const expectedArt = ['token','printed-token'].includes(token.referenceKind) ? token.referenceArtPath : null;
  const titles = {};
  for (const controller of [0,1]) {
    const query = { code, type: data.type, alias: data.alias, position: P.FACEUP_ATTACK };
    const card = game._projectCard(query, controller, L.MZONE, 0);
    const side = controller === 0 ? 'player' : 'opponent';
    assert.equal(card.controllerId, side);
    assert.equal(card.isToken, true);
    assert.equal(card.id, code);
    assert.equal(card.currentNameCode, data.alias || code);
    const face = createCardPrint(card, '', documentRef);
    assert.equal(face.dataset.family, 'token');
    const title = find(face, 'title').textContent;
    assert.equal(title, french ?? name, side + ' ' + code);
    assert.equal(card.name, name);
    assert.equal(card.name_en, name);
    const gem = find(face, 'gem');
    if (expectedArt) {
      const art = find(gem, 'token');
      assert.equal(art.dataset.tokenFace, 'illustration');
      assert.equal(art.style.backgroundImage, 'url("' + expectedArt + '")');
    } else {
      assert.equal(gem.children.length, 0);
      assert.equal(gem.dataset.reference, String(code));
    }
    const concealed = { ...card, isSetFaceDown:true, get name() { assert.fail('Hidden name read'); } };
    assert.equal(createCardPrint(concealed, '', documentRef), null);
    titles[side] = title;
  }
  rows.push({ code, alias:data.alias || null, name, french, tcg:Boolean(token.ot & 2), art:expectedArt, ...titles });
}
const summary = {
  tokens:rows.length, sides:2, prints:rows.length * 2, concealed:rows.length * 2,
  aliases:rows.filter(r => r.alias).length,
  french:rows.filter(r => r.french).length,
  tcg:rows.filter(r => r.tcg).length,
  tcgFrench:rows.filter(r => r.tcg && r.french).length,
  illustrated:rows.filter(r => r.art).length,
  englishOnly:rows.filter(r => !r.french).map(r => r.code)
};
const hashes = {};
for (const file of ['public/native/card-data.json','src/core/native/NativeDuelGame.js','src/ui/CardPrint.js',
  'src/ui/TokenNames.js','src/ui/TokenFrenchNames.json','src/ui/TokenModelAtlas.js']) {
  hashes[file] = createHash('sha256').update(await readFile(new URL('../' + file, import.meta.url))).digest('hex');
}
console.log(JSON.stringify({ok:true, method:'NativeDuelGame._projectCard with CDB IDs and aliases, face-up test queries, createCardPrint and a minimal DOM. No WASM duel execution.', summary, hashes, rows}, null, 2));
