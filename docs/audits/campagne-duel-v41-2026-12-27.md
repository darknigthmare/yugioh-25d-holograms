# Duel V41 · Le dernier train

La V41 poursuit les huit chantiers proposés dans le [bilan V40](campagne-duel-v40-2026-12-27.md) de la révision `1091976`. Les pourcentages ci-dessous portent sur les essais décrits. Ils ne mesurent ni la conformité de toutes les cartes du TCG ni la fidélité visuelle à une série.

## Jouer dans la cité

Choisir **Entrer en ville**, puis **Plan → Monorail**. Les trois stations relient le Centre, le Port des lanternes et les Jardins de verre. Les deux quartiers sont disponibles dès le prologue. La Tour du dernier train et sa passerelle apparaissent au Port après le titre. L’accès direct depuis le plan inclut la marche jusqu’à la station, la correspondance et le trajet final à pied.

- Une destination sur le plan lance un trajet guidé. Marcher avec les flèches, ZQSD, WASD ou le joystick l’interrompt. Échap pendant le trajet en train passe à l’arrivée.
- Visiter la Jetée, l’Atelier des marées, le Belvédère et la Serre des prismes pour découvrir quatre souvenirs. Le carnet conserve les visites. Ces objets ne modifient ni les Decks ni les règles des Duels.
- En ville, les huit adversaires se déplacent autour de leur point de rencontre. Approcher pour recevoir un salut, puis utiliser E ou le bouton d’interaction. **Conseil de jeu** donne une indication sur l’adversaire et le défi du Deck. Les répliques de revanche changent après la victoire.
- En qualification, miser une ou deux étoiles. Un gain est plafonné à dix. Une égalité restitue la mise. À zéro, le joueur se réinscrit avec deux étoiles et perd ses fragments. Les souvenirs et finitions déjà gagnés restent acquis. Avec dix étoiles et six fragments distincts, gagner la demi-finale puis la finale pour ouvrir la Tour.
- Sans WebGL, le plan permet de rejoindre les rencontres et les sites. Avec la réduction des mouvements, les déplacements de caméra et les gestes sont réduits et le trajet en train raccourci.

## Récompenses du gant

Ouvrir **Gant → Atelier du gant** ou passer par **Carnet**. Les trois défis demandent une victoire et une Invocation réussie du joueur pendant le même Duel.

| Deck sélectionné | Action | Finition obtenue |
|---|---|---|
| Sacrifice | Invocation Sacrifice | Couronne d’ambre |
| Rituel | Invocation Rituelle | Sceau de jade |
| Fusion | Invocation Fusion | Trinité de saphir |

Le suivi utilise les événements du moteur et l’identifiant du résultat. Une Pose, une manche nulle, une défaite ou une Invocation adverse ne valide pas le défi. La première réussite équipe la finition, les suivantes respectent le choix du joueur. Les anciens journaux V40 conservent leurs résultats et leur empreinte. Les victoires antérieures sans trace d’Invocation ne débloquent rien rétroactivement.

## Transférer un Duel suspendu

1. Pendant une phase de commande, choisir **Options → Sauvegarder et quitter**, puis **Exporter le Duel** sur l’accueil.
2. Sur un autre appareil, ouvrir une version compatible du jeu et utiliser **Importer un Duel**. Le contrôle lance une instance isolée du moteur. Elle vérifie la révision du moteur, des scripts et des données, les Decks, les décisions et la position de reprise.
3. Confirmer le remplacement du Duel enregistré et, le cas échéant, de la progression de sa campagne. Après rechargement, sélectionner **Reprendre le Duel**.

Le fichier du Duel de la Cité contient le tournoi. Celui de l’archipel ou du parcours solo inclut le carnet des îles et les médailles communes. Un Duel simple ou un Match garde les autres campagnes intactes. L’export du carnet seul reste disponible. Un Match en attente entre deux Duels bloque l’import. Le temps Swiss continue de s’écouler. Le bac à sable reste exclu.

Conserver le fichier privé. Il contient les deux Decks et les décisions. Taille maximale de 4 Mio. Le contrôle de cohérence détecte des corruptions et des incompatibilités. Les fichiers locaux restent modifiables par leur propriétaire. La collection, les préférences et la bibliothèque d’illustrations sont propres au navigateur.

## Huit chantiers et mesures

| Axe | Résultats vérifiables |
|---|---|
| 1 · Rendu | Pavage avec albédo, normales et rugosité. Le mode Éco utilise la couleur seule. Mesure exportée dans Chromium à 390 et 1 024 pixels. Essai sur GPU mobile et carte dédiée en attente, soit 0/2 familles matérielles. |
| 2 · Ville | 6/6 directions dans chacun des trois modes de déplacement, 4/4 souvenirs, accès à la Tour avec ou sans WebGL. La sauvegarde de contrôle du titre utilise huit victoires préparées. |
| 3 · Cérémonies | 6/6 qualifications, pour zéro, une ou deux étoiles effectivement créditées. La remise met le gant au premier plan. La finale présente un trophée. |
| 4 · Adversaires | 8/8 patrouilles avec arrêt, orientation et accueil à proximité. Les huit adversaires ont une réplique de revanche. |
| 5 · Objectifs | 3/3 techniques avec tests des récompenses, défaites, doublons et réinscriptions. Les essais de progression utilisent des événements contrôlés. Les 24 combinaisons de lieux et de Decks sont vérifiées par le moteur natif. |
| 6 · Sauvegardes | 5/5 contextes vérifiés par le moteur. Un Duel du tournoi exporté puis repris entre deux profils Chromium indépendants retrouve ses cinq cartes dans le même ordre. Les essais couvrent aussi fichier endommagé, refus, quota et modification concurrente. |
| 7 · Coûts et contrôle | Sur 8 Duels de Numéro 22 avec deux ou trois changements de contrôle, 8/16 → 16/16 étapes nommées. L’animation suit la bonne zone dans 4/8 → 8/8 cas. 360/360 reprises et 8/8 anciennes sauvegardes sans le second libellé. |
| 8 · IA | 126/234 → 234/234 décisions conformes, soit 53,85 % → 100 % sur ce jeu d’essai. Les 198 combats passent de 102 à 198 réussites et de 96 à zéro défaite par épuisement. Les 36 substitutions passent de 24 à 36 réussites. |

L’IA difficile anticipe ses deux prochains tours. Le niveau normal anticipe un tour. La prévision tient compte des restrictions publiques et suppose que les effets continus visibles restent actifs. L’ancien essai de pioche qui imposait un seul tour aux deux difficultés a été adapté pour faire jouer le second tour et vérifier le nombre de cartes restantes au bon seuil. Le moteur et les scripts de cartes épinglés restent inchangés.

**Carnet → Fluidité en ville** mesure six secondes sur place ou pendant la marche. Le rapport donne les intervalles entre images, le temps GPU si disponible, les appels de dessin, les triangles, la taille des tableaux de géométrie sans double comptage et la mémoire JavaScript si accessible. Il ne contient aucun identifiant matériel. La mémoire vidéo exacte reste inconnue.

La machine de contrôle utilise Chromium et SwiftShader. Pendant des essais en parallèle, le mode Éco a produit 1,8 et 2,4 images/s sur les deux fenêtres. La géométrie de la scène de test occupait 1 035 616 octets de tableaux. Ces valeurs reflètent la charge de la machine et le rendu logiciel. Le test doit encore être exécuté sur les deux familles de GPU physiques.

Le catalogue reste à 498 illustrations locales sur 14 356 cartes, 143 illustrations de Jetons sur 240, 329 Terrains illustrés sur 329 pour le périmètre TCG et 339 sur 344 au total. Aucun ajout de carte ou d’illustration de substitution. Le tableau de bord historique reste à 34 indicateurs au maximum sur 52.

## Vérifications d’ensemble

Les sept groupes Node ont exécuté 6 248 tests dans 321 fichiers, sans échec, annulation ni test ignoré. Le groupe de 953 essais contenant la prévision sur deux tours a été entièrement rejoué après la correction de ce contrôle. La compilation de production a réussi et l’audit des dépendances de production n’a relevé aucune vulnérabilité connue.

Les essais du plateau Xyz sur 320, 390 et 1 440 pixels ont couvert une reprise avec sélection de Matériel et une perte du contexte WebGL. Le test de développement du tournoi a vérifié la défaite avec deux étoiles, la réinscription et le retour en ville après une victoire simulée. La séquence de la Tour et le changement de finition ont été contrôlés sur 390 et 1 024 pixels avec une sauvegarde préparée.

## Reproduire les essais

Les tests de transfert et du moteur utilisent les ressources locales. Les audits d’interface nécessitent Playwright et Chromium. Lancer le serveur de développement dans un terminal séparé pour les deux commandes Python.

```sh
npm run build
node --test --test-isolation=none test/star-*.test.js tests/star-circuit-native.test.mjs tests/duel-transfer.test.mjs
node --test --test-isolation=none tests/native-draw-horizon.test.mjs tests/native-xyz-switches.test.mjs tests/native-double-replay.test.mjs
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
python3 scripts/audit-city-tour.py --output ../controle-tour
python3 scripts/audit-duel-transfer.py --output ../controle-transfert
```

## Huit pistes pour la suite

1. Comparer les relevés sur GPU mobile et carte dédiée et ajuster les niveaux de détail à partir des mesures.
2. Ajouter des défis de Duel au Port et aux Jardins avec les Decks déjà vérifiés.
3. Rendre les cérémonies rejouables depuis le carnet avec le bon gain et le bon gant.
4. Donner aux adversaires une réponse liée aux souvenirs rapportés de chaque quartier.
5. Proposer des objectifs de revanche autour des Invocations Synchro, Xyz et Lien.
6. Tester le transfert de sélections multiples entre Firefox, Safari et Chromium.
7. Étendre les contrôles de reprise aux coûts successifs de plusieurs Maillons avec bannissement et retour.
8. Mesurer les décisions de pioche sur trois tours avec suppression d’un effet continu entre deux Draw Phases.
