import { cardIdentity, cardReference, exactPrintIds, normalizeCardSearch, historicalPrintIds, isNumberedQuery } from './CardIdentity.js';

// Search aliases belong only to the public galleries. Leave the native names,
// passcodes and rules objects untouched.
export const galleryText = normalizeCardSearch;

export function galleryIdentity(card) {
  const identity = cardIdentity(card.id);
  const fr = identity?.fr || identity?.announced;
  const en = identity?.en || card.name_en;
  const name = fr || en || card.name;
  const other = fr && en && en !== fr ? en : '';
  const code = card.id.padStart(8,'0');
  const aliases = new Set([fr, en, card.name, card.name_en, identity?.passcode, identity?.cid && 'cid ' + identity.cid, identity?.masterDuel, identity?.ja, identity?.reading, identity?.aliasJa, identity?.aliasReading, identity?.aliasEn, ...(identity?.unnumbered || []).map(p=>p.name), ...(identity?.editions || [])].filter(Boolean).map(galleryText));
  const printed = identity?.passcode
    ? (identity.numberSource === 'Communauté' ? 'Nº communautaire ' : 'Nº ') + identity.passcode
    : 'ID ' + code;
  const numberLabel = identity?.passcode && identity.passcode !== code ? printed + ' · ID ' + code : printed;
  return { name, other, announced:Boolean(identity?.announced), numberLabel, lang: fr ? 'fr' : en ? 'en' : '', code, cid: identity?.cid,
    names: [...aliases], label: [name, other, numberLabel].filter(Boolean).join(' · ') };
}

// A CID names a KONAMI record, sometimes shared by multiple printings.
// Substring search would also match numbers inside passcodes or effect text.
export function galleryMatcher(text) {
  const cid = /^cid\s*[:#]?\s*(\d+)$/.exec(text);
  if (cid) return ({identity}) => Number(identity.cid) === Number(cid[1]) && !!identity.cid;
  if (isNumberedQuery(text)) {
    const ids = new Set(historicalPrintIds(text));
    return ({card}) => ids.has(Number(card.id));
  }
  const code = text.replaceAll(' ', '');
  if (/^[a-z0-9]{3,}$/.test(code) && /[a-z]/.test(code) && /\d/.test(code)) {
    const ids = exactPrintIds(code);
    if (ids.length) return ({card}) => ids.includes(Number(card.id));
  }
  const terms = text.split(' ');
  return ({search}) => terms.every(term => search.includes(term));
}

export function prioritizeExact(matches, text) {
  if (!text || matches.length < 2) return matches;
  const direct = matches.findIndex(({card, identity}) =>
    card?.id === text || identity?.code === text || identity?.names.includes(text));
  if (direct > 0) matches.unshift(...matches.splice(direct,1));
  return matches;
}

export function showGalleryIdentity($, {card, identity}) {
  const {name, lang, other, cid} = identity;
  const title = $('name');
  title.lang = lang;
  title.textContent = name;
  if (other) {
    const english = title.ownerDocument.createElement('span');
    english.className = 'gallery-alias';
    english.lang = 'en';
    english.textContent = other;
    title.append(english);
  }
  if (identity.announced) {
    const notice = title.ownerDocument.createElement('span');
    notice.className = 'gallery-alias';
    notice.textContent = 'Titre français annoncé par KONAMI';
    title.append(notice);
  }
  const link = $('official');
  const reference = cardReference(card);
  link.href = reference.url;
  const action = cid ? 'Fiche KONAMI' : 'Fiche communautaire · ' + reference.provider;
  link.textContent = action + ' ↗';
  link.title = [action, name, cid && 'CID ' + cid, 'nouvel onglet'].filter(Boolean).join(' · ');
  link.setAttribute('aria-label', link.title);
}
