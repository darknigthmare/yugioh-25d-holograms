import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { cardIdentity, cardReference, exactPrintIds, nativeArtworkId, normalizeCardSearch, officialSearch } from './CardIdentity.js';
export { officialSearch };
import { artworkInfo, artworkOrigin, registerArtwork } from './LocalArtwork.js';

const DB = 'duel-local-artwork';
const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PIXELS = 16_000_000;
const maxEdge = 6000;
const validSize = (w,h) => Number.isInteger(w) && Number.isInteger(h)
  && Math.min(w,h) >= 128 && Math.max(w,h) <= maxEdge && w*h <= MAX_PIXELS;

// Keep the game ID for prints which share a name or CID. Resolve only
// published aliases of a printed passcode, never a partial name.
export function deckArtwork(ids) {
  const unique = new Set(ids.map(nativeArtworkId));
  const result = { total: unique.size, front:0, bundled:0, personal:0, missing:0, unknown:0 };
  for (const id of unique) {
    if (!cardIdentity(id)) { result.unknown++; continue; }
    if (getNativeCardReferenceArt(id)?.full.assetPath || getLocalCardImagePath(id,'small')) result.front++;
    else result[artworkOrigin(id) || 'missing']++;
  }
  return result;
}

export function artworkCatalogue(resources, toolkit) {
  const entries = new Map();
  for (const code of resources.cards.keys()) {
    const card = toolkit.createNativeCardTemplate(resources, code);
    if (!card || entries.has(Number(card.id))) continue;
    const tcg = toolkit.createNativeTcgCardTemplate(resources, card.id);
    const art = getNativeCardReferenceArt(card.id);
    const front = art?.full.assetPath || getLocalCardImagePath(card.id,'small');
    const identity = cardIdentity(card.id);
    const title = identity?.fr || identity?.announced || identity?.en || card.name;
    entries.set(Number(card.id), { id:Number(card.id), card, title, identity, limit:tcg?.tcgCopyLimit ?? null, front,
      thumb:art?.small.assetPath || front, key:normalizeSearch([title,identity?.en,card.name,card.name_en].filter(Boolean).join(' ')) });
  }
  return entries;
}

export const normalizeSearch = normalizeCardSearch;
export const sourceOf = item => item.front ? 'front' : artworkOrigin(item.id) || 'missing';
export function artworkFileId(name) {
  return Number(/^(\d{1,9})\.(?:jpe?g|png|webp)$/i.exec(name)?.[1]) || null;
}
// A CID or a card number identifies a card, never a particular printing.
// Only keep a unique catalogue code. Never store a user's filename or path.
export function artworkFileReference(name) {
  const numeric = artworkFileId(name);
  if (numeric) return { id:nativeArtworkId(numeric) };
  const match = /^(?:cid[-_ ]?([1-9]\d{0,7})|([a-z0-9]{2,12}-[a-z0-9]{1,12}))\.(?:jpe?g|png|webp)$/i.exec(name);
  if (!match) return null;
  const ids = exactPrintIds(match[1] ? 'CID '+match[1] : match[2]);
  if (ids.length !== 1) return null;
  const id = ids[0];
  if (match[1]) return { id };
  const edition = match[2].toUpperCase();
  return cardIdentity(id)?.editions.includes(edition) ? { id, edition } : null;
}

export function resolveArtworkFile(name) {
  return artworkFileReference(name)?.id ?? null;
}

export function artworkEdition(id) {
  const code = artworkInfo(id)?.edition;
  if (code == null) return null;
  if (typeof code !== 'string' || code.length > 25) return false;
  const ref = artworkFileReference(code+'.jpg');
  return ref?.id === id && ref.edition === code ? code : false;
}

export function imageType(bytes) {
  const match = (offset, ...values) => values.every((v,i) => bytes[offset+i] === v);
  if (match(0,255,216,255)) return 'image/jpeg';
  if (match(0,137,80,78,71,13,10,26,10)) return 'image/png';
  if (match(0,82,73,70,70) && match(8,87,69,66,80)) return 'image/webp';
  return null;
}

export async function inspectArtwork(file, kind = 'auto', decode = createImageBitmap) {
  if (!file?.size || file.size > MAX_BYTES || !['auto','scan','art'].includes(kind)) return null;
  const type = imageType(new Uint8Array(await file.slice(0,12).arrayBuffer()));
  if (!type) return null;
  const data = file.slice(0,file.size,type);
  const image = await decode(data);
  const {width,height} = image;
  image.close();
  if (!validSize(width,height)) return null;
  const scan = width/height >= .60 && width/height <= .78;
  return { data, info:{width,height,size:data.size,kind:kind === 'auto' ? (scan ? 'scan' : 'art') : kind} };
}

// Keep the small index separate from the images. Startup never reads image bytes.
let pending;
function connect() {
  pending ??= new Promise((resolve,reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('index',{keyPath:'id'});
      req.result.createObjectStore('images');
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      req.result.onversionchange = () => { req.result.close(); pending = null; };
      resolve(req.result);
    };
  }).catch(error => { pending = null; throw error; });
  return pending;
}
async function request(store, action) {
  const db = await connect();
  return new Promise((resolve,reject) => {
    const op = action(db.transaction(store).objectStore(store));
    op.onsuccess = () => resolve(op.result);
    op.onerror = () => reject(op.error);
  });
}
export async function refreshArtwork() {
  const rows = await request('index', store => store.getAll());
  const valid = rows.filter(r => Number.isSafeInteger(r.id) && r.id > 0 && r.id <= 999999999
    && validSize(r.width,r.height) && ['scan','art'].includes(r.kind)
    && !getLocalCardImagePath(r.id,'small') && !getNativeCardReferenceArt(r.id)
    && artworkOrigin(r.id) !== 'bundled');
  registerArtwork(valid, id => request('images', store => store.get(id)));
  return valid.length;
}

// A committed entry always has its image. A racing tab may already have it.
async function update(id, entry) {
  const db = await connect();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(['index','images'],'readwrite');
    const index = tx.objectStore('index'), images = tx.objectStore('images');
    tx.oncomplete = () => resolve(true);
    tx.onabort = () => tx.error?.name === 'ConstraintError' ? resolve(false) : reject(tx.error);
    if (entry) {
      index.add({id,...entry.info});
      images.add(entry.data,id);
    } else {
      index.delete(id);
      images.delete(id);
    }
  });
}
export function canRepairArtwork(row, finding) {
  return !!row && !!finding && finding.id === row.id && ['absent','invalid'].includes(finding.status)
    && sourceOf(row) === 'personal' && !!cardIdentity(row.id);
}

// Keep both stores locked while rechecking the current Blob. An independent
// readonly inspection followed by put() could overwrite a repair in another tab.
// A small pending count request keeps the transaction active during decoding.
async function replaceDamaged(id, expected, status, entry, signal, decode) {
  const db = await connect();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(['index','images'],'readwrite');
    const index = tx.objectStore('index'), images = tx.objectStore('images');
    let outcome = 'changed';
    tx.oncomplete = () => resolve(outcome);
    tx.onabort = () => reject(tx.error);
    const metadata = index.get(id);
    const image = images.get(id);
    image.onsuccess = () => {
      if (!metadata.result || ['id','size','width','height','kind','edition'].some(key=>metadata.result[key] !== expected[key])) return;
      const file = image.result;
      if ((status === 'absent') !== (file === undefined)) return;
      const deadline = Date.now()+5000;
      let checking = !!file, readable = false;
      if (checking) inspectArtwork(file,expected.kind,decode)
        .then(value => { readable = !!value; checking = false; }, error => {
          // A temporary resource or storage failure is not proof of corruption.
          readable = error?.name !== 'InvalidStateError';
          checking = false;
        });
      const commit = () => {
        if (signal?.aborted) { outcome = 'cancelled'; return; }
        if (Date.now() > deadline) return;
        if (checking) { index.count(id).onsuccess = commit; return; }
        if (readable) return;
        index.put({id,...entry.info});
        images.put(entry.data,id);
        outcome = 'repaired';
      };
      commit();
    };
  });
}

export async function repairArtwork(row, finding, file, {
  kind='auto', signal, decode, replace=replaceDamaged
} = {}) {
  if (!canRepairArtwork(row,finding)) return 'protected';
  const stored = artworkInfo(row.id);
  const ref = artworkFileReference(file?.name);
  if (ref?.id !== row.id) return 'mismatch';
  const edition = artworkEdition(row.id);
  if (edition && edition !== ref.edition) return 'edition';
  if (signal?.aborted) return 'cancelled';
  const entry = await inspectArtwork(file,kind,decode).catch(()=>null);
  if (signal?.aborted) return 'cancelled';
  if (!entry) return 'invalid';
  if (stored !== artworkInfo(row.id)) return 'changed';
  if (ref.edition) entry.info.edition = ref.edition;
  return replace(row.id,stored,finding.status,entry,signal,decode);
}

export async function removeArtwork(id) {
  if (artworkOrigin(id) !== 'personal') return;
  await update(id,null);
  await refreshArtwork();
}

export async function importArtwork(files, catalogue, {kind='auto', signal, progress=()=>{}} = {}) {
  const report = { processed:0, added:0, existing:0, unknown:0, invalid:0, stopped:false };
  const saved = new Set();
  for (const file of files) {
    if (signal?.aborted) { report.stopped=true; break; }
    const ref = artworkFileReference(file.name);
    const id = ref?.id;
    const row = catalogue.get(id);
    if (!row) report.unknown++;
    else if (sourceOf(row) !== 'missing' || saved.has(id)) report.existing++;
    else {
      const entry = await inspectArtwork(file,kind).catch(() => null);
      if (signal?.aborted) { report.stopped=true; break; }
      if (!entry) report.invalid++;
      else {
        if (ref.edition) entry.info.edition = ref.edition;
        if (await update(id,entry)) { saved.add(id); report.added++; }
        else report.existing++;
      }
    }
    report.processed++;
    if (report.processed % 25 === 0 || report.processed === 1) progress(report);
    if (report.processed % 250 === 0) await new Promise(resolve => setTimeout(resolve,0));
  }
  return report;
}

function csv(rows) {
  const quote = value => {
    const text = String(value);
    return '"' + (/^[\s\uFEFF]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"','""') + '"';
  };
  return '\uFEFF' + rows.map(row => row.map(quote).join(';')).join('\r\n') + '\r\n';
}

export function missingCsv(items) {
  const rows = [['Identifiant','Nom du jeu','Fichier attendu','Nom français','Numéro imprimé','Référence','CID','Type de lien','Konami','Fiche de référence']];
  for (const {id,card} of items.filter(item => sourceOf(item) === 'missing')) {
    const identity = cardIdentity(id);
    rows.push([id,card.name,id + '.jpg',identity?.fr || '',identity?.passcode || '',
      identity?.editions[0] || identity?.unnumbered[0]?.name || '',identity?.cid || '',identity?.cid ? 'Fiche' : 'Recherche',officialSearch(card),cardReference(card)?.url || '']);
  }
  return csv(rows);
}

// The three sources remain distinct. An announced title is searchable,
// but must never become the printed title of an earlier edition.
export const missingFrench = ({identity}) => !identity.fr && !identity.masterDuel && !identity.announced;

export function frenchReference(card) {
  const url = new URL(officialSearch(card));
  url.searchParams.set('request_locale','fr');
  return url.href;
}

export function frenchReviewCsv(items) {
  const rows = [['Identifiant','Nom du jeu','Numéro imprimé','Catalogue','Éditions','CID','Référence','Vérification en français']];
  for (const {id,card,identity,limit} of items.filter(missingFrench)) {
    rows.push([id,identity.en || card.name,identity.passcode || '',limit == null ? 'Hors TCG' : 'TCG',
      identity.editions.join(' · '),identity.cid || '',cardReference(card)?.url || officialSearch(card),frenchReference(card)]);
  }
  return csv(rows);
}

// Read one local Blob at a time, independently of the visible preview. The
// fingerprints stay in memory and are never exported, persisted or transmitted.
export async function verifyArtwork(rows, {signal, progress=()=>{},
  load=id=>request('images', store=>store.get(id)), decode, digest=async data => {
    if (!globalThis.crypto?.subtle) return null;
    const bytes = await globalThis.crypto.subtle.digest('SHA-256',await data.arrayBuffer());
    return new Uint8Array(bytes).join('.');
  }} = {}) {
  const groups = new Map(), findings = new Map();
  for (const row of rows) {
    if (signal?.aborted) return null;
    const {id} = row;
    const stored = artworkInfo(id);
    if (!stored || sourceOf(row) !== 'personal') continue;
    const file = await load(id);
    if (signal?.aborted) return null;
    const inspected = await inspectArtwork(file,stored.kind,decode).catch(()=>null);
    const info = inspected?.info;
    const status = !file ? 'absent' : !info ? 'invalid'
      : ['width','height','size'].some(k=>info[k]!==stored[k]) ? 'changed' : 'ok';
    const result = { id, status, info, edition:artworkEdition(id), duplicates:null };
    findings.set(id,result);
    if (inspected) {
      const key = await digest(inspected.data);
      if (key === null) {
        if (status === 'ok') result.status = 'uncompared';
      } else {
        const first = groups.get(key);
        if (!first) groups.set(key,result);
        else {
          first.duplicates ??= [first.id];
          first.duplicates.push(id);
          result.duplicates = first.duplicates;
        }
      }
    }
    if (signal?.aborted) return null;
    if (findings.size === 1 || findings.size % 10 === 0) progress(findings.size);
  }
  return findings;
}

export const artworkNeedsReview = result => !!result && (result.status !== 'ok' || result.edition === false || !!result.duplicates);
export function artworkFinding(result) {
  if (!result) return '';
  const label = {absent:'Fichier absent',invalid:'Image illisible',changed:'Taille ou dimensions modifiées',
    ok:'Fichier lisible',uncompared:'Fichier lisible · comparaison indisponible'}[result.status] + (result.edition === false ? ' · Édition incohérente' : '');
  const ids = result.duplicates;
  if (!ids) return label;
  const other = ids[0] === result.id ? ids[1] : ids[0];
  return label+' · même fichier que '+other+(ids.length > 2 ? ' et '+(ids.length-2)+' autre(s)' : '');
}

export function artworkReviewCsv(findings, catalogue) {
  const rows = [['Identifiant','Nom','Numéro imprimé','CID','Vérification','Largeur','Hauteur','Octets','Fiche Konami','Édition déclarée']];
  for (const [id,result] of findings) {
    const row = catalogue.get(id);
    rows.push([id,row.title,row.identity?.passcode || '',row.identity?.cid || '',artworkFinding(result),
      result.info?.width || '',result.info?.height || '',result.info?.size || '',officialSearch(row.card),result.edition || '']);
  }
  return csv(rows);
}
