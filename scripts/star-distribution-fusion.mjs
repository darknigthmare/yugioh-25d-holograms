// Variante du banc d'essai réservée au Deck « Les trois Dragons Blancs ».
// L'objectif mesuré est de réussir une Fusion. La partie reste un Duel
// normal, sans consulter l'ordre des Decks ni les cartes cachées adverses.
const dragon=89631139,ultimate=23995346,poly=24094653,reborn=83764718;
const mirror=44095762,hole=4206964,kuriboh=40640057;
const is=id=>card=>Number(card?.id)===id;
const own=(g,ref)=>{
  if (ref?.side!=='player') return;
  if (ref.zoneType==='hand') return g.playerHand[ref.zoneIndex];
  if (ref.zoneType==='spell') return g.playerSpells[ref.zoneIndex];
};

// Une seule Polymérisation est nécessaire. Chaque Dragon est irremplaçable,
// à moins de le récupérer au Cimetière avec l'unique Monster Reborn.
function discard(g,r) {
  const cards=r.candidates.map(c=>({uid:c.uid,card:own(g,c.boardRef)}));
  if (cards.some(x=>!x.card)) return;
  const keep=cards.find(x=>is(poly)(x.card));
  const score=x=>{
    if (is(dragon)(x.card)) return 10000;
    if (x===keep) return 9000;
    if (is(reborn)(x.card)) return 8000;
    if (is(mirror)(x.card)) return 7000;
    if (is(hole)(x.card)) return 6000;
    if (is(kuriboh)(x.card)) return 2500;
    return x.card.getDef()||0;
  };
  const pick=cards.sort((a,b)=>score(a)-score(b)).slice(0,r.minimum).map(c=>c.uid);
  if (r.validateSelection(pick)) return pick;
}

export function fusionPilot(command,decide,M) {
  return {
    command(g,a,used) {
      // Après la Fusion, le pilote habituel reprend les commandes.
      if (!g.playerExtraDeck.some(is(ultimate))) return command(g,a,used);
      const offered=kind=>a.nativeActions.filter(x=>x.kind===kind&&!used.has(kind+'/'+x.cardUid));
      const cast=id=>offered('SELECT_ACTIVATE').find(x=>is(id)(x.card));
      const fusion=cast(poly);
      if (fusion) return fusion;
      const trap=offered('SELECT_SPELL_SET').find(x=>is(mirror)(x.card)||is(hole)(x.card));
      if (trap) return trap;
      const field=g.getMonsterEntries('player').map(x=>x.card);
      const visible=g.getMonsterEntries('opponent').filter(x=>!x.card.isSetFaceDown&&x.card.position==='attack');
      const power=Math.max(0,...visible.map(x=>x.card.getAtk()));
      const cover=field.some(c=>c.position==='defense'&&c.getDef()>=Math.max(power,1800));
      const wall=offered('SELECT_MONSTER_SET').filter(x=>!is(dragon)(x.card)&&!is(kuriboh)(x.card))
        .sort((a,b)=>b.card.getDef()-a.card.getDef())[0];
      // Préserver les Dragons en main. Un défenseur solide évite de
      // sacrifier deux monstres et d'exposer le Matériel aux Pièges.
      if (wall && !cover && field.length<3) return wall;
      const raise=cast(reborn);
      if (raise) {
        const graves=[...g.playerGraveyard,...g.opponentGraveyard];
        const materials=[...g.playerHand,...field].filter(is(dragon)).length;
        if (graves.some(is(dragon)) && materials>=2 && g.playerHand.some(is(poly))) return raise;
        if (!cover && (!field.length||graves.some(c=>c.getAtk()>power&&c.getAtk()>=1800))) return raise;
      }
      // En danger immédiat, autoriser l'Invocation Sacrifice d'un Dragon.
      if (!cover && power>=2000 && field.length>=2) {
        const summon=offered('SELECT_SUMMON').find(x=>is(dragon)(x.card));
        if (summon) return summon;
      }
      return null;
    },
    decide(g,r) {
      const type=g.pendingNativeDecision.type;
      if (type===M.SELECT_CHAIN) {
        // La fenêtre de Kuriboh n'est proposée qu'en cas de dommages
        // de combat. Ne pas dépenser deux Pièges pour la même attaque.
        if (g.chain.links.length && !g.pendingNativeDecision.forced) return null;
        const protect=r.choices.find(c=>c.value!==null&&is(kuriboh)(own(g,c.boardRef)));
        if (protect) return protect.value;
      }
      if (type===M.SELECT_CARD && g.playerExtraDeck.some(is(ultimate))) {
        if (r.discard) return discard(g,r)??decide(g,r);
        // Les deux Cimetières sont publics. L'identifiant de la réponse
        // est celui proposé par le moteur, jamais l'UID d'une projection.
        const target=r.candidates.find(c=>c.source==='grave'&&Number(c.artId)===dragon);
        if (target && r.validateSelection([target.uid])) return [target.uid];
      }
      return decide(g,r);
    }
  };
}

// Deuxième variante, qui cherche à conserver des LP et à conclure par
// les attaques. Elle garde la gestion des coûts et Pièges du pilote Fusion.
export function balancedPilot(command,decide,M) {
  const pilot=fusionPilot(command,decide,M);
  return {
    decide:pilot.decide,
    command(g,a,used) {
      if (!g.playerExtraDeck.some(is(ultimate))) return command(g,a,used);
      const offered=kind=>a.nativeActions.filter(x=>x.kind===kind&&!used.has(kind+'/'+x.cardUid));
      const cast=id=>offered('SELECT_ACTIVATE').find(x=>is(id)(x.card));
      const fusion=cast(poly);
      if (fusion) return fusion;
      const field=g.getMonsterEntries('player').map(x=>x.card);
      const enemy=g.getMonsterEntries('opponent');
      const power=Math.max(0,...enemy.filter(x=>!x.card.isSetFaceDown&&x.card.position==='attack')
        .map(x=>x.card.getAtk()));
      const atHand=id=>g.playerHand.some(is(id));
      const materials=[...g.playerHand,...field].filter(is(dragon)).length;
      const graves=[...g.playerGraveyard,...g.opponentGraveyard];
      const recovery=cast(reborn);
      // Une réanimation peut rendre Polymérisation disponible ou apporter
      // immédiatement un attaquant qui dépasse la ligne adverse.
      if (recovery && ((graves.some(is(dragon)) && materials>=2 && atHand(poly))
        || graves.some(c=>c.getAtk()>=1800 && c.getAtk()>power))) return recovery;
      // Réserver une zone pour les Magies même si plusieurs Pièges sont en main.
      const trap=offered('SELECT_SPELL_SET').find(x=>is(mirror)(x.card)||is(hole)(x.card));
      if (trap && g.playerSpells.filter(Boolean).length<4) return trap;
      const byAtk=(a,b)=>b.card.getAtk()-a.card.getAtk();
      const sets=offered('SELECT_MONSTER_SET');
      const summons=offered('SELECT_SUMMON').sort(byAtk);
      const defender=sets.filter(x=>!is(dragon)(x.card)&&!is(kuriboh)(x.card))
        .sort((a,b)=>b.card.getDef()-a.card.getDef())[0];
      const cover=field.some(c=>c.position==='defense'&&c.getDef()>=Math.max(power,1800));
      const lead=field.some(c=>c.position==='attack'&&c.getAtk()>power);
      const blue=summons.find(x=>is(dragon)(x.card));
      // Deux Dragons valent la peine d'être protégés, même si la
      // Polymérisation manque encore. Un Cimetière public peut fournir
      // le dernier si Monster Reborn est toujours disponible.
      const near=materials>=2 || (materials===1&&atHand(poly)&&g.playerLP>4000);
      if (blue && !lead && ((!near&&(!cover||power>0)) || !cover&&power>=2000 || g.playerLP<=power)) {
        // Une Pose par Sacrifice laisse le Dragon utilisable pour la
        // Fusion et évite de l'exposer à Trappe pendant l'Invocation.
        const set=sets.find(x=>is(dragon)(x.card));
        if (set && g.opponentSpells.some(Boolean) && power<=2500) return set;
        return blue;
      }
      // Quand il reste une pièce à réunir, conserver le défenseur au
      // lieu de le retourner pour une attaque qui le laisserait exposé.
      if (near && !lead && g.playerLP>power && enemy.length && !cover && defender) return defender;
      const flip=offered('SELECT_POS_CHANGE').filter(x=>x.card.position==='defense'
        && (!near || !enemy.length || x.card.getDef()<1800)
        && x.card.getAtk()>power && (is(dragon)(x.card)||x.card.getAtk()>=1300
          || (!enemy.length&&x.card.getAtk()>=1000))).sort(byAtk)[0];
      if (flip) return flip;
      const striker=summons.find(x=>!is(dragon)(x.card)&&!is(kuriboh)(x.card));
      if (striker && striker.card.getAtk()>power && striker.card.getAtk()>=1200
        && (g.turnCount>1 || !defender || defender.card.getDef()<1800)) return striker;
      if (defender && (!cover||field.length<2)) return defender;
      if (recovery && !field.length) return recovery;
      if (!g.playerFieldSpell && field.some(c=>c.currentRace==='Beast-Warrior')) return cast(87430998)??null;
      return null;
    }
  };
}
