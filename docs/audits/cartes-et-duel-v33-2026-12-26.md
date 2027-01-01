# Cartes et Duel V33 • 26 décembre 2026

Référence de comparaison V32, commit `c86ba64`. Chaque taux correspond aux cas de la ligne. Les 168 essais de combat et de décision utilisent le moteur natif. Les 240 duels de transfert Xyz vérifient indépendamment les piles et les informations présentées au joueur.

| Mesure | V32 | V33 |
|---|---:|---:|
| 1. Séquences d’attaques et changements de cible | 58/108 (53,70 %) | 108/108 (100 %) |
| 2. Protections et dégâts cumulés | 12/36 (33,33 %) | 36/36 (100 %) |
| 3. Trajet Xyz présenté dès le choix ou interruption signalée | 0/240 | 240/240 (100 %) |
| 3. Identité et ordre des Matériels après résolution | 240/240 | 240/240 (100 %) |
| 4. Contres, coûts et cartes en main conformes au résultat attendu | 0/24 | 24/24 (100 %) |
| 5. Associations carte et édition relues après export JSON | Fonction absente | 69 336/69 336 (100 %) |
| 5. Références de Terrain avec illustration incluse | 339/344 | 339/344 (98,55 %) |
| 6. Appels de dessin pour le plateau avec douze repères | 38 | 16 (−57,89 %) |
| 6. Octets des attributs de géométrie des 48 poses | 85 125 888 | 65 617 872 (−22,92 %) |
| 7. Profils de retour du bannissement de ce lot | 0/9 | 9/9 (100 %) |
| 7. Signatures sonores du répertoire de Duel | 94 | 103 |
| 8. Reprise avant la réponse à un Maillon | 16/36 (44,44 %) | 36/36 (100 %) |
| 8. Reprise juste après une confirmation humaine | 0/16 | 16/16 (100 %) |

## 1, 2 et 4 · Combat, Damage Step et IA

La prévision peut enchaîner quatre déclarations et réserver une attaque directe à un allié. Lorsque le produit du nombre d’attaquants et du nombre de cibles dépasse 20, la recherche se limite à trois déclarations. Une réponse qui retire la cible force un nouvel examen des choix légaux. L’IA peut aussi renoncer. Les résultats se répartissent en 56 assauts sur trois adversaires, 16 avec disparition de la cible, 16 avec quatre alliés différents et 20 face à Marshmallon.

Les 36 essais de dégâts combinent prévention, dégâts perçants, doublement, dégâts d’effet, annulation et conversion en LP. Douze cas retirent une protection dès la déclaration d’attaque. Les effets toujours actifs et le bénéficiaire de la protection sont revérifiés avant le calcul.

Les 24 duels de contre comportent deux ou trois Chaînes successives. Après une réponse à son premier contre, l’IA tient compte du coût en LP, de la défausse, de la colonne à protéger et du nombre public de cartes en main. Le nombre d’activations annulées passe de 48 à 80. Le monstre survit dans les 24 cas. Les 70 succès précédents sont conservés sur les 168 scénarios.

## 3 · Transfert de Matériels sur le Terrain

La flèche relie les piles de départ et d’arrivée. La vue mobile se recentre sur la pile où choisir un exemplaire. Les repères utilisent des flèches tracées en CSS pour couvrir les huit directions même si la police manque de glyphes. Le choix reste possible dans la liste de secours, qui peut nécessiter un défilement pour les noms longs à 320 px.

Le scénario simple couvre 80 transferts entre les deux camps. Après un changement de contrôle au Maillon 2, 40 trajets de la V32 désignaient une ancienne position et 40 manquaient. Les 80 trajets suivent maintenant le monstre. Les autres contrôles couvrent 40 sélections avec Overlay Eater et 40 interruptions avec le Dispositif d’Évacuation Obligatoire. En cas de départ d’une cible, le journal conserve le motif de l’interruption. Les six reprises de ces parcours dans Chromium ont conservé l’aperçu ou l’avis d’interruption à 320, 390 et 1 440 px.

## 5 · Bibliothèque, éditions et Terrains

Dans la Bibliothèque, choisir une édition puis **Utiliser en Duel**. Le panneau **Préférences d’édition pour les Duels** propose d’exporter et d’importer les choix. Seuls l’identifiant et le code d’édition sont transférés. Un choix peut attendre la réception du fichier correspondant sur un deuxième appareil. Le jeu valide tout le fichier avant de modifier les préférences et refuse une écriture périmée depuis un autre onglet. Le test de volume avec un choix pour chacune des 13 858 cartes sans illustration occupe 327 155 octets.

Les 1 375 fichiers de référence disponibles se décodent avec les mêmes empreintes. Le contrôle couvre plusieurs formats et variantes d’une même carte. Le catalogue comporte 406 faces complètes et 92 illustrations recadrées, soit **498/14 356 (3,47 %)**. Les Jetons disposent de 143/240 illustrations (59,58 %). Les 339 Terrains illustrés incluent les 329 du périmètre TCG contrôlé. Aucune nouvelle illustration ni aucun personnage inventé n’a été ajouté.

| Terrain sans image fournie | Code d’édition | CID |
|---|---|---:|
| Capsule Monster Chess | VJMP-JP291 | 23409 |
| Reindsurm Carnation | IMPH-JP056 | 23867 |
| The Deep Forest of the White Crow | IMPH-JP059 | 23870 |
| Salamangreat Shrine | IMPH-JP062 | 23873 |
| Autumn | IMPH-JP071 | 23882 |

Les 75 essais d’import et de projection de ces cinq références utilisent des fichiers temporaires sur cinq caméras et trois tailles d’écran. Ils vérifient le placement. Le jeu ne contient aucun fichier d’essai. La recherche française avec les titres annoncés couvre 14 234 entrées sur 14 356 (99,15 %). Parmi les 122 titres à vérifier, huit sont dans le périmètre TCG.

## 6 · Rendu 3D

Les 48 poses de seize monstres et huit Jetons fournis conservent leurs 591 152 triangles. Le contrôle compare les positions, normales, couleurs, articulations et paramètres de matériaux. Les articulations utilisent un octet par sommet au lieu de quatre. Les coordonnées de texture inutilisées ont été retirées. La mesure concerne uniquement les tableaux de géométrie de cet échantillon.

Les illustrations du plateau restent visibles. Les repères lumineux suivent les actions individuelles de leurs zones. Deux groupes de rendu les répartissent de part et d’autre des lignes translucides du plateau selon la profondeur de la caméra. Leurs positions sont converties dans le repère de la caméra avant l’envoi au processeur graphique pour conserver la précision. Douze repères ajoutent deux appels de dessin au lieu de 24. Les 12 captures à 320, 390 et 1 440 px avec zéro, une, six ou douze réactions ont les mêmes empreintes de pixels que la V32. Ce résultat porte sur les repères dans ces scènes précises. Une comparaison aux illustrations de tous les modèles reste à faire.

Le menu **Fluidité 3D** propose de remplir les douze zones, avec six réactions simultanées. Le résultat exportable distingue les essais avec ou sans les repères. Les relevés du dossier de contrôle sont réalisés dans Chromium avec SwiftShader. Ils ne mesurent pas les performances d’un téléphone physique.

## 7 · Sons, animations et journal

Huit sources disposent d’un signal de retour du bannissement. Un neuvième signal identifie les retours à l’Extra Deck. Les 16 scénarios joués des deux points de vue couvrent 35 cartes dans 19 groupes sur 23 piles pour un point de vue. Les mouvements vers la main, le Cimetière, le Deck et l’Extra Deck sont séparés. Les mélanges des deux Decks restent distincts. Trois instants de chaque groupe ont été échantillonnés en WebGL. Aucun signal de récupération n’est déclenché par un coût ou par l’identité d’une carte bannie face cachée.

## 8 · Sauvegarde et reprise

Le jeu garde le dernier point de reprise. Les 36 vérifications de priorité couvrent les neuf Maillons de quatre variantes, y compris les fenêtres de réponse de l’ordinateur et les passes automatiques. Les 16 confirmations humaines sont rejouées une seule fois. La comparaison porte sur la décision suivante, les LP, le Terrain et le journal public final. Les 13 parcours de bibliothèque et de reprise en navigateur incluent sept interruptions juste après confirmation, notamment le tri et la répartition des compteurs.

## Vérification

Les 5 958 tests Node ont réussi. Les tests visant les dernières modifications de rendu et de sélection ont aussi été relancés. Le contrôle de démarrage initialise, interroge et libère 14 356/14 356 entrées, dont 13 849 TCG. Le tableau de bord compte 34 indicateurs au maximum sur 52 (65,38 %). Ce décompte ne mesure ni la conformité de toutes les interactions TCG ni la fidélité visuelle globale.

Depuis la racine du dépôt, avec Node 24, Python et Chromium pour les parcours navigateur.

```sh
npm run build
npm run audit:progress
npm run audit:field-assets
npm run audit:security
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-battle-forecasts.mjs
node scripts/audit-native-chain-resume.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-hologram-buffers.mjs
python3 scripts/audit-board-xyz.py --transfer cross --no-webgl --width 390 --width 1440 --width 320 --output ../xyz
python3 scripts/audit-board-xyz.py --transfer interrupt --no-webgl --width 390 --width 1440 --width 320 --output ../interruptions
python3 scripts/audit-personal-editions.py --width 390 --width 1440 --output ../editions
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-board-counters.py --resume --width 390 --width 1440 --output ../compteurs
python3 scripts/audit-board-order.py --resume --width 390 --width 1440 --output ../ordre
python3 scripts/audit-board-duel-events.py chain --resume --width 390 --width 1440 --output ../chaine
python3 scripts/audit-active-duel-resume.py --output ../reprise
```

## Huit priorités suivantes

1. Étendre la prévision à cinq déclarations et mesurer son coût sur un plateau plein.
2. Tester les changements d’ATK et de DEF et les effets simultanés pendant le calcul des dommages.
3. Vérifier les transferts Xyz après deux changements de contrôle et faciliter la lecture des noms longs sur mobile.
4. Comparer les coûts en LP, défausses et sacrifices sur quatre Chaînes successives.
5. Contrôler les 122 titres restants et intégrer les cinq fonds dès que les fichiers sources sont disponibles.
6. Mesurer la fluidité sur téléphone physique et vérifier les poses fournies contre les références disponibles.
7. Étendre les signaux aux retours du bannissement vers plusieurs Zones Monstre.
8. Tester les interruptions après chaque coût et après chaque cible d’une Chaîne à plusieurs effets.
