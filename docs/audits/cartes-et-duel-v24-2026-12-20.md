# Duel 2.5D · V24 du 20 décembre 2026

Le bilan compare la V24 avec la V23, révision `21f8ef3`. Les 52 indicateurs du jeu restent stables, dont 34 atteignent leur objectif. Les 60 indicateurs suivis dans le classeur V23 restent à 40 objectifs atteints. Quatre nouveaux groupes d’essais ont été rejoués dans les deux versions. À périmètre identique, la V23 réussit donc 40 objectifs sur 64 et la V24 en réussit 44. Ce décompte ne mesure ni la totalité des règles du TCG ni la fidélité graphique.

## Résultats comparables

| Essai | V23 | V24 |
|---|---:|---:|
| Déclenchements simultanés jusqu’à huit Maillons | 0/48 | 48/48 |
| Déclenchement facultatif isolé et choix des cibles | 2/8 | 8/8 |
| Protection de Terrain | 48/64 | 64/64 |
| Associations entre une édition et une carte déclarable en mode libre | 73 579/73 585 | 73 585/73 585 |

### Ordre des effets et disparition de cibles

Après la résolution de Trou Noir, chaque joueur a deux effets obligatoires, puis deux effets facultatifs. Le moteur proposait déjà ces effets. L’IA renonçait à activer Dragon et Ariel. Elle peut désormais les utiliser dans le groupe facultatif, en tenant compte des zones publiques et des cartes adverses visées par un effet de récupération. Le joueur humain reste libre de passer.

Les essais croisent six Fusions, deux joueurs possibles pour l’IA et les deux ordres de chaque paire d’effets facultatifs. Les huit Maillons sont résolus du dernier au premier. Dans 24 cas, Falco quitte le Cimetière avant la résolution d’Ariel. Les deux autres cartes ciblées sont bannies, sans nouvelle cible. Dans les 24 autres cas, Ariel bannit Falco et la Magie de Fusion avant leur récupération. Les contrôles portent sur les zones finales et les cibles choisies, y compris deux exemplaires de la même carte.

Dragon évite de détruire une carte alliée quand il peut passer et que la zone adverse est vide. Avant activation, une zone occupée ne garantit pas que son contenu soit ciblable. Le moteur détermine les cibles légales. La stratégie peut encore mal anticiper une protection individuelle.

### Protection de Terrain

Pour Multi-Universe et Autumn, le statut public de son propre Terrain indique à l’IA si la destruction est confirmée. Un emplacement visé peut avoir changé d’occupant entre l’activation et la résolution. Un effet peut aussi détruire sans cibler. Lorsque le statut est indisponible, la décision utilise les cibles publiques du Maillon en cours.

| Sous-ensemble | V23 | V24 |
|---|---:|---:|
| Destruction sans cible sur un Maillon | 16/24 | 24/24 |
| Ciblage direct sur un Maillon | 12/12 | 12/12 |
| Remplacement ou bannissement en Chaîne | 20/28 | 28/28 |

Dans 24 des 64 cas, une seconde destruction permet de vérifier que la protection reste disponible au bon moment. L’IA sauve alors son Terrain dans 24 cas, contre 8 précédemment. La série séparée de coexistence des deux Zones Terrain demeure à 344/344.

## Déclarer une carte et modifier le Side Deck

Dans la boîte de déclaration du plateau, essayez « Umi », « 7 », « Pot de Cupidité », « BLAR-FR10K » et « BLAREN10K ». Le jeu donne la priorité aux correspondances exactes, puis affiche les réponses partielles. Les homonymes restent sélectionnables. Saisir une requête ne confirme aucun choix. Les réponses possibles viennent exclusivement de la demande du moteur.

Sur les 13 803 titres français imprimés testés dans la déclaration TCG standard, 13 308 passaient avant les réponses partielles en V23. Les 13 803 passent maintenant en tête, en conservant les ex æquo. Aucun ne se trouve au-delà de la première page, contre 22 auparavant. Les 72 912 associations d’édition TCG aboutissent, dont les deux codes se terminant par 10K.

En mode libre, les numéros imprimés 59128241 et 19832229 permettent de retrouver les noms autorisés correspondants. Les ID provisoires et leurs variantes ne deviennent pas des réponses légales supplémentaires. Les 14 356 identités correspondent à 14 335 choix en libre. En TCG, les 13 849 identités correspondent à 13 831 choix. Les éditions communes expliquent aussi la différence entre 73 585 associations et 73 497 codes distincts.

Pendant le Match, la recherche dans ses propres cartes accepte les titres japonais, leurs lectures, les alias publiés et les PID. Le contrôle TCG porte sur les 13 833 titres japonais et 8 859 lectures disponibles, un alias et sa lecture ainsi que 552 associations à un PID. Le filtre conserve les emplacements et les doublons.

## Jetons et visuels

Les noms visibles sur les cartes, les projections, les menus, les annonces du journal et les fiches utilisent les noms attestés dans les effets français. L’inspecteur rappelle le nom d’origine et le numéro quand la traduction diffère. L’identité de la carte dans le moteur reste inchangée. Un effet qui en modifie le nom est prioritaire. Les variantes d’illustration d’un même Jeton restent distinctes.

Sur 240 Jetons, 239 ont un nom français attesté, dont les 235 marqués TCG dans la base. Wyvern Token reste en anglais. Le contrôle des titres utilise des requêtes préparées pour les 240 identités de chaque côté, soit 480 faces visibles et 480 dissimulations. Les deux parcours de duel dans le navigateur vérifient séparément les quatre Jetons Mouton de Bouc Émissaire et le Jeton Aventurier sans illustration propre. Après Trou Noir, les Jetons disparaissent sans être envoyés au Cimetière.

Le contenu graphique fourni demeure inchangé. Le catalogue contient 406 faces complètes et 92 illustrations recadrées. Les 13 858 autres cartes restent textuelles en l’absence d’import personnel. Les Terrains ont 339 images sur 344 et les Jetons 143 sur 240. Aucune illustration de génératrice ne remplace celle d’un Jeton. Aucune nouvelle carte ou modélisation n’a été créée.

## Reproduire les mesures

Avec les dépendances du projet installées, exécuter les commandes depuis la racine. Les scénarios de navigateur utilisent Python 3, Playwright et Chromium.

```sh
node --test --test-isolation=none tests/native-simultaneous-chains.test.mjs tests/native-field-protection.test.mjs tests/native-announcements.test.mjs tests/token-names.test.mjs test/match-side-search.test.js tests/public-card-attachments.test.mjs
node scripts/audit-announce-search.mjs --full
node scripts/audit-field-protection.mjs
node scripts/audit-field-coexistence.mjs
node scripts/audit-token-display.mjs
node scripts/audit-catalogue-start.mjs 1/2 > start1.json
node scripts/audit-catalogue-start.mjs 2/2 > start2.json
npm run audit:field-assets
npm run audit:progress
npm run build
python3 scripts/audit-token-duel.py --output ../jetons-mouton
python3 scripts/audit-token-duel.py --scenario adventurer --output ../jeton-aventurier
python3 scripts/audit-board-announce.py --output ../declarations
python3 scripts/audit-board-duel-events.py chain --width 390 --width 320 --width 1440 --output ../chaines
```

Le contrôle d’initialisation atteint la première décision du moteur pour 14 356 cartes en autant de duels indépendants. Il ferme chaque instance et vérifie que la carte lue est celle attendue. Les suites de jeu vérifient des effets particuliers. Ces mesures n’établissent pas que tous les effets fonctionnent dans toutes les interactions.

## Suite

1. Étendre les décisions d’activation aux protections contre le ciblage déjà visibles et tester les cas avec plusieurs effets de remplacement concurrents.
2. Tester les déclenchements simultanés impliquant la main ou d’autres zones privées tout en préservant la confidentialité des cartes.
3. Vérifier les impressions encore sans CID, les cinq illustrations de Terrain absentes et la désignation française de Wyvern Token à partir de sources autorisées.
