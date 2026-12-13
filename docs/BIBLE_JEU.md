# Yu-Gi-Oh! 2.5D Hologram Duel Simulator — Bible du jeu

**Version documentaire :** 1.0 · **Date :** 13 décembre 2026  
**Périmètre :** simulateur de duel solo à vues classique, arène et holographique.  
**Statut :** consolidation des idées retrouvées et du README courant. Les quantités et couvertures mentionnées sont celles du corpus documenté ; cette bible ne certifie pas toutes les règles ni toutes les cartes.

## 1. Intention fondatrice

Les demandes de juillet 2026 visaient un duel respectant ses règles et une **Vue Réelle** rappelant les arènes holographiques de l'anime : console du joueur, plateau central, adversaire et monstres projetés dans un décor dynamique.

La Vue Réelle devait être activée volontairement. Le passage d'une présentation à l'autre devait conserver un seul état de jeu, sans réinitialisation ni duplication. Le dépôt actuel prolonge ce principe avec une vue Compacte initiale, une Arène et une Vue Réelle chargée à la demande.

## 2. Promesse et piliers

**Promesse :** jouer une partie compréhensible et fidèle à son moteur de règles, tout en regardant les cartes prendre corps dans une arène.

1. **Un moteur arbitre le duel.** Phases, coûts, cibles, matériaux et résolution proviennent de son état.
2. **Une partie, plusieurs vues.** La présentation change ; les décisions et ressources restent identiques.
3. **Le spectacle suit la résolution.** Invocation, attaque et terrain se mettent en scène après les événements appropriés.
4. **L'information privée reste privée.** Une carte cachée ne révèle pas son identité dans les éléments de présentation.
5. **La fidélité est mesurée.** Donnée, effet exécutable, parcours exercé et modèle fidèle sont des états distincts.

## 3. Boucle de joueur

Choisir son mode → préparer Main, Extra et Side selon les règles de ce mode → sélectionner un profil d'adversaire et une apparence → lancer le duel → examiner les décisions disponibles → jouer, répondre et résoudre → consulter résultat et progression → modifier son deck ou poursuivre un Match.

Le constructeur et le jeu partagent les mêmes identités de cartes. La lecture d'une carte dans le catalogue ne signifie pas automatiquement que toutes ses interactions sont implémentées ou vérifiées.

## 4. Modes et règles

| Mode actuel documenté | Rôle |
| --- | --- |
| TCG Advanced strict | validation selon le profil et la liste de référence intégrés au dépôt |
| Duel libre | moteur natif avec un pool plus large et sans liste Forbidden/Limited |
| Anime Sandbox | moteur JavaScript historique et expérimentation dans son périmètre propre |

Le README décrit EDOPro en WebAssembly et les scripts Project Ignis pour les deux premiers modes. Le Sandbox reste une voie distincte. Un résultat exercé dans l'un ne certifie pas automatiquement les deux autres.

La liste Advanced intégrée mentionnée dans le README est datée du 21 septembre 2026. C'est une référence versionnée du projet, pas une affirmation de liste officielle la plus récente.

Le périmètre courant comprend duel unique, Match au premier à deux victoires en strict et parcours original de douze défis. Les parties nulles, la préparation du Side et le chronomètre optionnel doivent conserver leurs règles spécifiques.

## 5. Décisions et lisibilité

L'interface doit permettre de reconnaître phase courante, actions possibles, coût à payer, cible, matériau, zone et confirmation finale. Une décision issue d'une chaîne ne doit pas réutiliser une sélection devenue périmée.

Les invocations Normal, Fusion, Rituel, Synchro, Xyz, Pendule et Link appartiennent au périmètre de règles recherché dans les conversations. Leur présentation doit correspondre à la procédure réellement proposée par le moteur. Les procédures particulières doivent être suivies par scénarios nommés avant d'être annoncées comme entièrement couvertes.

Le journal et les retours visuels expliquent ce qui vient de se résoudre. L'accessibilité d'une décision prime sur le mouvement d'une caméra ou une animation de monstre.

## 6. Vues et environnement

La demande du 24 juillet 2026 fixe trois règles majeures :

- la Vue Réelle s'active par un choix du joueur ;
- elle consomme le même état que la vue classique ;
- le décor de Terrain suit une activation résolue.

Une carte de Terrain posée face verso, encore en chaîne ou dont l'activation est annulée ne remplace donc pas le décor comme si elle était active. Le retrait et le remplacement restaurent l'environnement approprié.

Les environnements sont associés à des identifiants canoniques dans un registre extensible avec repli. La Clairière KaibaCorp et la Grotte/Ruines servent de décors de base documentés. Les thèmes initiaux évoquaient notamment Yami, Umi, Forest, Mountain, Sogen, Wasteland et une ambiance Toon ; un thème visuel ne modifie jamais le type ni les règles réelles de la carte qui l'inspire.

## 7. Hologrammes et fidélité artistique

La direction initiale évoque l'anime et l'esthétique KaibaCorp des années 2000, en volumes stylisés lisibles. Les cartes restent inspectables. Le plateau et les actions disponibles ne doivent pas disparaître derrière les hologrammes.

Le README décrit un travail sur avatars, Jetons, monstres et 339 environnements de Terrain, avec références et audits. Ces volumes restent des interprétations stylisées ; les parties cachées ou insuffisamment référencées ne deviennent pas une fidélité 1:1 certifiée.

Une fiche de production doit distinguer identité de carte, illustration d'édition, modèle, poses, matériaux et effets. Plusieurs impressions d'une même identité ne doivent pas créer des règles différentes sans justification.

## 8. Avatars et collection

Le catalogue décrit 192 avatars stylisés des huit séries et une collection locale débloquée par duels, victoires, médailles et missions. La silhouette du joueur suit le personnage choisi, indépendamment du deck.

L'Atlas des Jetons sépare identités de jeu, illustrations et éditions physiques documentées. Un Jeton jouable naît d'une action du moteur ; sa consultation dans l'Atlas ne le place pas arbitrairement sur le terrain.

Les poses de victoire, défaite, match nul, invocation ou dégâts doivent suivre les événements publics. Un effet visuel différé est annulé lorsque l'action de jeu qui devait le produire ne se résout pas.

## 9. Narration et progression

La progression actuelle s'appuie sur les défis solo, les médailles, les apparences et les records locaux. Les decks inspirés de Kaiba, Yugi et Joey ne sont pas présentés comme une reproduction exhaustive de chaque deck de chaque épisode.

Les anciens échanges envisageaient journaux, replays, spectateur et réseau. Ces pistes doivent rester séparées de la livraison actuelle : le README annonce du solo contre IA, et le protocole WebRTC présent ne constitue pas un multijoueur complet.

Aucune campagne nouvelle issue d'un autre projet Yu-Gi-Oh ou de Tiffany n'est importée dans cette bible.

## 10. Interface, sauvegarde et confort

Clavier, souris, glisser-déposer et tactile permettent de consulter les zones publiques et de répondre aux choix. Préférences audio et réduction des animations adaptent la mise en scène.

La sauvegarde conserve préférences, constructeur, collection et état de Match entre deux duels selon le périmètre documenté. La sauvegarde intégrale d'un duel en cours reste hors périmètre annoncé. L'écran de reprise doit donc préciser ce qui sera retrouvé.

Les mains et cartes adverses cachées restent anonymisées dans le DOM et dans les événements de présentation. Une vue spectaculaire n'obtient pas une copie indiscrète de l'état privé.

## 11. Production et acceptation

- Changer de vue ne modifie pas les points de vie, cartes, chaînes ou décisions.
- Poser ou annuler un Terrain ne déclenche pas son décor actif.
- Les choix de coûts, matériaux, cibles et zones suivent ceux du moteur.
- Les identités cachées restent absentes des informations accessibles à l'adversaire.
- Une attaque annulée ne conserve pas un impact visuel trompeur.
- Un Match repris retrouve le Side et le contexte documentés.
- Chaque couverture de règles cite un scénario, et les interactions non exercées restent identifiées.
- Les modèles conservent leurs références et leur degré de fidélité.

La priorité est de fermer les écarts entre règle, choix d'interface et représentation. Ajouter un volume de cartes ou de modèles ne remplace pas cette vérification.

## Sources

- Demandes utilisateur des 19 et 24 juillet 2026 : règles complètes, vues partagées, activation volontaire et résolution des Terrains.
- [README — modes, vues, collection, couverture et limites](../README.md)
- [Couverture des règles — document de référence](../RULES_COVERAGE.md)
- [Audit des références de Terrain — document de référence](../TERRAIN_REFERENCE_AUDIT.md)

Le README a été lu pour cette consolidation ; les deux derniers documents sont les entrées de maintenance spécialisées qu'il référence.
