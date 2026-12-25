# Duel 2.5D · V26 du 20 décembre 2026

## Sur le plateau

Quand le moteur demande une zone, les boutons reproduisent les colonnes du plateau. Les numéros adverses vont de 5 à 1. Les cases hachurées indiquent les emplacements indisponibles. Le joueur peut toucher une zone éclairée, utiliser son numéro ou déplacer le focus avec les flèches. Début et Fin rejoignent les extrémités de la rangée. Entrée ou Espace sélectionne la zone. La réponse part uniquement après confirmation.

Pour un choix unique, sélectionner une autre zone déplace le repère. Toucher à nouveau le choix l’efface. Pour plusieurs zones, les choix précédents restent en place une fois le maximum atteint. On peut annuler le dernier choix. Si deux adresses de la même Zone Monstre Extra sont proposées, le joueur doit préciser le camp. Le mode liste reste disponible.

## Journal et import

Dans le journal, « Jetons » affiche le nombre d’entrées concernées parmi les 64 plus récentes. Le journal reconnaît les utilisations comme Matériels Fusion et Rituel, les Sacrifices de coût ou d’effet, les changements de contrôle et de position, les déplacements et les échanges. Un départ par effet dont la destination est indéterminée est signalé sans inventer de destination. Une destruction en combat reste rattachée à l’étape de dommages. Une utilisation comme Matériel ne garantit pas la réussite de l’Invocation.

Dans le Deck personnalisé, vérifier une liste YDK avec Ctrl + Entrée ou ⌘ + Entrée affiche les lignes à corriger. Une proposition individuelle nécessite un choix du joueur. Les lignes ayant une correspondance unique peuvent être examinées et confirmées en un lot. Les doublons de titre, les valeurs inconnues et les erreurs de section restent à traiter séparément. Échap revient sur la préparation du lot. « Annuler la dernière correction » permet de revenir en arrière tant que le brouillon reste actif. La validation du format et la confirmation du remplacement du Deck restent distinctes. Les limites sont de 64 Kio en UTF-8 et 90 diagnostics par vérification.

## Décisions de l’IA

Pour Dragon et Ariel, l’IA tient compte de cinq protections supplémentaires. Elle suit notamment la résolution publique de l’effet au Cimetière de Réapparition de l'Œil Maléfique, son annulation éventuelle et son expiration au tour suivant. Les autres cas portent sur les Zones Terrain, les protections par colonne et l’Armure d'Argent Métallisée. Le moteur fournit les choix légaux.

Pour le remplacement d’une destruction par Sanctuaire du Roi du Feu (Fire King Sanctuary), l’IA privilégie Ulcanix puis Ponix puis Barong. Elle cherche ensuite à conserver ses réponses en main et sa puissance de combat. Cette stratégie ne consulte pas le contenu du Deck. Elle ne modélise pas encore toutes les restrictions publiques ou les effets déjà dépensés. Les 168 essais comprennent 84 scénarios à deux menaces. Les 88 effets attendus se décomposent en 40 Invocations par Ulcanix, 24 retours de Ponix et 24 recherches de Barong.

## Comparaison avec la V25

Référence Git V25 `cd671cd`. Les cinq séries ont été rejouées sur les mêmes cas.

| Contrôle | V25 | V26 |
|---|---:|---:|
| Choix face aux cinq protections | 41/58 | 58/58 |
| Choix du monstre FEU avec Fire King Sanctuary | 80/168 | 168/168 |
| Actions publiques de Jetons identifiées après Invocation | 4/20 | 20/20 |
| Remplacement direct d’une zone avant confirmation | 0/172 | 172/172 |
| Lignes YDK erronées signalées en une passe | 1/90 | 90/90 |

Le placement compare les paires ordonnées de zones distinctes de même catégorie pour SELECT_PLACE et SELECT_DISFIELD sur un DOM de test avec l’adaptateur natif. Le navigateur vérifie séparément les Invocations et la condamnation de deux zones. Le journal est mesuré sur 15 scénarios du moteur avec 30 Invocations et 20 actions suivantes. Les essais YDK vérifient également les trois Decks de départ rétablis puis validés, et six saisies non résolues préservées.

Le classeur passe de 48 à 53 objectifs atteints sur 73 à périmètre commun, soit de 65,75 % à 72,60 %. Le bilan V25 publié suivait 68 objectifs. Les 52 indicateurs intégrés à l’interface restent à 34 objectifs atteints. Chaque contrôle compte une fois, quelle que soit sa taille. Le résultat ne mesure ni la conformité exhaustive aux règles TCG ni la fidélité graphique.

L’inventaire conserve 498 références illustrées sur 14 356, dont 406 faces complètes et 92 recadrages. Il comprend 339 Terrains illustrés sur 344 et 143 Jetons disposant de leur propre visuel sur 240. Aucune carte, illustration ou géométrie de personnage supplémentaire n’est incluse. Atteindre la première décision du moteur pour une carte ne vérifie pas tous ses effets. La liste Advanced embarquée est celle du 19 octobre 2026 avec l’entrée différée de novembre.

## Reproduire les contrôles

Depuis la racine du dépôt avec les dépendances installées, utiliser Node.js 24 et, pour les parcours visuels, Chromium et Playwright pour Python.

```sh
node --test --test-isolation=none tests/native-temporary-protection.test.mjs tests/native-fire-king-sanctuary.test.mjs tests/token-journal-actions.test.mjs
node --test --test-isolation=none test/duel-board-decision-controller.test.js test/deck-exchange.test.js
node scripts/audit-fire-king-sanctuary.mjs
node scripts/audit-token-journal.mjs
node scripts/audit-catalogue-start.mjs
npm run audit:progress
npm run check
python3 scripts/audit-token-duel.py --output ../controle-moutons
python3 scripts/audit-token-duel.py --scenario adventurer --output ../controle-aventurier
python3 scripts/audit-board-duel-events.py zones --width 1440 --width 390 --width 320 --output ../controle-zones
python3 scripts/audit-deck-exchange.py --output ../controle-ydk
```

## Étapes suggérées

1. Vérifier les effets déjà utilisés et les blocages publics avant de choisir le monstre FEU.
2. Tester les protections des cartes Posées en Main Phase 2, leur annulation et leur expiration.
3. Étendre les contrôles de placement aux interruptions entre le choix de zone et la position, dans chaque vue.
4. Filtrer le journal des Jetons par camp et par tour tout en respectant les informations cachées.
