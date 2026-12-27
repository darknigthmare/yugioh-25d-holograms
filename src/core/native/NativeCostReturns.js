// A chain-local index of face-up banishments paid as costs. Slots in a
// banished pile shift down after each removal, including hidden removals.
// The only public output is link numbers, never card or pile identifiers.
const publicFace=loc=>[1,4,5].includes(loc?.position);
const indexed=loc=>[0,1].includes(loc?.controller) && Number.isInteger(loc.sequence)
  && loc.sequence>=0 && loc.sequence<=0xffff && loc.overlay_sequence==null;
const monster=loc=>loc?.location===4 && indexed(loc) && loc.sequence<7;
const validLink=n=>Number.isInteger(n) && n>=1 && n<=255;
const slot=loc=>7*loc.controller+loc.sequence;

export function createCostReturnTracker() {
  const piles=[new Map(),new Map()], pending=new Map(), negated=new Set();
  let paying=0,resolving=0;
  function clear() {
    paying=resolving=0;
    pending.clear();
    negated.clear();
    for (const pile of piles) pile.clear();
  }
  function shift(loc,delta) {
    if (loc?.location!==32 || loc.overlay_sequence!=null) return;
    if (!indexed(loc)) { clear(); return; }
    const pile=piles[loc.controller];
    const link=pile.get(loc.sequence);
    const later=[];
    for (const [i,n] of pile) {
      if (i<loc.sequence) continue;
      pile.delete(i);
      if (delta>0 || i>loc.sequence) later.push([i+delta,n]);
    }
    for (const [i,n] of later) pile.set(i,n);
    return link;
  }
  return (message,M)=>{
    const {type,chain_size:link,from,to}=message;
    if (type===M.CHAIN_END || type===M.NEW_TURN || type===M.WIN) clear();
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
      const paid=shift(from,-1);
      shift(to,1);
      if (paying && message.reason===0x80 && to?.location===32 && indexed(to) && publicFace(to)) {
        piles[to.controller].set(to.sequence,paying);
      }
      if (monster(from)) pending.delete(slot(from));
      if (monster(to)) {
        pending.delete(slot(to));
        if (paid && resolving && message.reason===0x800 && publicFace(from) && publicFace(to)) {
          pending.set(slot(to),{side:from.controller,paid,announced:false});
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
        if (ref?.location===32) piles[ref.controller]?.clear();
        if (monster(ref)) pending.delete(slot(ref));
      }
    }
  };
}
