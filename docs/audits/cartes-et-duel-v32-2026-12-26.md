# Cartes et Duel V32 • 26 décembre 2026

La comparaison prend la V31 (`897e1f3`) comme référence. Chaque pourcentage décrit le lot de la ligne. Les 204 duels testent des décisions de combat et des réponses précises. La couverture de l’ensemble des interactions du TCG reste inconnue.

| Chantier et mesure | V31 | V32 |
|---|---:|---:|
| 1. Attaquer les deux monstres puis finir avec un allié | 25/56 (44,64 %) | 56/56 (100 %) |
| 1. Deuxième attaque sous condition et attaque alliée | 16/32 (50 %) | 32/32 (100 %) |
| 2. Modificateurs de dégâts et LP finaux | 16/40 (40 %) | 40/40 (100 %) |
| 2. Choix offensif face aux dégâts renvoyés | 6/12 (50 %) | 12/12 (100 %) |
| 3. Trajet et signal explicites de transfert Xyz | 0/96 (0 %) | 96/96 (100 %) |
| 3. Bon exemplaire attaché à la bonne pile | 96/96 | 96/96 (100 %) |
| 4. Chaînes successives avec dépenses et LP attendus | 8/64 (12,50 %) | 64/64 (100 %) |
| 5. Éditions personnelles conservées pour une carte | 1/3 (33,33 %) | 3/3 (100 %) |
| 5. Terrains avec leur illustration incluse | 339/344 | 339/344 (98,55 %) |
| 6. Appels de dessin avec six effets de piles | 51 | 38 (−25,49 %) |
| 7. Profils de récupération collective du Cimetière testés | 0/8 | 8/8 (100 %) |
| 7. Signatures sonores du répertoire de Duel | 81 | 94 |
| 8. Types de sélection partielle conservés | 5/8 (62,50 %) | 8/8 (100 %) |

## 1, 2 et 4 · Combat et réponses en Chaîne

Les décisions attendues passent de **71 à 204 sur 204**. L’IA compare jusqu’à trois déclarations à partir des informations publiques. Elle réévalue ses choix après chaque résolution. Le moteur natif reste responsable de la légalité des attaques, de la fenêtre de réponse, des coûts, des LP et du vainqueur.

- Le premier groupe couvre 14 monstres pouvant attaquer tous les monstres adverses et huit secondes attaques conditionnelles. Les vérifications supplémentaires du moteur portent sur 23 cartes dans 93 situations, dont quatre défenseurs, Absorption de Compétence, Macro Cosmos et la disparition de la dernière cible. Les 93 essais passent. Cette série inclut le cas du monstre qui doit être seul pour disposer de ses attaques supplémentaires.
- La Damage Step couvre notamment les dégâts perçants doublés de Chaos MAX, les dégâts réduits du Numéro 62 et les renvois d’Amazoness Swords Woman. Dans quatre duels, les 5 600 dégâts perçants sont mortels mais les 11 200 dégâts d’effet de Bye Bye Damage produisent un match nul. Le test vérifie les deux totaux de LP.
- Après une première Chaîne, une pioche adverse peut rendre Magic Drain moins fiable (48 essais). Dans 16 autres essais, deux cartes reçues grâce à The Gift of Greed permettent de payer Magic Jammer. L’IA tient compte du nombre public de cartes en main adverse et des réponses effectivement proposées.

Les cartes hors des listes de cette estimation et les suites de plus de trois déclarations nécessitent d’autres essais.

## 3 · Transfert directement sur le Terrain

Ouvrir la pile source, choisir le Matériel et vérifier la flèche vers le monstre destinataire. La confirmation envoie le choix au moteur. L’animation de transfert attend la confirmation du déplacement. Elle utilise les deux emplacements publics, sans exposer l’index d’un Matériel.

Les deux joueurs de départ, 12 paires de positions, deux directions et deux exemplaires donnent 96 duels avec LeVirtue Dragon et Numéro 71. Parmi eux, 48 utilisent une Zone Monstre Extra. Les tests de Performage Cup Tricker après le détachement par Numéro 61 vérifient séparément acceptation et refus.

Les six parcours Chromium avec et sans WebGL à 320, 390 et 1 440 px passent. Les 18 boutons mesurés font au moins 44 × 44 pixels CSS. Le choix transforme les piles de 2 + 2 en 3 + 1. Une nouvelle passe sur les trois largeurs en vue compacte vérifie la compilation finale après élargissement de la confirmation.

## 5 · Bibliothèque, éditions et Terrains

La Bibliothèque permet de choisir une variante puis **Utiliser en Duel**. La préférence, le remplacement et le retrait s’appliquent à l’édition choisie. Le test de concurrence conserve le fichier de la V31, ajoute deux autres éditions et rejette deux doublons. Le décompte de couverture reste celui d’une seule carte.

Sur 13 858 cartes sans image incluse, 13 551 acceptent au moins deux codes d’édition, 190 un seul et 117 aucun. Le contrôle a validé 69 336 clés carte-édition. Il vérifie la correspondance des identifiants. Le dessin d’un fichier personnel reste à vérifier par son propriétaire.

Les 1 375 fichiers graphiques de référence se décodent avec les mêmes empreintes qu’en V31. Le jeu inclut 406 faces complètes et 92 illustrations recadrées, soit **498/14 356 (3,47 %)**. Les Jetons disposent de 143/240 illustrations (59,58 %). Les 339 Terrains illustrés ont 339 fonds et profils de projection distincts. Les 329 Terrains du périmètre TCG contrôlé sont couverts.

| Terrain sans image fournie | Code d’édition | CID |
|---|---|---:|
| Capsule Monster Chess | VJMP-JP291 | 23409 |
| Reindsurm Carnation | IMPH-JP056 | 23867 |
| The Deep Forest of the White Crow | IMPH-JP059 | 23870 |
| Salamangreat Shrine | IMPH-JP062 | 23873 |
| Autumn | IMPH-JP071 | 23882 |

Les 75 essais de projection de ces cinq références utilisent des fichiers temporaires sur cinq caméras et trois tailles d’écran. Ils vérifient l’import et le placement. Aucune image de test ne figure dans le jeu. La recherche française couvre 14 234 entrées sur 14 356 (99,15 %), avec 122 titres à vérifier dont huit TCG.

## 6 · Charge de la Vue Réelle

Le réglage **Standard** reste le choix initial. Les géométries compatibles des marqueurs de Cimetière et de bannissement sont regroupées. Le scénario de six effets comprend deux départs au Cimetière, deux bannissements, un mélange et une révélation. Il passe de 51 à 38 appels de dessin et de 50 à 37 géométries avec 4 008 triangles. Les empreintes des pixels sont identiques dans les 12 comparaisons à 320, 390 et 1 440 px avec 0, 1, 3 et 6 effets.

Dans **Fluidité 3D**, choisir **Adaptatif** pour la prochaine Vue Réelle. La résolution du rendu WebGL est plafonnée à 2 073 600 pixels au repos, puis à 1 152 000 pixels à partir de quatre effets simultanés. Elle revient au réglage de repos à la disparition du dernier effet. Les cartes, le texte et les cibles tactiles conservent leurs dimensions.

Les 24 comparaisons à densité 2 passent. À 390 × 604, le rendu chargé passe de 530 010 à 235 560 pixels (−55,56 %). À 2 560 × 1 440, il passe de 8 294 400 à 1 150 524 pixels (−86,13 %). Le mode adaptatif échange de la finesse 3D contre une réduction du travail de rendu. La mesure sous Chromium avec SwiftShader ne permet pas de prédire le débit d’un téléphone physique.

## 7 · Sons, animations et journal

Une résolution peut renvoyer certaines cartes au Deck ou en main et d’autres à l’Extra Deck. Le journal, les sons et les effets comptent séparément les destinations confirmées. Les déplacements individuels de ces groupes restent silencieux. Le Cimetière conserve un seul repère public par camp et par destination.

Les 14 scénarios de récupération et de retour sont contrôlés depuis les deux points de vue. Les captures WebGL échantillonnent 13 profils dans 14 scènes, à trois instants chacune. Les 12 nouvelles signatures de déplacement et le signal du transfert Xyz portent le répertoire à 94. Les 30 effets de zone du HUD ont une représentation 3D. Ces nombres mesurent les motifs pris en charge, sans garantir une animation individuelle par carte.

## 8 · Reprendre un choix en cours

Les sélections partielles de cartes, Sacrifices, sommes et deux types de zones sont complétées par le classement des cartes, l’ordre des coûts et la répartition des compteurs. La reprise du classement vérifie les six pioches suivantes. Les essais de Chaînes à neuf Maillons reprennent aux Maillons 1, 3, 5 et 7, sur deux ouvertures et deux difficultés. Les 16 reprises retrouvent les mêmes choix, plateau, LP et journal.

Le test de charge du journal répète deux traces natives jusqu’à 96 Chaînes (864 Maillons). Les 64 lignes détaillées et les 180 messages publiés restent identiques. Ce test porte sur la restitution du journal. Les 96 Chaînes ne constituent pas une partie complète jouée en continu.

## Vérification

Les 5 910 tests passent, dont dix nouveaux cas de transfert vérifiés séparément. Le contrôle de démarrage initialise 14 356/14 356 cartes, dont 13 849 entrées TCG. Il vérifie la lecture et la fermeture du Duel. Les indicateurs du tableau de bord atteignent leur plafond pour 34 mesures sur 52. Chaque mesure a son propre dénominateur. Le format intégré est celui du 19 octobre 2026.

Exécuter depuis la racine du dépôt, avec Node 24, Python et Chromium pour les parcours navigateur.

```sh
npm run build
npm run audit:progress
npm run audit:field-assets
npm run audit:security
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-battle-outcomes.mjs
node scripts/audit-native-chain-resume.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-native-field-projection.mjs
python3 scripts/audit-board-xyz.py --transfer --width 390 --width 1440 --width 320 --output ../xyz
python3 scripts/audit-board-xyz.py --transfer --no-webgl --width 390 --width 1440 --width 320 --output ../compact
python3 scripts/audit-personal-editions.py --width 390 --width 1440 --output ../editions
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-board-counters.py --resume --width 390 --width 1440 --output ../compteurs
python3 scripts/audit-board-order.py --resume --width 390 --width 1440 --output ../ordre
python3 scripts/audit-board-duel-events.py chain --resume --width 390 --width 1440 --output ../chaine
python3 scripts/audit-board-duel-events.py simultaneous --resume --width 390 --width 1440 --output ../declencheurs
```

## Huit priorités suivantes

1. Étendre l’anticipation à quatre déclarations et aux changements de cible après un replay.
2. Vérifier les interactions entre plusieurs modificateurs de dégâts et les protections qui expirent en cours de combat.
3. Couvrir les transferts Xyz entre camps et les départs du destinataire en cours de Chaîne.
4. Tester les coûts variables et les réponses rendues impossibles par une défausse ou une annulation.
5. Exporter et réimporter les préférences d’édition, puis intégrer les cinq images de Terrain dès leur disponibilité.
6. Mesurer les temps de rendu sur appareils physiques et optimiser les vues avec plusieurs hologrammes animés.
7. Distinguer les retours du bannissement, les mélanges et les déplacements simultanés vers plusieurs piles.
8. Tester le rechargement à chaque Maillon d’une Chaîne longue et les interruptions pendant la confirmation d’une sélection.
