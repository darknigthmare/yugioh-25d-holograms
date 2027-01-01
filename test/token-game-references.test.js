import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {TOKEN_GAME_REFERENCES} from '../src/ui/TokenGameReferences.js';
import {TOKEN_MONSTER_PROFILES} from '../src/ui/TokenMonsterProfiles.js';
import {tokenAtlasGameReference,tokenAtlasSource,tokenAtlasComparison} from '../src/ui/TokenModelAtlas.js';
import {tokenFace} from '../src/ui/TokenPortraits.js';

test('video-game references preserve archived bytes and exact native identities without replacing Token faces',()=>{
  assert.equal(Object.keys(TOKEN_GAME_REFERENCES).length,74);
  const paths=new Set();
  for(const [code,row] of Object.entries(TOKEN_GAME_REFERENCES)){
    const profile=TOKEN_MONSTER_PROFILES.find(p=>String(p.code)===code);
    assert.equal(profile.name,row.name);
    assert.ok(row.nativeCodes.includes(Number(code)));
    assert.ok(['Master Duel','Duel Links'].includes(row.game));
    assert.match(row.sourceUrl,/^https:\/\/(?:img|ms)\.yugipedia\.com\//);
    assert.match(row.assetPath,/^\/tokens\/game-references\/[^/]+\.png$/);
    const bytes=readFileSync(new URL('../public'+row.assetPath,import.meta.url));
    assert.equal(bytes.length,row.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],row.dimensions);
    assert.equal(tokenAtlasGameReference(profile.presentationId),row);
    assert.equal(tokenFace(code),undefined);
    assert.notEqual(tokenAtlasSource(profile),'direct');
    assert.equal(tokenAtlasComparison(profile.presentationId),null);
    paths.add(row.assetPath);
  }
  assert.equal(paths.size,73);
  assert.equal(new Set(Object.values(TOKEN_GAME_REFERENCES).map(row=>row.sha256)).size,72);
  assert.equal(TOKEN_GAME_REFERENCES['30327675'].sha256,TOKEN_GAME_REFERENCES['30327676'].sha256);
  assert.equal(TOKEN_MONSTER_PROFILES.filter(p=>tokenAtlasSource(p)==='direct').length,143);
  for(const id of ['duel:999999999','printed:176393','commemorative:LDK2-ENT01',null])assert.equal(tokenAtlasGameReference(id),null);
});
