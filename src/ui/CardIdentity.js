import supplement from './CardSupplement.json' with { type: 'json' };
import entries from './CardIdentity.json' with { type: 'json' };
import announcements from './AnnouncedCardNames.json' with { type: 'json' };

// Load the Japanese index with the catalogue, never on a cold menu visit.
// A missing optional chunk must not prevent a saved Duel from opening.
let japanese, japaneseAliases, loading;
export async function loadJapaneseNames() {
  if (japanese) return true;
  loading ??= import('./JapaneseCardNames.js').then(data => {
    japanese = data.default;
    japaneseAliases = data.aliases;
    index = undefined;
    return true;
  }).catch(() => { loading = undefined; return false; });
  return loading;
}

const scheduled = new Map([
  [100461000,'2027-03'], [100461001,'2027-03'], [100461002,'2027-02-16'], [100461003,'2027-02-16']
]);
export const isFrenchEdition = code => /^[A-Z0-9]+-FR[A-Z0-9]+$/.test(code);
export function releaseDate(id, code) {
  if (/^IMPH-(FR|EN)/.test(code)) return announcements.release;
  return scheduled.get(Number(id)) ?? null;
}
export function releaseLabel(date) {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return day ? [day, month, year].join('/') : [month, year].join('/');
}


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
  const [ja, reading] = japanese?.[native] ?? empty;
  const [aliasJa, aliasReading] = japaneseAliases?.[native] ?? empty;
  const announced = announcements.names[native] ?? null;
  const numberSource = passcode ? (cid ? 'Répertorié' : 'Communauté')
    : (native === 10000100 || native === 101403030 ? 'Non attribué' : 'Non confirmé');
  return { cid, fr, en, passcode, editions, locale, numberSource, announced,
    announcementUrl: announced ? announcements.source : null,
    announcementDate: announced ? announcements.release : null,
    aliasEn: native === 100461001 ? 'Buster Blader, the Breaker of Limits' : null,
    ja: ja ?? null, reading: reading ?? null, aliasJa: aliasJa ?? null, aliasReading: aliasReading ?? null,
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

export const normalizeCardSearch = text => String(text ?? '').normalize('NFKD')
  .replace(/(\p{Script=Latin})\p{M}+/gu,'$1').normalize('NFC')
  .toLowerCase().replaceAll('œ','oe').replaceAll('æ','ae').replace(/['’‘ʼ‐‑–—-]/gu,' ').replace(/\s+/g,' ').trim();

// Build only on demand. Searching a CID never hands its value to the engine
// as a passcode. Exact identifiers retain every matching printing.
// File associations must be unambiguous. Names are unsuitable file keys,
// and an arbitrary partial match never selects a card for an import.
let index, printIndex, seriesIndex;
export function historicalPrintIds(query) {
  const match = /^pid\s*[:#]?\s*(\d+)$/i.exec(String(query).trim());
  if (!match) return [];
  if (!seriesIndex) {
    seriesIndex = new Map();
    for (const [id, products] of historical) for (const {pid} of products) {
      if (!seriesIndex.has(pid)) seriesIndex.set(pid, []);
      seriesIndex.get(pid).push(id);
    }
  }
  return (seriesIndex.get(match[1]) || empty).slice();
}
export const isNumberedQuery = text => /^(?:cid|pid)\s*[:#]?\s*\d+$/i.test(text.trim());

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
  const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(query);
  if (cid) return exactPrintIds('CID ' + Number(cid[1])).slice(0,limit);
  if (isNumberedQuery(query)) return historicalPrintIds(query).slice(0,limit);
  const print = query.replaceAll(' ','').toUpperCase();
  if (/^[A-Z0-9]{3,}$/.test(print)) {
    const ids = exactPrintIds(print);
    if (ids.length) return ids.slice(0,limit);
  }
  index ??= Object.keys(entries).map(key => {
    const {fr,en,masterDuel,unnumbered,announced,ja,reading,aliasJa,aliasReading,aliasEn} = cardIdentity(key);
    return { id:Number(key), names:[fr,en,masterDuel,announced,ja,reading,aliasJa,aliasReading,aliasEn,...unnumbered.map(p=>p.name)].filter(Boolean).map(normalizeCardSearch) };
  });
  const exact = [], partial = [];
  for (const row of index) {
    if (row.names.includes(query)) exact.push(row.id);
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
  if (matches.size < limit && !isNumberedQuery(query)) {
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
