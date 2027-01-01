# Cartes et Duel V36 • 26 décembre 2026

La comparaison prend la V35 au commit `89fe08a` comme référence. Le profil de règles TCG, les cartes et leurs scripts sont communs aux deux séries. L’IA passe de 96 à 240 réussites sur les 240 positions préparées pour cette version. Les 96 précédentes sont conservées. Les taux décrivent les lignes du tableau et ne mesurent pas la fidélité à l’ensemble du TCG.

| Contrôle | V35 | V36 |
|---|---:|---:|
| 1. Deux changements de cible sur la même attaque | 52/104 (50 %) | 104/104 (100 %) |
| 2. Pioches de fin de Damage Step | 44/88 (50 %) | 88/88 (100 %) |
| 3. Journal des transferts Xyz et consignes de permutation | 128/384 (33,33 %) | 384/384 (100 %) |
| 3. Résultat des transferts et identité des Matériels | 384/384 | 384/384 |
| 4. Utiliser deux réponses différentes dans le même tour | 0/48 | 48/48 (100 %) |
| 5. Terrains avec illustration | 339/344 | 339/344 (98,55 %) |
| 5. Titres français, annonces et alias compris | 14 234/14 356 | 14 234/14 356 (99,15 %) |
| 6. Dessins 3D supplémentaires pour 36 mises à jour identiques | 36 | 0 |
| 7. Retours groupés depuis deux piles du même camp | 0/34 | 34/34 (100 %) |
| 7. Signatures sonores du Duel | 108 | 109 |
| 8. Repères de reprise contrôlés sur deux séries | 168/188 (89,36 %) | 188/188 (100 %) |

## 1. Deux changements de cible

Dans les 104 duels, le joueur retire deux cibles successives avec Dispositif d’Évacuation Obligatoire. Le moteur propose 208 nouveaux choix de cible. L’IA réévalue les protections actives à chaque fois. Les essais associent 13 défenseurs, deux configurations de protection, deux placements et deux difficultés. Dans 24 cas une Invocation ramène un défenseur.

L’IA renonce dans les 52 positions où elle ne peut ni détruire le dernier défenseur protégé ni infliger de dommages. Dans les 52 témoins avec Absorption de Compétence, elle poursuit le combat et détruit le défenseur. Des tests séparés couvrent les dommages perçants et les destructions par effet. La liste de protections inconditionnelles reconnues reste ciblée.

## 2. Préserver la prochaine pioche

En défense, les 72 positions font intervenir Cyber Phœnix, Mathématicien et Virgile, Star du Rock des Abysses Ardents, avec zéro à deux pioches obligatoires d’Unité de Ravitaillement. En attaque, les 16 positions associent une pioche facultative à une pioche adverse. Chaque test avance jusqu’à la prochaine Draw Phase pour vérifier le résultat réel dans le moteur.

La V36 évite les 36 défaites en défense et les huit en attaque dues à un Deck vide. Elle accepte les 44 autres pioches facultatives. La réserve inclut les pioches déjà reconnues dans la Chaîne et la pioche configurée du prochain tour. Un effet ultérieur qui modifie cette Draw Phase ou remplace une pioche peut encore changer le résultat.

## 3. Permutations Xyz et cartes face verso

Le moteur résolvait déjà les piles correctement. Le journal suit maintenant les deux cibles pendant une permutation et distingue le nouvel occupant d’une zone libérée. Les indications pour Arktos XII guident le choix des deux monstres du même camp. Les 384 duels comprennent 64 transferts réussis et 320 interruptions. Parmi ces cas, 192 comportent une permutation et 160 une Invocation face verso. Ces deux catégories se recoupent.

Les 80 arrivées face verso depuis la main et les 80 depuis le Cimetière ne publient aucun identifiant du nouvel occupant. Dans 32 de ces situations, l’arrivée dans une autre zone ne doit pas produire de fausse alerte.

Avec Livre de la Lune, le donneur retourné face verso reste une cible. Six parcours Chromium en vues compacte et 3D vérifient chacun deux reprises et le choix de l’exemplaire. Les largeurs sont 320, 375 et 1 440 px. Un parcours supplémentaire à 320 × 568 px a révélé un chevauchement avec les commandes. Le repère indique désormais la direction de la carte au bord de la partie visible. L’ouverture de la pile recentre le Terrain. La compilation finale a été contrôlée en compact et WebGL à 320, 390 et 1 440 px. Les essais tactiles sont simulés.

## 4. Deux interruptions dans le même tour

Lorsque le moteur offre plusieurs réponses à une activation visible, l’IA peut choisir un Contre-Piège plus spécifique et conserver Floraison de Cendres pour un second effet. Elle évite aussi de défausser cette réponse si une autre carte convient. Les 48 duels associent six couples d’actions, les deux perspectives, deux placements et deux identifiants de Floraison de Cendres. Dragon du Tonnerre fournit le deuxième effet. La stratégie ne connaît pas la main adverse. Utiliser un contre à la première occasion peut donner une carte à l’adversaire ou exiger une défausse.

## 5. Suivi du catalogue

Dans **Bibliothèque → Suivi du catalogue**, choisir **Mémoriser le catalogue**. À chaque ouverture et après modification des imports, le jeu compare les fiches par identifiant. Il distingue le nom français, l’alias Master Duel, le titre annoncé, le CID, les éditions et les images disponibles. Les fichiers restent dans le profil du navigateur. Le relevé ne copie ni fichier ni nom de fichier privé. Il ne repère pas le remplacement du contenu visuel à édition et disponibilité identiques.

**Voir les fiches modifiées** ouvre le filtre. **Exporter les changements** produit un CSV incluant aussi les fiches retirées. **Actualiser le relevé** remplace la référence après confirmation si des différences existent. Trois parcours à 320, 390 et 1 440 px vérifient la persistance, la comparaison, le filtre, l’export et l’annulation de la mise à jour.

Les 116 CID en attente ont été revérifiés dans la base française de Konami. Six cartes n’ont toujours pas de CID confirmé. Deux index complémentaires n’ont pas apporté de nouveau titre. Huit des 122 fiches concernent le TCG. La recherche locale dans 84 archives n’a livré aucune illustration exploitable supplémentaire. Les 1 375 fichiers graphiques fournis ont conservé leurs empreintes et se décodent.

| Visuels disponibles | Mesure |
|---|---:|
| Cartes avec illustration locale, dont 406 faces complètes et 92 recadrages | 498/14 356 (3,47 %) |
| Jetons avec leur propre illustration | 143/240 (59,58 %) |
| Terrains TCG du périmètre contrôlé | 329/329 (100 %) |
| Ensemble des Terrains | 339/344 (98,55 %) |

Les cinq illustrations manquantes correspondent aux CID 23409, 23867, 23870, 23873 et 23882. Leurs 75 essais de placement emploient des images vierges temporaires exclues du jeu. Aucun dessin, monstre ou modèle de remplacement créé.

## 6. Rendu 3D

La synchronisation des zones visibles vérifie le changement de carte, de position, de camp et de coordonnées avant de reconstruire les groupes de repères et de redessiner le plateau. L’horloge des effets reste indépendante. À 320, 390 et 1 440 px, douze synchronisations identiques par largeur déclenchaient 36 dessins supplémentaires. Les mêmes appels n’en déclenchent plus. Les 18 changements de résolution dans chaque version atteignent les dimensions attendues.

Le panneau **Fluidité 3D** sépare maintenant le temps de changement de résolution et le délai jusqu’à l’image suivante des mesures en régime stable. Le délai inclut la planification du navigateur. Le temps GPU reste une mesure distincte, disponible uniquement si le navigateur fournit les requêtes de chronométrage WebGL.

En mode Standard, 12 comparaisons des zones et 15 vues de caméra conservent les mêmes pixels. Les 105 monstres et 143 Jetons avec référence locale ont conservé leurs données géométriques sur 496 poses et 5 952 échantillons d’animation. Ces contrôles numériques ne valident pas la ressemblance artistique.

Médianes en millisecondes avec Chromium et SwiftShader. Chaque paire présente la V35 puis la V36. Chaque largeur a fait l’objet de 12 mises à jour sans changement, de 6 bascules de résolution et de 48 images avec six animations en cours.

| Largeur | Mise à jour identique | Image avec bascule | Animation à résolution stable |
|---|---:|---:|---:|
| 320 px | 51,45 → 0,25 | 51,15 → 47,85 | 24,8 → 23,1 |
| 390 px | 61,70 → 0,30 | 49,70 → 62,00 | 30,4 → 28,4 |
| 1 440 px | 118,45 → 0,25 | 121,15 → 135,90 | 82,2 → 82,3 |

Le chronométrage inclut la lecture synchrone d’un pixel. Les bascules restent coûteuses et leur durée médiane augmente à deux largeurs sur trois dans cet essai. Les mesures sur ce moteur de rendu logiciel ne prédisent pas la fluidité sur téléphone.

## 7. Retours simultanés du Cimetière et du bannissement

Un seul événement de réussite de l’Invocation Spéciale regroupe les retours visibles depuis les deux piles d’un même camp. Les trajectoires vertes partent du Cimetière, les violettes du bannissement. Une seule impulsion sonore accompagne le groupe. Le récapitulatif associe chaque pile à ses destinations. Les arrivées depuis la main restent séparées. Les tentatives annulées et les origines cachées sont exclues.

Les 34 scénarios supplémentaires portent sur les cartes 57815601, 19326613 et 27781371. Ils comprennent 43 arrivées depuis chaque pile. Le banc complet vérifie 15 cartes, 86 scénarios, 262 arrivées publiques, 95 effets, 285 images de contrôle et 95 signaux sonores, dont neuf essais avec deux groupes. La vidéo montre trois cas sur un plateau de test sans illustrations.

## 8. Reprise pendant le paiement

Le jeu garde le dernier point de reprise. Après une interruption, il rejoue les choix enregistrés et vérifie le Maillon et la progression du coût avant de rendre la main au joueur. Les nouveaux repères concernent les paiements de LP et les déplacements que le moteur signale comme coûts. Le retrait de compteurs reste à traiter.

Les quatre séries de trois Chaînes passent de 72 à 84 repères validés sur 84. Elles incluent une défausse, un Sacrifice selon le scénario et jusqu’à 22 redémarrages successifs dans un même Duel. Quatre Chaînes de neuf Maillons passent de 96 à 104 sur 104 avec le paiement de 1 000 LP au dernier Maillon. Les 160 contrôles de décision et les 56 étapes de deux Chaînes restent valides.

Deux scénarios en 390 et 1 440 px vérifient 28 rechargements entre étapes et deux sélections partielles. Les parcours de reprise, Livre de la Lune et bibliothèque ont utilisé des compilations intermédiaires de cette version.

## Contrôles de la version

Les 6 125 tests Node de 298 fichiers passent sans échec, annulation ni test ignoré. Les deux tests de petit écran ajoutés pendant la suite ont été exécutés à part. Le moteur a chargé, interrogé et libéré les 14 356 entrées dont 13 849 TCG. L’audit npm a signalé zéro vulnérabilité. Le tableau de bord conserve 34 indicateurs au maximum sur 52 (65,38 %). L’initialisation d’une carte ne démontre pas la justesse de tous ses effets.

Extraits reproductibles depuis le dépôt avec Node 24, Python, Chromium et Playwright.

```sh
npm run build
npm run audit:progress
npm run audit:field-assets
npm run audit:security
node scripts/audit-catalogue-start.mjs
node scripts/audit-native-double-replay.mjs
node scripts/audit-native-effect-resume.mjs
node scripts/audit-native-chain-resume.mjs
node scripts/audit-reference-distribution.mjs
node scripts/audit-native-field-projection.mjs
node scripts/audit-hologram-buffers.mjs --references
node --test --test-isolation=none test/catalogue-changes.test.js test/native-field-returns.test.js test/duel-sound-cues.test.js test/arena-benchmark.test.js
python3 scripts/audit-french-library.py --output ../titres
python3 scripts/audit-board-xyz.py --transfer book --width 320 --width 375 --width 1440 --short --resume-material --output ../xyz
python3 scripts/audit-board-xyz.py --transfer same --width 320 --width 390 --width 1440 --short --no-webgl --output ../xyz-compact
python3 scripts/audit-personal-fields.py --output ../terrains
python3 scripts/audit-arena-performance.py --output ../fluidite
```

## Huit priorités suivantes

1. Vérifier les changements de cible après un passage face verso et une modification du nombre de défenseurs.
2. Traiter les effets qui remplacent la pioche ou suppriment la prochaine Draw Phase.
3. Vérifier les transferts Xyz après deux permutations et un changement de contrôle pendant la même Chaîne.
4. Améliorer le choix des interruptions quand le coût consommerait la dernière carte en main.
5. Comparer les imports à édition identique par empreinte locale et distinguer une réparation d’une nouvelle illustration.
6. Mesurer les transitions sur GPU physique et limiter les changements répétés de résolution pendant les effets rapprochés.
7. Étendre le récapitulatif aux Invocations simultanées depuis les deux Cimetières.
8. Ajouter la reprise pendant le retrait de compteurs et les coûts payés en plusieurs étapes.
