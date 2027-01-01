# Cartes et Duel V35 • 26 décembre 2026

Référence de comparaison V34, commit `69b1cc3`. Chaque taux correspond à la série de la ligne. Les tests de combat, de fin de Damage Step et de conservation d’une réponse couvrent 176 positions préparées dans le moteur natif. La V34 en réussissait 36 (20,45 %), la V35 en réussit 176 (100 %), dont les 36 précédentes.

| Contrôle | V34 | V35 |
|---|---:|---:|
| 1. Six combats, dont 36 cas avec changement de cible | 36/72 (50 %) | 72/72 (100 %) |
| 2. Décisions en fin de Damage Step | 0/72 | 72/72 (100 %) |
| 3. Journal des transferts Xyz et des interruptions | 128/416 (30,77 %) | 416/416 (100 %) |
| 3. Résultat des transferts et identité des Matériels | 416/416 | 416/416 (100 %) |
| 4. Réponse conservée et utilisée au tour adverse suivant | 0/32 | 32/32 (100 %) |
| 5. Terrains illustrés | 339/344 | 339/344 (98,55 %) |
| 5. Titres français consultables avec annonces et alias | 14 234/14 356 | 14 234/14 356 (99,15 %) |
| 6. Délai médian en mode adaptatif à 1 440 px | 122 ms | 81,2 ms (−33,44 %) |
| 7. Groupes de retour depuis le Cimetière avec trajectoires dédiées | 0/28 | 28/28 (100 %) |
| 7. Signatures sonores du répertoire de Duel | 106 | 108 |
| 8. Repères de reprise sur les étapes automatiques de Chaîne | 0/152 | 152/152 (100 %) |
| 8. Reprises aux points de décision des séries précédentes | 160/160 | 160/160 (100 %) |

## 1. Six combats et changement de cible

Dans 36 cas, l’IA doit attaquer cinq défenseurs avec le même monstre, puis infliger 4 500 points par une attaque directe de son allié. Dans 36 autres, le Dispositif d’Évacuation Obligatoire retire la première cible. Le moteur offre un nouveau choix. L’IA doit terminer cinq combats puis attaquer directement. Chaque réussite avec remplacement de cible comporte sept déclarations et six calculs de combat.

Les prévisions utilisent les statistiques publiques et les actions proposées. La recherche dynamique limite le nombre de nœuds par premier couple attaquant-cible à 128 au-delà de 16 couples possibles et 1 600 dans les autres cas. Le moteur réévalue le résultat à chaque résolution. Des suites meilleures peuvent échapper à la recherche.

La profondeur supplémentaire a un coût. Sur six monstres contre six, le temps CPU moyen d’une décision JavaScript passe de 0,623 à 0,974 ms en attaque ordinaire, et de 1,350 à 2,472 ms en attaque multiple. Ces mesures sur le fil Node portent sur 80 décisions par position après 15 échauffements. Elles excluent le moteur WASM et le rendu.

## 2. Déclenchements en fin de Damage Step

En défense, les 48 situations combinent des effets obligatoires et un choix de pioche après destruction au combat. En attaque, les 24 situations vérifient le déclenchement facultatif après un effet obligatoire adverse. Douze cas atteignent quatre Maillons. Les contrôles portent sur l’ordre de résolution, les cartes en main, les LP et les départs du Terrain. Les pioches de l’IA passent de 48 à 120. Le choix de piocher tient compte des pioches déjà prévues parmi les effets reconnus. Le moteur conserve la responsabilité des règles et des effets légaux.

## 3. Transferts Xyz et sélections sur téléphone

Un monstre qui arrive dans une zone libérée ne remplace pas la cible initiale d’un transfert. Le journal signale désormais les réoccupations confirmées pendant la Chaîne. La première série couvre 128 réoccupations simples, 64 doubles et 128 témoins avec retour dans une autre zone. La seconde ajoute 96 cas après changement de contrôle, dont 32 doubles changements et 32 doubles départs. Le résultat des piles était déjà correct dans la V34.

À 320 × 568 px, la pile de sélection pouvait disparaître derrière les commandes. Le contrôle direct reste accessible après le choix du donneur, le changement de Matériel et le rechargement. Six parcours Chromium à 320, 375 et 1 440 px en mode compact et WebGL vérifient deux reprises par parcours. Les 18 boutons atteignent 44 px dans chaque dimension et les 30 libellés contrôlés tiennent dans leur zone. Sur ordinateur le clavier retrouve l’exemplaire sélectionné. Une confirmation reste nécessaire pour le transfert.

## 4. Conserver une réponse pour le tour suivant

Dans les 32 scénarios, l’ordinateur garde Floraison de Cendres pour la recherche de Dragon du Tonnerre. Il peut laisser passer une simple pioche ou choisir un contre qui évite de défausser sa seule réponse utile. Le choix peut alors donner une carte à l’adversaire. La décision utilise les coûts et les offres visibles. Elle ne prédit pas la main adverse. Les deux perspectives, deux emplacements et deux identifiants de Floraison de Cendres sont vérifiés.

## 5. Références et fichiers locaux

Dans la Bibliothèque, **Terrains sans illustration** permet de parcourir les cinq fiches suivantes, de consulter leur référence officielle et d’exporter les lignes filtrées. Le contrôle à 320, 390 et 1 440 px vérifie les cinq lignes puis le résultat pour un seul CID.

| Terrain | Édition | CID |
|---|---|---:|
| Capsule Monster Chess | VJMP-JP291 | 23409 |
| Reindsurm Carnation | IMPH-JP056 | 23867 |
| The Deep Forest of the White Crow | IMPH-JP059 | 23870 |
| Salamangreat Shrine | IMPH-JP062 | 23873 |
| Autumn | IMPH-JP071 | 23882 |

Les 339 projections existantes incluent les 329 du périmètre TCG contrôlé. Les essais de placement des cinq fichiers manquants utilisent des images temporaires vierges exclues du jeu. Les 1 375 images distribuées sont décodables et conservent leurs empreintes. La recherche par nom de fichier, numéro, CID et édition dans le répertoire de travail et 82 archives locales n’a livré aucune nouvelle référence exploitable. Les cartes ont 406 faces complètes et 92 dessins recadrés, soit **498/14 356 (3,47 %)**. Les Jetons ont 143/240 visuels (59,58 %). Les fiches sans visuel restent textuelles.

La navigation couvre aussi les titres en attente, dont huit cartes du périmètre TCG. Les 116 CID connus ont été vérifiés auprès de la base française de Konami avec une fiche témoin. Aucun titre supplémentaire n’a été trouvé. Les six autres fiches n’ont pas de CID confirmé. Les deux index complémentaires interrogés n’ont apporté aucun nouveau titre.

## 6. Fluidité 3D

Dans **Fluidité 3D**, le rapport affiche le délai maximal d’une image et, lorsque le navigateur le permet, le 95e percentile du temps GPU avec le nombre d’échantillons. Le chronométrage WebGL interroge les résultats disponibles sans attendre. Une mesure invalide ou trop courte est signalée comme indisponible.

En mode **Adaptatif**, quatre effets ou quatre zones en réaction simultanée suffisent à réduire la résolution de la couche 3D. Le texte et les cartes conservent leur résolution. Le seuil reste actif jusqu’à la fin des effets et des réactions. Dans le test à 1 440 × 800, la couche 3D passe temporairement à 1 115 × 619, à nombre de triangles et d’appels de dessin égal. Les six contrôles de retour au repos restaurent les dimensions et les pixels initiaux.

| Largeur | Médiane V34 | Médiane V35 | P95 V34 | P95 V35 |
|---|---:|---:|---:|---:|
| 320 px | 23,5 ms | 24,9 ms | 49,1 ms | 38,7 ms |
| 390 px | 25,8 ms | 25,4 ms | 42,4 ms | 44,6 ms |
| 1 440 px | 122,0 ms | 81,2 ms | 248,2 ms | 163,7 ms |

Mesure de 48 images par largeur et version dans Chromium avec SwiftShader et lecture synchrone. Les quatre passages suivent l’ordre V34, V35, V35, V34. Le rendu à 1 440 px reste lent. Les petites largeurs conservent le même nombre de pixels et présentent des variations dans les deux sens. Aucun téléphone ni GPU physique n’était disponible.

En mode Standard, les 15 vues des cinq caméras et les 12 comparaisons de zéro à douze réactions conservent les mêmes pixels. Les 105 monstres et 143 Jetons avec référence locale ont conservé leurs données géométriques sur 496 poses et 5 952 échantillons d’animation. Ces contrôles numériques ne valident pas la ressemblance artistique. Aucun nouveau modèle ou dessin n’a été créé.

## 7. Retours simultanés du Cimetière

L’événement de réussite de l’Invocation Spéciale regroupe les retours visibles issus du même Cimetière. Deux trajectoires entrelacées relient la pile à chaque zone d’arrivée. Un sceau puis des rayons apparaissent à destination. Une paire et une vague de trois à cinq monstres ont des couleurs et des sons distincts. Les retours individuels conservent leur animation et leur son. Une carte cachée ou une tentative interrompue ne crée pas de groupe.

Les 28 scénarios ajoutés concernent cinq cartes, 86 arrivées, dix paires et 18 vagues. Avec les 24 cas de retour du bannissement, les contrôles couvrent 52 scénarios, 12 cartes, 176 arrivées, 61 groupes et 183 images de vérification. Les 52 mixages Web Audio contiennent les 61 signaux attendus, dont neuf essais avec deux piles. La vidéo de démonstration montre les effets sur un plateau de test sans illustrations.

## 8. Reprise des étapes automatiques

La V34 sauvegardait déjà les réponses. La V35 identifie aussi la Chaîne, le Maillon et la position de l’étape dans le lot de messages du moteur. La reprise vérifie cette position pendant la reconstruction et évite de republier les événements déjà présentés. Le jeu garde seulement le dernier point de reprise.

Les 56 premiers points couvrent quatre variantes de deux Chaînes consécutives. La défausse de Tsuchinoko déclenche la seconde. Les 96 autres couvrent quatre Chaînes de neuf Maillons et comprennent 16 annulations d’activation. Les 160 contrôles existants restent valides. Neuf parcours Chromium vérifient notamment 20 rechargements entre étapes à 390 et 1 440 px. Les essais de reprise et de sélection longue ont utilisé des compilations intermédiaires de cette version.

## Contrôles de la version

Les 6 058 tests Node de 296 fichiers passent sans échec, annulation ni test ignoré. Le contrôle d’initialisation a chargé, interrogé et libéré les 14 356 entrées dont 13 849 TCG. L’audit npm a signalé zéro vulnérabilité. Le tableau de bord conserve 34 indicateurs au maximum sur 52 (65,38 %). Cette proportion ne mesure pas la couverture générale de toutes les règles TCG.

Depuis le dépôt avec Node 24, Python, Chromium et Playwright pour les parcours en navigateur.

```sh
npm run build
npm run audit:progress
npm run audit:field-assets
npm run audit:security
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-six-attacks.mjs
node scripts/benchmark-native-battle-plans.mjs
node scripts/audit-native-effect-resume.mjs
node scripts/audit-native-chain-resume.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-hologram-buffers.mjs --references
node --test --test-isolation=none test/native-field-returns.test.js test/duel-sound-cues.test.js test/arena-benchmark.test.js
python3 scripts/audit-french-library.py --output ../titres
python3 scripts/audit-board-xyz.py --transfer long --width 320 --width 375 --width 1440 --short --resume-material --output ../xyz
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
python3 scripts/audit-board-duel-events.py chain --resume --width 390 --width 1440 --output ../chaine
python3 scripts/audit-active-duel-resume.py --output ../reprise
```

## Huit priorités suivantes

1. Tester deux remplacements successifs de cible dans la même séquence de combat.
2. Contrôler les pioches facultatives de fin de Damage Step avec un Deck presque vide.
3. Étendre le suivi Xyz aux échanges de positions et aux retours face cachée.
4. Comparer les coûts quand plusieurs effets adverses se disputent la même réponse dans un tour.
5. Signaler les nouvelles correspondances de titre ou d’édition par rapport au dernier inventaire vérifié.
6. Mesurer la fluidité sur GPU physique et vérifier le coût des changements de résolution.
7. Étendre les trajectoires aux arrivées simultanées depuis plusieurs origines publiques.
8. Tester la reprise après trois Chaînes successives et une interruption pendant le paiement d’un coût.
