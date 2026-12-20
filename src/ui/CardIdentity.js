import supplement from './CardSupplement.json' with { type: 'json' };
import entries from './CardIdentity.json' with { type: 'json' };

// A database entry, a printed passcode and a Konami CID have different
// namespaces. Two passcodes can refer to one CID. Keep both game IDs intact.
const aliases = new Map();
const empty = Object.freeze([]);
const historical = new Map(Object.entries(supplement.prints).map(([id, names]) => [
  Number(id), Object.freeze(names.map(name => {
    const [pid,date] = supplement.products[name];
    const url = 'https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=1&sess=1&pid=' + pid + '&rp=99999&request_locale=ja';
    return Object.freeze({name, date, pid, url});
  }))
]));
for (const [id, row] of Object.entries(entries)) {
  const code = Number(row[3]);
  if (code && code !== Number(id)) aliases.set(code,Number(id));
  Object.freeze(row[4]);
}
const numeric = id => ['number','string'].includes(typeof id) && /^\d{1,9}$/.test(id) ? Number(id) : 0;
export function nativeArtworkId(code) {
  const id = numeric(code);
  return aliases.get(id) ?? id;
}

export function cardIdentity(id) {
  const native = nativeArtworkId(id);
  const row = entries[native];
  if (!row) return null;
  const [cid,fr,en,passcode,editions,locale] = row;
  return { cid, fr, en, passcode, editions, locale,
    masterDuel: supplement.aliases[native] ?? null, unnumbered: historical.get(native) ?? empty };
}

export function officialSearch(card) {
  const identity = cardIdentity(card.id);
  const url = new URL('https://www.db.yugioh-card.com/yugiohdb/card_search.action');
  url.search = new URLSearchParams(identity?.cid
    ? { ope:'2', cid:identity.cid, request_locale:identity.locale }
    : { ope:'1', keyword:identity?.en || card.name_en || card.name, stype:'1', request_locale:'en' });
  return url.href;
}

export const normalizeCardSearch = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu,'')
  .toLowerCase().replaceAll('œ','oe').replaceAll('æ','ae').replace(/['’‘ʼ‐‑–—-]/gu,' ').replace(/\s+/g,' ').trim();

// Build only on demand. Searching a CID never hands its value to the engine
// as a passcode. Exact identifiers retain every matching printing.
// File associations must be unambiguous. Names are unsuitable file keys,
// and an arbitrary partial match never selects a card for an import.
let index, printIndex;
export function exactPrintIds(key) {
  const clean = String(key).trim().toUpperCase();
  if (!printIndex) {
    printIndex = new Map();
    for (const [id,[cid,,,,editions]] of Object.entries(entries)) {
      for (const code of [...editions, ...(cid ? ['CID '+cid] : [])]) {
        const k = code.toUpperCase().replace('-','');
        const rows = printIndex.get(k) || [];
        if (!rows.includes(Number(id))) rows.push(Number(id));
        printIndex.set(k, rows);
      }
    }
  }
  return (printIndex.get(clean.replace('-','')) || empty).slice();
}

export function identityResults(value, limit = 100) {
  const query = normalizeCardSearch(value);
  if (!query || !limit) return [];
  if (/^\d+$/.test(query)) {
    const id = nativeArtworkId(query);
    if (entries[id]) return [id];
    if (query !== '7') return []; // A Continuous Spell has this exact title.
  }
  index ??= Object.keys(entries).map(key => {
    const {fr,en,masterDuel,unnumbered} = cardIdentity(key);
    return { id:Number(key), names:[fr,en,masterDuel,...unnumbered.map(p=>p.name)].filter(Boolean).map(normalizeCardSearch) };
  });
  const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(query);
  if (cid) return exactPrintIds('CID ' + Number(cid[1]));
  const print = query.replaceAll(' ','').toUpperCase();
  const byEdition = new Set(/^[A-Z0-9]{3,}$/.test(print) ? exactPrintIds(print) : []);
  const exact = [], partial = [];
  for (const row of index) {
    if (row.names.includes(query) || byEdition.has(row.id)) exact.push(row.id);
    else if (partial.length < limit && row.names.some(n=>n.includes(query))) partial.push(row.id);
  }
  return exact.concat(partial).slice(0,limit);
}

export function builderMatches(toolkit, resources, query, strict, limit=100) {
  const search = strict ? toolkit.searchNativeTcgCardCatalogue : toolkit.searchNativeCardCatalogue;
  const resolve = strict ? toolkit.createNativeTcgCardTemplate : toolkit.createNativeCardTemplate;
  const matches = new Map();
  for (const id of identityResults(query,limit*2)) {
    const card = resolve(resources,id);
    if (card) matches.set(card.id,card);
    if (matches.size === limit) break;
  }
  if (matches.size < limit && !/^cid\s*[:#]?\s*\d+$/i.test(query.trim())) {
    for (const card of search(resources,query,{limit})) matches.set(card.id,card);
  }
  return [...matches.values()].slice(0,limit);
}

// These six entries have no confirmed CID in the snapshot. The destinations
// are public card records verified individually, never an illustration URL.
const community = {
  20240828: ['YGOPRODeck','https://ygoprodeck.com/card/15148'],
  68811206: ['YGOPRODeck','https://ygoprodeck.com/card/5779'],
  100461000: ['Yugipedia','https://yugipedia.com/index.php?curid=1226094'],
  100461001: ['Yugipedia','https://yugipedia.com/index.php?curid=1231435'],
  100461002: ['Yugipedia','https://yugipedia.com/index.php?curid=1223665'],
  100461003: ['Yugipedia','https://yugipedia.com/index.php?curid=1223667']
};
export function cardReference(card) {
  const alt = community[numeric(card.id)];
  if (alt) return {provider:alt[0],url:alt[1],official:false};
  if (!cardIdentity(card.id)?.cid) return null;
  return {provider:'Konami',url:officialSearch(card),official:true};
}
