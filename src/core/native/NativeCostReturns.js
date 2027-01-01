// Chain-local payments and, for visuals, temporary banishments. Slots in
// a banished pile shift after each removal, including hidden removals.
// Only link numbers or a temporary return flag leave this tracker.
const publicFace=loc=>[1,4,5].includes(loc?.position);
const ordinal=n=>Number.isInteger(n) && n>=0 && n<=0xffff;
const indexed=loc=>[0,1].includes(loc?.controller) && ordinal(loc.sequence) && loc.overlay_sequence==null;
const monster=loc=>loc?.location===4 && indexed(loc) && loc.sequence<7;
// A card paid from a private pile can become public when banished. Only
// validate its address here, without reading its identity or position.
function paymentSource(loc) {
  if (![0,1].includes(loc?.controller) || !ordinal(loc.sequence)) return false;
  if (loc.overlay_sequence!=null) return loc.location===4 && loc.sequence<7 && ordinal(loc.overlay_sequence);
  if (loc.location===4) return loc.sequence<7;
  if (loc.location===8) return loc.sequence<8;
  return [1,2,16,64,128,256,512].includes(loc.location);
}
const validLink=n=>Number.isInteger(n) && n>=1 && n<=255;
const slot=loc=>7*loc.controller+loc.sequence;

export function createCostReturnTracker({includeTemporary=false}={}) {
  const piles=[new Map(),new Map()], pending=new Map(), negated=new Set();
  let paying=0,resolving=0,temporary=null;
  function clear() {
    paying=resolving=0;
    pending.clear();
    negated.clear();
    for (const pile of piles) pile.clear();
  }
  function shift(index,loc,delta) {
    if (loc?.location!==32) return;
    if (!indexed(loc)) { clear(); temporary=null; return; }
    const pile=index[loc.controller];
    const value=pile.get(loc.sequence);
    const later=[];
    for (const [i,n] of pile) {
      if (i<loc.sequence) continue;
      pile.delete(i);
      if ((delta>0 || i>loc.sequence) && ordinal(i+delta)) later.push([i+delta,n]);
    }
    for (const [i,n] of later) pile.set(i,n);
    return value;
  }
  return (message,M)=>{
    const {type,chain_size:link,from,to}=message;
    if (type===M.WIN) { clear(); temporary=null; }
    else if (type===M.CHAIN_END || type===M.NEW_TURN) clear();
    else if (type===M.CHAINING) {
      if (link===1) clear();
      paying=validLink(link)?link:0;
    } else if (type===M.CHAINED) paying=0;
    else if (type===M.CHAIN_SOLVING) {
      paying=0;
      pending.clear();
      resolving=validLink(link) && !negated.has(link)?link:0;
    } else if (type===M.CHAIN_SOLVED || type===M.CHAIN_DISABLED || type===M.CHAIN_NEGATED) {
      // Negation can precede CHAIN_SOLVING. It blocks that effect's own
      // resolution, but other links can still return the cards it paid.
      if (type!==M.CHAIN_SOLVED && validLink(link)) negated.add(link);
      if (link===resolving) { resolving=0; pending.clear(); }
    } else if (type===M.MOVE) {
      const paid=shift(piles,from,-1);
      shift(piles,to,1);
      // World Legacy Clash banishes with COST | TEMPORARY. A summon
      // in the same Chain can claim the payment. Only the public slot
      // (never the link) survives until the card leaves the pile, even
      // several turns later (Nordic Relic Gungnir).
      const delayed=temporary && shift(temporary,from,-1);
      if (temporary) shift(temporary,to,1);
      // Shifts above include concealed moves. Never inspect their reason,
      // or that of an unrelated move (e.g. a departing Token).
      if (to?.location===32 && indexed(to) && publicFace(to)
          && ((paying && paymentSource(from)) || (includeTemporary && monster(from) && publicFace(from)))) {
        const reason=message.reason;
        const temporaryCost=reason===0x84 && monster(from) && publicFace(from);
        if (paying && (reason===0x80 || temporaryCost)) piles[to.controller].set(to.sequence,paying);
        // D.D. Sprite pays outside a Chain during its Summon procedure.
        if (includeTemporary && temporaryCost) {
          temporary??=[new Map(),new Map()];
          temporary[to.controller].set(to.sequence,true);
        }
      }
      if (monster(from)) pending.delete(slot(from));
      if (monster(to)) {
        pending.delete(slot(to));
        const linked=paid && resolving;
        const postponed=delayed && !paying;
        if ((!linked && !postponed) || !publicFace(from) || !publicFace(to)) return;
        const reason=message.reason;
        if (linked && reason===0x800) {
          pending.set(slot(to),{side:from.controller,paid,announced:false});
        }
        // The core retains COST on the return MOVE. This is neither a
        // second payment nor a Special Summon or a Chain checkpoint.
        if (postponed && reason===0x80) {
          return {temporary:true};
        }
      }
    } else if (type===M.SPSUMMONING && monster(message)) {
      const item=pending.get(slot(message));
      if (item) item.announced=publicFace(message);
    } else if (type===M.SPSUMMONED && pending.size) {
      const links=[new Set(),new Set()];
      for (const item of pending.values()) if (item.announced) links[item.side].add(item.paid);
      pending.clear();
      if (resolving && links.some(set=>set.size)) {
        return {link:resolving,bySide:links.map(set=>Object.freeze([...set].sort((a,b)=>a-b)))};
      }
    } else if (type===M.REMOVE_CARDS || type===M.SWAP) {
      // Neither operation gives an ordered sequence of individual removals.
      const refs=type===M.SWAP?[message.card1,message.card2]:message.cards??[];
      for (const ref of refs) {
        if (ref?.location===32) {
          piles[ref.controller]?.clear();
          temporary?.[ref.controller]?.clear();
        }
        if (monster(ref)) pending.delete(slot(ref));
      }
    }
  };
}
