// Vue de décision du comparatif Fusion. Les références d'une cible Posée
// se limitent à sa zone. Le moteur vérifie la cible au moment de l'attaque.
const back=Object.freeze({isSetFaceDown:true});

export function fusionView(game) {
  return Object.freeze({
    get turnCount(){return game.turnCount;},
    get playerLP(){return game.playerLP;},
    get opponentLP(){return game.opponentLP;},
    get playerExtraDeck(){return game.playerExtraDeck;},
    get playerHand(){return game.playerHand;},
    get playerSpells(){return game.playerSpells;},
    get playerFieldSpell(){return Boolean(game.playerFieldSpell);},
    get playerGraveyard(){return game.playerGraveyard;},
    get opponentGraveyard(){return game.opponentGraveyard;},
    get opponentSpells(){return game.opponentSpells.map(Boolean);},
    get chain(){return {links:{length:game.chain.links.length}};},
    get pendingNativeDecision(){
      const {type,forced,can_finish,count}=game.pendingNativeDecision;
      return {type,forced,can_finish,count};
    },
    getMonsterEntries(side) {
      if(side==='player')return game.getMonsterEntries(side);
      return game.getMonsterEntries('opponent').map(({zoneType,zoneIndex,card})=>({
        zoneType,zoneIndex,card:card.isSetFaceDown?back:card
      }));
    }
  });
}
