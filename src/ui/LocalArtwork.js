import bundled from './BundledArtwork.json' with { type: 'json' };

// The duel state, saved Decks and card templates never contain personal data.
// Only visible DOM elements request the file associated with a public passcode.
const personal = new Map();
let readImage;
const number = id => (typeof id === 'string' || typeof id === 'number') && /^\d{1,9}$/.test(id) ? Number(id) : 0;
export function artworkOrigin(id) {
  const code = number(id);
  return personal.has(code) ? 'personal' : Object.hasOwn(bundled, code) ? 'bundled' : null;
}
export function hasArtwork(id) { return artworkOrigin(id) !== null; }
export function isPersonalScan(id) { return personal.get(number(id))?.kind === 'scan'; }
export function artworkInfo(id) { return personal.get(number(id)); }
export function registerArtwork(records, reader) {
  personal.clear();
  readImage = reader;
  for (const record of records) personal.set(record.id, record);
}

async function display(host, id, record) {
  if (!host.isConnected || personal.get(id) !== record) return;
  let url;
  try {
    const blob = await readImage(id);
    if (!host.isConnected || personal.get(id) !== record) return;
    if (!(blob instanceof Blob) || !['image/png','image/jpeg','image/webp'].includes(blob.type)) throw new Error();
    url = URL.createObjectURL(blob);
    const img = host.ownerDocument.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.src = url;
    await img.decode();
    if (host.isConnected && personal.get(id) === record) host.replaceChildren(img);
  } catch {
    // On an unavailable record keep the underlying proxy legible.
    host.dispatchEvent(new Event('artwork-unavailable', { bubbles: true }));
    host.remove();
  } finally { if (url) URL.revokeObjectURL(url); }
}

export function mountArtwork(node, id, {crop = true} = {}) {
  const code = number(id);
  if (!hasArtwork(code)) return false;
  const doc = node.ownerDocument || globalThis.document;
  if (!doc?.createElement) return false;
  const host = doc.createElement('span');
  host.className = 'local-artwork';
  host.setAttribute('aria-hidden','true');
  node.appendChild(host);
  const record = personal.get(code);
  if (record) {
    host.dataset.source = 'personal';
    if (crop && record.kind === 'scan') host.dataset.crop = 'true';
    queueMicrotask(() => display(host, code, record));
  } else {
    host.dataset.source = 'bundled';
    host.style.backgroundImage = 'url("' + bundled[code] + '")';
  }
  return true;
}
