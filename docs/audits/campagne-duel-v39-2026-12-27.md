# Duel V39 · Les feux du détroit

Comparaison avec la V38, révision `cdf535d`. Les pourcentages de cet audit concernent les scénarios indiqués dans chaque ligne. Ils ne mesurent ni l’ensemble des règles TCG ni la qualité artistique du jeu.

## Partir du port

Choisir **Entrer dans l’archipel** à l’accueil. Le dernier bac s’est perdu dans le brouillard. Le cadet de la salle attend des nouvelles de son frère. Chaque victoire alimente une lentille du phare. Les archives cachées sur les îles donnent un second choix pour guider les navires.

- Trois actes passent par les quais d’ambre, le jardin des échos et la citadelle du ciel. Trois ponts permettent de circuler librement. La progression déverrouille les rencontres.
- Les douze PNJ animés représentent les adversaires du parcours solo, avec quatre tenues déclinées dans les couleurs des trois îles. Leurs dialogues donnent les enjeux et des conseils avant le Duel. Les défis réutilisent les Decks et le moteur du parcours existant. Le catalogue des cartes et les illustrations restent inchangés.
- La caméra accompagne l’introduction, la suite de chaque victoire et les deux épilogues. Les séquences partagent certains mouvements de caméra. Elles peuvent être passées. Le rendu 3D stylisé utilise des modèles à facettes, des ombres, des particules, des instances, un ciel et une mer animés. Deux navires suivent la houle. Les sons de pas et la cloche suivent les réglages audio. Les dialogues sont écrits, sans doublage.
- Marcher avec les flèches, ZQSD ou WASD, courir avec Maj, tourner la caméra avec J et L ou par glissement, zoomer à la molette, interagir avec E et consulter la carte avec M. Sur écran tactile, utiliser le joystick ou choisir une destination sur la carte. Les déplacements automatiques suivent les ponts. Une vue de secours reste disponible en l’absence de WebGL.
- Après le Duel, choisir **Retour à l’archipel**. Les médailles sont communes au parcours solo et à la campagne. Pour interrompre le Duel, utiliser **Sauvegarder et quitter**, puis reprendre depuis l’accueil. Le carnet local `ygo_beacons_v1` conserve séparément position, archives et choix. L’export des médailles ne transfère pas ce carnet. Garder le même profil, le même hôte et le même port.

## Vérifications de la campagne

| Contrôle | Résultat | Ce qui a été fait |
| --- | ---: | --- |
| Défis reliés à la carte | 12/12 | Définition des rencontres, accès et progression du parcours |
| Trajets | 272/272 | 17 points de départ vers les 16 lieux, dont les trois archives et le feu central |
| Ordinateur, 1 024 × 768 | Réussi | Duel natif, suspension, reprise, abandon et retour au dialogue |
| Tactile simulé, 390 × 844 | Réussi | Collecte, rechargement du carnet et rencontre verrouillée |
| Épilogues, 320 × 844 | 2/2 | Choix et rendu des deux fins sur une sauvegarde préparée |

Le test de développement a simulé l’abandon adverse au premier poste pour contrôler le plan de victoire et le déblocage de l’Avant-garde. Il reste à jouer les douze victoires consécutives depuis un profil vierge. Le niveau de production AAA et la fidélité visuelle 1:1 ne sont pas établis.

## Chantiers 2 à 8

| Sujet | Mesure V39 | Détail |
| --- | ---: | --- |
| 2 · Qualité adaptative | 3/3 | Sous charge, le rapport de résolution passe de 1 à 0,64 à 320 px, de 1,5 à 1,25 à 390 px et de 1 à 0,9 à 1 440 px. Remontée vérifiée avec une horloge contrôlée. |
| 3 · Occlusion des consoles | 18/18 et 27/27 | Trois positions sur deux consoles et trois formats. Aucun pixel parasite mesuré sur les zones masquées. Les 27 superpositions contrôlées passent aussi. |
| 4 · Détail des modèles | −13,99 % | Sur six cadrages, la somme passe de 137 796 à 118 516 triangles. Cinq vues sont allégées. Les gemmes conservent leurs détails. |
| 4 · Gestes et cadrage | 1 344/1 344 et 13/13 | Sept gestes pour chacun des 192 profils, 4 032 poses et 32 256 points contrôlés. Les 13 rendus reviennent à leur aspect initial après le cycle 512, 224, 512 px. Ces tests portent sur les outils internes de prévisualisation. |
| 5 · Restauration WebGL | 3/3 | Interruption du contexte pendant le ciblage de Livre de la Lune. Vérification du focus, de la cible, de la sauvegarde, de la confirmation et de la résolution. |
| 6 · Retour d’un Xyz | 12/12 | Changement de contrôle, bannissement temporaire et retour dans la même Chaîne. Le retour ne rattache pas les Matériels perdus et ne restaure pas une ancienne cible. |
| 7 · Coûts combinés | 268/276 → 276/276 | De 97,10 % à 100 % sur huit Duels. Sont notamment couverts 80 bannissements face verso, huit défausses, douze paiements de LP et huit confirmations publiques. |
| 8 · Décisions de pioche | 149/181 → 181/181 | De 82,32 % à 100 % sur 39 combats, 42 états du Terrain, 16 substitutions, 64 interruptions et 20 réponses. Les défaites évitables par épuisement du Deck passent de six à zéro. Avec les 121 contrôles antérieurs, 302/302. |

Les essais graphiques utilisent Chromium et SwiftShader. Ils établissent le fonctionnement de la réduction de charge et du masquage sur ce moteur logiciel. Il reste à mesurer les temps d’image sur des appareils physiques. Le masque des dix pièces ajoute un appel de dessin. Les passes de halo peuvent porter le surcoût total à quatre à six appels.

## Validation et inventaire

- Les 309 fichiers de tests Node répartis en six groupes totalisent 6 193 réussites. Aucun échec, abandon, test en attente ou ignoré. La compilation de production réussit avec les avertissements de taille de certains modules et de résolution du WASM au chargement. L’audit npm des dépendances de production ne signale aucune vulnérabilité connue.
- Le tableau de bord historique reste à 34 indicateurs au maximum sur 52 (65,38 %). Les Terrains illustrés couvrent 329/329 pour le périmètre TCG et 339/344 toutes références confondues (98,55 %). Les illustrations locales couvrent 498/14 356 cartes (3,47 %) et 143/240 Jetons (59,58 %).
- Les trajets et la progression se contrôlent dans [le test du récit](../../test/beacon-story.test.js) et [l’essai navigateur](../../scripts/audit-beacon-story.py). Voir aussi les contrôles de [charge](../../scripts/audit-arena-performance.py), [masquage](../../scripts/audit-arena-burst.py), [cadrage](../../scripts/audit-model-crops.py), [ciblage](../../scripts/audit-board-xyz.py), [coûts](../../scripts/audit-native-mixed-costs.mjs) et [pioche](../../scripts/audit-native-draw-limits.mjs).

## Huit suites proposées

1. Mesurer la fluidité et la mémoire sur téléphones et ordinateurs équipés de GPU différents.
2. Varier les reliefs et les chemins de chaque île.
3. Donner aux moments clés des plans de caméra spécifiques et faire évoluer la lumière au fil des actes.
4. Ajouter des quêtes annexes aux trois archives et des dialogues après le dénouement.
5. Intégrer le carnet de voyage à l’export et à la restauration de la progression.
6. Tester la perte de contexte graphique en pleine traversée et pendant les cinématiques.
7. Étendre les contrôles Xyz au retour à l’Extra Deck et aux coûts interrompus.
8. Croiser plusieurs remplacements simultanés de pioche avec les interdictions de piocher.
