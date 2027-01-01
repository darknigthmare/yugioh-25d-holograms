import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogueChanges, catalogueReference, catalogueChangesCsv } from '../src/ui/ArtworkStorage.js';
import { cardIdentity } from '../src/ui/CardIdentity.js';

const row = {id:483,identity:cardIdentity(483)};
const ref = (identity,front)=>catalogueReference([{...row,identity:{...row.identity,...identity},front}]);

test('catalogue comparison separates the three French sources, CID and printed editions',()=>{
  const {fr,editions} = row.identity;
  const before = ref({fr:null,cid:null,editions:[],masterDuel:fr,announced:fr});
  const after = ref({masterDuel:null,announced:null});
  const changes = catalogueChanges(before,after);
  assert.equal(changes.size,1);
  const lines=changes.get(row.id);
  assert.equal(lines.length,5);
  assert.ok(lines[0].includes(fr));
  assert.ok(lines[1].startsWith('Alias Master Duel'));
  assert.ok(lines[2].startsWith('Titre annoncé'));
  assert.ok(lines[3].endsWith(String(row.identity.cid)));
  assert.ok(lines[4].includes(editions[0]));
  assert.equal(catalogueChanges(after,ref({masterDuel:null,announced:null,editions:editions.toReversed()})).size,0);
  assert.equal(catalogueChanges(after,after).size,0);
});

test('inventory records availability without serializing images, accepts only the new baseline after review',()=>{
  const missing = ref({});
  const complete = ref({},'image-private.jpg');
  assert.equal(JSON.stringify([...complete.rows]).includes('image-private'),false);
  assert.match(catalogueChanges(missing,complete).get(row.id)[0],/Image · .* → carte complète/);
  const removed = catalogueChanges(complete,catalogueReference([]));
  assert.match(removed.get(row.id)[0],/retirée/);
  const added = catalogueChanges(catalogueReference([]),complete);
  assert.deepEqual(added.get(row.id),['Nouvelle fiche']);
  const csv = catalogueChangesCsv(added,new Map([[row.id,{title:'=1;"x"'}]]));
  assert.ok(csv.includes('"\'=1;""x"""'));
  assert.ok(catalogueChangesCsv(removed,new Map()).includes('retirée'));
});
