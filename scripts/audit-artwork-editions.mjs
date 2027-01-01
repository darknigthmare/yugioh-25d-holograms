import assert from 'node:assert/strict';
import entries from '../src/ui/CardIdentity.json' with { type:'json' };
import { artworkFileReference } from '../src/ui/ArtworkStorage.js';

// Independently group all printed codes by their exact spelling.
const codes = new Map();
let associations = 0, matched = 0, rejectedAmbiguous = 0;
for (const [id,row] of Object.entries(entries)) for (const edition of row[4]) {
  const values = codes.get(edition) ?? new Set();
  values.add(Number(id));
  codes.set(edition,values);
  associations++;
}
for (const [edition,ids] of codes) {
  const result = artworkFileReference(edition.toLowerCase()+'.WebP');
  if (ids.size === 1) {
    assert.deepEqual(result,{id:[...ids][0],edition});
    matched++;
  } else {
    assert.equal(result,null,edition);
    rejectedAmbiguous++;
  }
}
console.log(JSON.stringify({associations,codes:codes.size,matched,rejectedAmbiguous},null,2));
