# Cartes et Duel V34 • 26 décembre 2026

Comparaison avec la V33 (`b01428d`). Les pourcentages décrivent les cas de chaque ligne. Les tests de combat, de calcul des dommages et de défense couvrent ensemble 152 Duels préparés dans le moteur natif avec le profil TCG. La V33 réussissait 60 de ces situations (39,47 %). La V34 en réussit 152 (100 %), dont les 60 précédentes.

| Contrôle | V33 | V34 |
|---|---:|---:|
| 1. Séquences de cinq attaques | 32/52 (61,54 %) | 52/52 (100 %) |
| 2. Modifications des statistiques et calcul des dommages | 28/68 (41,18 %) | 68/68 (100 %) |
| 3. Historique complet des échanges de contrôle Xyz | 0/280 | 280/280 (100 %) |
| 3. Matériels et résultat du transfert conformes | 280/280 | 280/280 (100 %) |
| 4. Défense sur quatre Chaînes avec défausse, LP et Sacrifice | 0/32 | 32/32 (100 %) |
| 5. Titres français consultables, annonces comprises | 14 234/14 356 | 14 234/14 356 (99,15 %) |
| 5. Terrains illustrés | 339/344 | 339/344 (98,55 %) |
| 6. Temps médian du rendu à 1 440 px sur SwiftShader | 135 ms | 119 ms (−11,85 %) |
| 7. Signaux dédiés aux arrivées en Zone Monstre depuis le bannissement | 0/3 | 3/3 (100 %) |
| 7. Signatures sonores du répertoire | 103 | 106 |
| 8. Reprise avant et après réponse sur quatre Maillons | 82/92 (89,13 %) | 92/92 (100 %) |

## 1. Prévoir cinq attaques

Dans 40 Duels, un monstre peut attaquer les quatre défenseurs pour libérer une attaque directe à 4 500 points pour son allié. Le résultat passe de 20 à 40 succès. Dans les 12 autres, cinq attaquants différents doivent infliger ensemble 6 950 points. Les 12 réussites sont conservées.

L’ordinateur réévalue les choix proposés par le moteur. Il réutilise le résultat des sous-ensembles indépendants. Pour les situations dynamiques, chaque premier couple attaquant-cible dispose de 1 600 nœuds de recherche ou de 128 au-delà de 16 couples possibles. Ce plafond peut écarter une meilleure suite.

Sur un Terrain de six monstres contre six, le coût CPU moyen du choix d’une attaque ordinaire passe de 5,465 à 0,981 ms et celui d’une attaque multiple de 7,070 à 2,338 ms. Le banc mesure le fil JavaScript de Node, avec 15 échauffements et 80 décisions par position. Le moteur, les animations et les autres étapes du tour sont exclus.

## 2. Calcul des dommages

L’ordinateur réévalue les changements d’ATK et de DEF avant de payer un coût et tient compte de certaines modifications adverses. Les contrôles vérifient le montant des LP, les Maillons au calcul et la survie. Douze cas résolvent deux Maillons, dont huit avec deux déclenchements obligatoires. Les cartes comprennent Sanga, Kazejin, Suijin et Injection Fairy Lily. Les tests explorent aussi des seuils de dégâts létaux. Le moteur natif détermine les actions légales et applique les scripts des cartes.

## 3. Matériels Xyz et mobile

Les 280 Duels couvrent deux ou trois changements de contrôle dans une même Chaîne. Le jeu enregistre les Maillons dans l’ordre de résolution et suit les deux monstres. Le journal distingue 160 transferts, 80 interruptions avec un départ et 40 avec deux départs. Une zone réoccupée ne rétablit pas une cible perdue.

Dans Chromium à 320, 390 et 1 440 px, le sélecteur conserve les noms longs sur les 15 libellés contrôlés. Les neuf boutons mesurent au moins 44 px dans chaque dimension. Le contrôle comprend la reprise du choix sur le plateau. Les essais de transfert simple avec WebGL et en vue compacte vérifient l’ordre et le nombre des Matériels après confirmation.

## 4. Défendre sur quatre Chaînes

Le scénario utilise une défausse, deux paiements de la moitié des LP (8 000 → 4 000 → 2 000) et un Sacrifice. L’IA choisit parmi les monstres proposés celui qui a le moins d’ATK dans les cas contrôlés. Elle garde deux monstres après la quatrième Chaîne. Les 32 variantes changent de camp, de placement, d’ordre et de carte de contre. Les activations annulées passent de 96/128 à 128/128. Cette mesure porte sur des séquences préparées. Elle ne suppose aucune connaissance de la main adverse.

## 5. Références, titres français et Terrains

La Bibliothèque distingue **Sans titre français · CID à revérifier** et **Sans titre français · CID à confirmer**. Les deux filtres et l’export CSV ont été vérifiés à trois largeurs. Lors du contrôle du 26 décembre, la base française de Konami n’a donné aucun titre pour les 116 identifiants connus. Une fiche française témoin était accessible. Six entrées n’ont pas de CID confirmé. Les deux index complémentaires interrogés n’ont apporté aucun nouveau titre. Huit des 122 fiches en attente concernent le périmètre TCG.

Le contrôle par numéro, édition et CID dans les fichiers locaux et 80 archives n’a identifié aucune nouvelle référence exploitable. Les 1 375 images distribuées se décodent avec les mêmes empreintes. Le jeu conserve les 406 faces complètes et 92 illustrations recadrées, soit **498/14 356 cartes (3,47 %)**. Les Jetons ont 143/240 visuels (59,58 %). Les fiches sans visuel restent textuelles.

Les 339 projections existantes sont vérifiées, dont les 329 Terrains du périmètre TCG. Les cinq fiches ci-dessous restent sans illustration. Les 75 essais de placement de fichiers temporaires vierges couvrent cinq caméras et trois tailles d’écran. Ces fichiers restent exclus de la distribution.

| Terrain | Édition | CID |
|---|---|---:|
| Capsule Monster Chess | VJMP-JP291 | 23409 |
| Reindsurm Carnation | IMPH-JP056 | 23867 |
| The Deep Forest of the White Crow | IMPH-JP059 | 23870 |
| Salamangreat Shrine | IMPH-JP062 | 23873 |
| Autumn | IMPH-JP071 | 23882 |

## 6. Poses et rendu

Les 105 monstres et 143 Jetons disposant d’une référence locale sont vérifiés en attaque et en défense. Les 496 poses conservent leurs données géométriques, soit 4 365 232 triangles cumulés. Quatre actions et trois instants par action donnent 5 952 échantillons d’animation. Le test vérifie les valeurs numériques et le retour au repos. Il ne valide pas la ressemblance artistique. Aucun nouveau modèle ni personnage n’a été créé. Le plateau conserve ses illustrations et ses repères lumineux.

Le rendu du sol limite les calculs des ombres à la projection des dix objets qui en produisent, avec une marge de filtrage. Les 15 vues des cinq caméras à trois largeurs gardent les mêmes pixels. Les 12 comparaisons avec zéro, une, six ou douze réactions conservent aussi leurs empreintes. Les douze repères ajoutent deux appels de dessin.

| Six réactions en parallèle | V33 | V34 |
|---|---:|---:|
| 320 px | 23,8 ms | 22,9 ms |
| 390 px | 29,1 ms | 25,2 ms |
| 1 440 px | 135 ms | 119 ms |

Médianes de 24 images par largeur et version, en deux passages dans l’ordre V33, V34, V34, V33. Chromium utilise SwiftShader avec lecture synchrone sur un hôte partagé. Le rendu à 1 440 px reste lent dans cet environnement. Un téléphone et un GPU physique restent à mesurer.

## 7. Retours du bannissement

Les traînées relient la pile publique aux destinations confirmées. Un retour temporaire sans Invocation se distingue d’une Invocation Spéciale individuelle ou en groupe. Le jeu regroupe les arrivées par pile d’origine. Le mixeur accepte les signaux des deux camps dans la même fenêtre audio et évite les doublons d’une même pile. Le journal conserve les positions publiques. Aucune identité bannie face cachée ne déclenche ces signaux.

Les 24 situations natives testées depuis les deux camps couvrent sept cartes, 90 arrivées et jusqu’à dix zones simultanées. Les 33 groupes comprennent huit Invocations individuelles, 23 vagues et deux retours sans Invocation. Les captures WebGL vérifient trois instants de chaque groupe, soit 99 images de contrôle. Les 24 mixages Web Audio contiennent les 33 signaux attendus, dont neuf essais avec deux piles. Le niveau de crête reste inférieur à 0,086 sur une échelle de 0 à 1.

## 8. Reprendre après une décision

Quatre variantes associent Monster Reborn, Raigeki Break, Contrôleur d’Ennemi et Livre de la Lune. Les 46 reprises avant une décision restent valides. Après confirmation, les succès passent de 36 à 46, avec quatre options, deux Sacrifices et quatre positions supplémentaires. Les contrôles comparent la suite des questions, les LP, le Terrain et le journal. Le jeu conserve le dernier point de reprise.

Les Chaînes de neuf Maillons donnent 68 reprises réussies sur 68, dont 36 fenêtres de priorité et 16 confirmations de chaque camp. Onze parcours Chromium vérifient 21 confirmations et sept sélections en cours. Les contrôles de sélection et de reprise en navigateur ont utilisé des compilations intermédiaires de cette version.

## Vérification de la version

Les 6 005 tests de 295 fichiers ont réussi, sans échec, annulation ni test ignoré. Le contrôle de démarrage a chargé, interrogé et libéré les 14 356 entrées, dont 13 849 TCG. La compilation finale a passé les six parcours Xyz à trois largeurs avec et sans WebGL. L’audit npm a signalé zéro vulnérabilité. Le tableau de bord conserve 34 indicateurs au maximum sur 52 (65,38 %). Cette proportion ne permet pas de déduire la couverture de toutes les règles TCG ni la fidélité visuelle globale.

## Reproduire les contrôles

Depuis le dépôt, avec Node 24, Python, Chromium et Playwright pour les parcours en navigateur.

```sh
npm run build
npm run audit:progress
npm run audit:field-assets
npm run audit:security
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-five-attacks.mjs
node scripts/benchmark-native-battle-plans.mjs
node scripts/audit-native-effect-resume.mjs
node scripts/audit-native-chain-resume.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-hologram-buffers.mjs --references
node --test --test-isolation=none test/native-field-returns.test.js test/duel-sound-cues.test.js test/real-duel-scene-shadows.test.js
python3 scripts/audit-french-library.py --output ../titres
python3 scripts/audit-board-xyz.py --transfer long --no-webgl --width 390 --width 1440 --width 320 --output ../xyz
python3 scripts/audit-board-xyz.py --transfer interrupt --no-webgl --width 390 --width 1440 --width 320 --output ../interruptions
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-board-order.py --resume --width 390 --width 1440 --output ../ordre
python3 scripts/audit-board-duel-events.py chain --resume --width 390 --width 1440 --output ../chaine
python3 scripts/audit-active-duel-resume.py --output ../reprise
```

## Huit priorités suivantes

1. Mesurer puis étendre les séquences à six attaques avec remplacement de cible.
2. Tester les effets obligatoires et facultatifs au même instant en fin de Damage Step.
3. Vérifier les transferts Xyz quand une zone se remplit à nouveau après un départ en Chaîne.
4. Comparer les coûts de plusieurs réponses quand une carte peut être conservée pour le tour suivant.
5. Revérifier les cinq Terrains et les 122 titres lors de nouvelles publications, avec validation des identifiants.
6. Mesurer le rendu sur GPU et téléphone, puis cibler les images les plus lentes à 1 440 px.
7. Étendre les effets groupés aux Invocations simultanées depuis le Cimetière.
8. Tester les interruptions de sauvegarde pendant une résolution suivie d’une nouvelle Chaîne.
