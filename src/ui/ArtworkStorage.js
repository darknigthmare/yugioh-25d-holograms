import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { cardIdentity, cardReference, exactPrintIds, nativeArtworkId, normalizeCardSearch, officialSearch } from './CardIdentity.js';
export { officialSearch };
import { artworkOrigin, registerArtwork } from './LocalArtwork.js';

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
export function resolveArtworkFile(name) {
  const numeric = artworkFileId(name);
  if (numeric) return nativeArtworkId(numeric);
  const match = /^(?:cid[-_ ]?([1-9]\d{0,7})|([a-z0-9]{2,12}-[a-z0-9]{1,12}))\.(?:jpe?g|png|webp)$/i.exec(name);
  if (!match) return null;
  const ids = exactPrintIds(match[1] ? 'CID '+match[1] : match[2]);
  return ids.length === 1 ? ids[0] : null;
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
    const id = resolveArtworkFile(file.name);
    const row = catalogue.get(id);
    if (!row) report.unknown++;
    else if (sourceOf(row) !== 'missing' || saved.has(id)) report.existing++;
    else {
      const entry = await inspectArtwork(file,kind).catch(() => null);
      if (signal?.aborted) { report.stopped=true; break; }
      if (!entry) report.invalid++;
      else if (await update(id,entry)) { saved.add(id); report.added++; }
      else report.existing++;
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
