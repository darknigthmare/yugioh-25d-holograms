// Essai hors campagne pour le seul Deck « Les trois Dragons Blancs ».
// Les demandes d'activation, de coût et de sélection restent celles du pilote
// équilibré. Le moteur fournit les seules commandes qui peuvent être jouées.
import { balancedPilot } from './star-distribution-fusion.mjs';

const dragon=89631139, ultimate=23995346, poly=24094653, mirror=44095762, kuriboh=40640057;
const is=id=>card=>Number(card?.id)===id;

// Une occasion de conclure prime sur l'élimination du plus gros monstre.
// En défense, réserver le meilleur attaquant pour les dommages directs si
// un plus faible peut déjà gagner le combat. Réévaluer après chaque Chaîne.
function attack(g,a) {
  if(!a.attackCardUids.length)return null;
  const ready=g.getMonsterEntries('player').filter(e=>a.attackCardUids.includes(e.card.uid))
    .sort((a,b)=>a.card.getAtk()-b.card.getAtk());
  const best=ready.at(-1);
  if(!best)return null;
  const direct=ready.findLast(e=>a.directAttackCardUids.includes(e.card.uid));
  if(direct)return [direct,null];
  const enemy=g.getMonsterEntries('opponent');
  const power=e=>e.card.position==='defense'?e.card.getDef():e.card.getAtk();
  const visible=enemy.filter(e=>!e.card.isSetFaceDown).sort((a,b)=>power(b)-power(a));
  const atk=best.card.getAtk();
  const lethal=visible.find(e=>e.card.position==='attack'&&atk-power(e)>=g.opponentLP);
  if(lethal)return [best,lethal];
  const target=visible.find(e=>atk>power(e));
  if(target) {
    const source=target.card.position==='defense'?ready.find(e=>e.card.getAtk()>power(target)):best;
    return [source,target];
  }
  const hidden=enemy.find(e=>e.card.isSetFaceDown);
  if(hidden && atk>=900)return [best,hidden];
  // L'égalité ATK/ATK peut ouvrir une attaque directe. L'égalité ATK/DEF
  // laisse le défenseur en place. Ne jamais parier sur cette seconde ligne.
  if(enemy.length===1 && ready.length>1 && visible[0]?.card.position==='attack'
    && atk>0 && atk===power(visible[0]))return [best,visible[0]];
  return null;
}

export function tempoPilot(command,decide,M) {
  const balanced=balancedPilot(command,decide,M);
  let progress, lastLP;
  return {
    attack,
    decide:balanced.decide,
    command(g,a,used) {
      // Ne pas compter les décisions successives d'un même tour comme des
      // tours d'attente. Seuls les LP publics et le compteur de tours servent.
      const lp=g.playerLP+g.opponentLP;
      if(lp!==lastLP || g.turnCount<progress) {
        progress=g.turnCount;
        lastLP=lp;
      }
      const ordinary=balanced.command(g,a,used);
      if(!a.canBattlePhase || !g.playerExtraDeck.some(is(ultimate))
        || ordinary?.kind==='SELECT_ACTIVATE' || ordinary?.kind==='SELECT_SPELL_SET')return ordinary;
      const own=g.getMonsterEntries('player').map(e=>e.card);
      const enemy=g.getMonsterEntries('opponent');
      const power=Math.max(0,...enemy.map(({card})=>card.isSetFaceDown?1800:
        card.position==='attack'?card.getAtk():card.getDef()));
      const active=own.filter(c=>c.position==='attack');
      const stalled=g.turnCount-progress>=6 || g.turnCount>=36;
      const offered=kind=>a.nativeActions.filter(x=>x.kind===kind&&!used.has(kind+'/'+x.cardUid))
        .sort((a,b)=>b.card.getAtk()-a.card.getAtk());
      const summons=offered('SELECT_SUMMON');
      const flips=offered('SELECT_POS_CHANGE').filter(x=>x.card.position==='defense');
      const materials=[...g.playerHand,...own].filter(is(dragon)).length;
      const prepared=materials>=2 || (materials===1&&g.playerHand.some(is(poly)));

      // Un terrain libre peut être décisif, même avec un petit attaquant.
      if(!enemy.length) {
        const reach=g.opponentLP-active.reduce((sum,c)=>sum+c.getAtk(),0);
        if(reach>0) {
          const finish=[...flips,...summons].find(x=>!is(dragon)(x.card)&&x.card.getAtk()>=reach);
          if(finish)return finish;
          if(!g.opponentSpells.some(Boolean)&&g.turnCount>=36) {
            const extra=flips.find(x=>x.card.getAtk()>=800);
            if(extra)return extra;
            const striker=summons.find(x=>!is(dragon)(x.card)&&x.card.getAtk()>=800);
            if(striker)return striker;
          }
        }
      }
      if(!stalled || active.some(c=>c.getAtk()>power))return ordinary;
      // Si la recette avance, accorder plus de temps au troisième Dragon.
      // Une fois le tour 48 atteint, il reste au plus douze Battle Phases.
      if(g.turnCount<48 && prepared)return ordinary;
      // Un petit attaquant peut amener l'adversaire à engager ses monstres
      // face à Force de Miroir. Il reste libre d'ignorer cette ouverture.
      if(power>0 && !active.length && own.some(c=>c.position==='defense'&&c.getDef()>=power)
        && g.playerSpells.some(is(mirror))) {
        const scout=summons.find(x=>!is(dragon)(x.card)&&!is(kuriboh)(x.card));
        if(scout)return scout;
      }
      const flip=flips.find(x=>x.card.getAtk()>power && x.card.getAtk()>=1300);
      if(flip)return flip;
      const blue=summons.find(x=>is(dragon)(x.card)&&x.card.getAtk()>power);
      if(blue)return blue;
      return ordinary;
    }
  };
}
