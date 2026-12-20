# Duel 2.5D · V23 du 20 décembre 2026

La version suit 52 indicateurs dans le jeu, dont 34 atteignent leur objectif. Le classeur complète ces mesures par des contrôles de duel et de références. Sur ses 60 indicateurs, 40 sont à 100 %, contre 36 sur 55 en V22. Les dénominateurs évoluent et les domaines se recoupent. Ces mesures ne permettent pas de déduire un taux de fidélité globale.

## Chaînes sur le plateau

Des flèches indiquent la direction de chaque effet ciblé entre deux zones publiques fixes. Sur mobile, le bouton « VUE » du panneau de chaîne donne directement accès à la caméra, même quand les réponses viennent de la main. Le tracé se recalcule d’après les positions projetées à l’écran, y compris au changement de vue et au défilement. Les numéros des Maillons et le journal restent disponibles. Un déplacement, une annulation, la résolution ou la réinitialisation du Duel retire les tracés concernés. Les piles et les mains ne reçoivent aucun repère individuel. Les flèches laissent passer les clics et le déplacement est désactivé si le système demande une réduction des animations.

Pour déclarer un nom, la recherche accepte les titres japonais, leurs lectures, les alias documentés et les identifiants de série. Essayez 青眼の白龍 ou PID 3301001. La liste est construite à partir des réponses déjà autorisées. Aucune recherche n’ajoute de réponse au moteur. Une carte traitée comme Umi conserve le code de réponse correspondant, y compris si on la recherche via une autre impression.

## Résultats de jeu

| Contrôle | V22 | V23 |
| --- | ---: | ---: |
| Récupérations simultanées correctes pour six Fusions El Shaddoll | 0/120 scénarios | 120/120 |
| Cartes récupérées dans les mêmes essais | 0/180 | 180/180 |
| Coexistence avec un Terrain dans la zone adverse | Non mesurée | 344/344 |
| Liens retrouvés dans le sens génératrice vers Jeton | Non mesurés | 429/429 |
| Jetons dont la désignation figure dans un effet en français | Non mesurés | 239/240 |
| Même recherche pour les Jetons marqués TCG par le moteur | Non mesurée | 235/235 |
| Recherche japonaise avec alias identifié | 14 324/14 356 | 14 326/14 356 |

### Six effets de récupération

Les essais couvrent les 15 paires de Fusions, les deux ordres, les deux contrôleurs et les deux situations avec ou sans Corbeau D.D. Auparavant, l’IA renonçait aux deux effets proposés simultanément. Elle les active maintenant en choisissant deux cibles distinctes lorsque le moteur les propose. Deux exemplaires d’une même carte au Cimetière restent deux cibles distinctes. Dans les 60 essais où Corbeau D.D. bannit une cible, l’autre effet peut encore récupérer la sienne. Les décisions humaines et la résolution des effets sont confiées au moteur natif. Ces essais se limitent aux six effets de récupération ciblés.

### Deux Zones Terrain

Le relevé couvre 344 duels avec Land Flipping. Il vérifie les changements de contrôle, le retour au Cimetière du propriétaire, le décor visible et les variations d’ATK et de DEF avec Mountain et Yami. Les cas particuliers incluent Fire King Island et Magical Mid-Breaker Field. Les 688 poses et les 687 remplacements par règle sont comptés séparément. Les 344 cas ne couvrent pas toutes les paires possibles de Terrains.

L’IA tient désormais compte des Zones Terrain publiquement ciblées à chaque Maillon pour les protections de Multi-Universe et Autumn. Elle conserve sa carte au Cimetière si seul le Terrain adverse est ciblé. Si la chaîne ne comporte aucune cible publique et que l’IA contrôle un Terrain, elle garde son comportement précédent.

## Jetons et identités

L’option « Par génératrice » de l’Atlas permet de rechercher 243 cartes par nom, numéro, CID ou édition et de parcourir les Jetons associés. Le relevé recense 1 189 références d’édition, 264 liens directs, 161 liens par alias et quatre liens de variantes. Les 239 mentions en français représentent 196 noms différents. Les pluriels et les homonymes sont conservés. Wyvern Token, lié à Guivre, reste en anglais. Le nom dans un effet peut différer de celui imprimé sur un Jeton de collection.

Le [titre de la fiche japonaise de KONAMI](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=21580&request_locale=ja) est WINDS OF VICTORY. La désignation japonaise de Tyler the Great Warrior est un [alias communautaire](https://yugipedia.com/index.php?curid=15713). Elle est isolée dans les colonnes d’alias et ne crée aucun CID. Les 30 autres recherches sur les fiches japonaises sont restées sans résultat. Les six CID non confirmés et les 122 entrées sans terme français restent à vérifier.

La liste Advanced intégrée date du 19 octobre 2026 avec son entrée différée du 11 novembre. Les sorties régionales depuis le 8 octobre n’ont pas toutes été revues. Les titres annoncés ne changent aucune autorisation de jeu.

## Contrôles et reproduction

Les 5 418 tests Node des 266 fichiers de test ont réussi sans omission. Les journaux, les groupes exécutés, les empreintes des fichiers et les rapports du navigateur sont fournis avec les contrôles V23. Les essais du navigateur utilisent les commandes publiques du jeu compilé. Pour la chaîne à deux Maillons, les positions de départ et d’arrivée ont été contrôlées dans les vues Compacte, Arène et Réelle sur des écrans de 320, 390 et 1 440 pixels. Le choix de réponse reste actif pendant chaque changement de vue.

```sh
npm run build
npm run audit:field-assets
npm run audit:progress
node scripts/audit-field-coexistence.mjs > coexistence.json
node scripts/audit-reference-distribution.mjs > references.json
node scripts/audit-catalogue-start.mjs 1/2 > start1.json
node scripts/audit-catalogue-start.mjs 2/2 > start2.json
node --test --test-isolation=none tests/native-shaddoll-chains.test.mjs tests/native-field-coexistence.test.mjs test/public-chain-board.test.js
python3 scripts/audit-board-duel-events.py chain --width 1440 --width 390 --width 320
python3 scripts/audit-board-announce.py
python3 scripts/audit-token-atlas.py
```

Les 14 356 entrées ont atteint la première décision du moteur sans nouvelle tentative, dont 13 849 du catalogue TCG. Le contrôle a ensuite fermé chaque partie. Il ne valide pas les effets à lui seul. Les 1 375 fichiers visuels, miniatures et variantes comprises, sont inchangés par rapport à la V22. Le catalogue contient 406 faces complètes et 92 illustrations recadrées. Les 13 858 cartes sans image, les 97 Jetons sans visuel propre et les cinq Terrains sans illustration conservent leurs fiches textuelles. Aucun nouveau dessin ni modèle 3D de substitution n’a été ajouté.

## Suite

1. Vérifier les chaînes qui combinent plusieurs familles d’effets obligatoires et facultatifs, en particulier après un déplacement de cible.
2. Tester les protections de Terrain lors des destructions sans cible et des redirections en cours de chaîne.
3. Revoir les titres et identifiants en attente à chaque publication de la base officielle. Conserver les emplacements sans image jusqu’à la disponibilité de références fournies et vérifiées.
