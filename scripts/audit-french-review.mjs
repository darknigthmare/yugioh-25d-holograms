// Offline reconciliation. A French verification URL is not evidence that
// the database has published a French title for this CID.
import { strict as assert } from 'node:assert';
import { writeFile } from 'node:fs/promises';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { artworkCatalogue, missingFrench, frenchReviewCsv } from '../src/ui/ArtworkStorage.js';
import { loadJapaneseNames, isFrenchEdition, nativeArtworkId } from '../src/ui/CardIdentity.js';

const {resources} = await loadNativeAuditInputs();
assert.ok(await loadJapaneseNames());
const rows = [...artworkCatalogue(resources,toolkit).values()];
const pending = rows.filter(missingFrench);
const ids = new Set();
for (const {id,identity} of pending) {
  assert.ok(!ids.has(id));
  ids.add(id);
  assert.ok(!identity.editions.some(isFrenchEdition), 'Edition FR à vérifier pour ' + id);
  if (identity.passcode) assert.equal(nativeArtworkId(identity.passcode),id);
}
if (process.argv[2]) await writeFile(process.argv[2],frenchReviewCsv(pending));
console.log(JSON.stringify({total:rows.length, searchable:rows.length-pending.length,
  pending:ids.size, tcg:pending.filter(row=>row.limit!=null).length, outside:pending.filter(row=>row.limit==null).length,
  cid:pending.filter(row=>row.identity.cid).length, noCid:pending.filter(row=>!row.identity.cid).map(row=>row.id)}));
