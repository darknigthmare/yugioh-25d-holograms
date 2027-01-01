# Âme des cartes et souvenirs du Royaume · V46

Cette aventure facultative relie trois souvenirs du Royaume des Duellistes à la promenade de Domino. Elle ne prétend pas que Pegasus a capturé ces personnages pendant Battle City. Les supports de sceau sont des objets narratifs hors Deck. Ils ne créent aucune nouvelle carte jouable.

## Canon et adaptation

Les trois amis sont Solomon Muto, Mokuba Kaiba et Seto Kaiba. Pegasus enferme leurs âmes dans des cartes dans l’arc du Royaume des Duellistes. Leurs pages publiques ont été consultées en texte pour contrôler cet ancrage. Aucun fichier d’illustration ni extrait vidéo n’a été importé.

- [Solomon Muto](https://yugipedia.com/wiki/Solomon_Muto)
- [Mokuba Kaiba](https://yugipedia.com/wiki/Mokuba_Kaiba)
- [Seto Kaiba](https://yugipedia.com/wiki/Seto_Kaiba)

Les appels écrits ici, les lieux des trois sceaux dans la ville, les positions pédagogiques et les Duels TCG de sauvetage constituent une adaptation pour le jeu. Les listes de cartes et règles de Duel utilisées sont celles du moteur existant. Les positions préparées ne représentent pas les Decks exacts de Pegasus dans l’anime. Les portraits et modèles sont ceux déjà présents localement. Leur ressemblance 1:1 n’a pas été mesurée.

## Boucle jouable

Le joueur rencontre un sceau à Kame Game Store ou près du siège KaibaCorp. Il peut écouter son ami, étudier une position publique, réaliser une combinaison légale sur les cartes du Terrain, puis préparer un véritable Duel de sauvetage avec les Decks de prêt existants. Une confirmation d’Invocation du moteur natif ouvre la première préparation. Un bouton de réussite locale ne peut pas libérer un ami.

| Ami | Position préparée | Décision publique | Position locale |
| --- | --- | --- | --- |
| Solomon | Deux présences | Rappeler un monstre sans dépenser l’Invocation Normale, puis réunir deux Sacrifices | x −40, z 0 |
| Mokuba | Du Cimetière au Rituel | Rappeler le Niveau manquant, puis choisir les Sacrifices du Rituel | x 48, z −112 |
| Seto | Le troisième Dragon | Récupérer le troisième Dragon et choisir les trois Matériels Fusion | x 42, z −112 |

Le repère de cette route est à y 256. Les semelles des amis libérés reposent sur le sol piéton à y 256,05. Les trois dalles restent séparées d’au moins six mètres. Les supports ne bloquent pas les entrées des bâtiments. La vue rapprochée utilise la caméra de ce monde, sans ajouter un second déplacement ou un second héros. Le mode plat garde la même combinaison jouable. Toutes les actions utilisent des boutons accessibles au clavier et au tactile.

L’atelier possède Annuler, Recommencer, un indice et Retour au sceau. Chaque geste accepté est sauvegardé. Une reprise reconstruit la position dans le moteur puis rejoue ces gestes. Une preuve terminée doit être rejouée et confirmée par le moteur après rechargement. Les tableaux d’exercices ne modifient jamais le mélange ni le tirage du Duel réel. Le module ne reçoit aucune main adverse cachée.

La progression de sauvetage provient uniquement du carnet natif validé par le circuit. Une victoire du joueur sur un identifiant `soul-{ami}-{deck}` avec mise nulle libère l’ami. Défaite et égalité conservent le sceau et proposent une revanche. Une victoire passée reste acquise après un nouveau Duel perdu. Les sceaux brisés révèlent le modèle local de l’ami en 3D. La sauvegarde des leçons ne contient aucun champ de libération faisant autorité.

## Intégration

`SoulCards.js` exporte le catalogue pur `soulEncounters`, les fonctions de sauvegarde versionnée et `readSoulCardProgress(board, circuit)`. Il n’importe pas `StarCircuit`.

`SoulCardVisit.js` exporte `soulCardVisit`. Les callbacks `show`, `back`, `challenge` et `readCircuit` raccordent la visite au contrôleur de ville. La vue est `soul`. Le départ en Duel transmet `{captiveId, key, encounter}` au contrôleur, qui prépare le site natif correspondant. Le retour après préparation, Duel ou annulation revient au même souvenir.

`SoulCardWorld.js` exporte `createSoulCardWorld(parentRoot, options)`. Il fournit les trois sceaux, leurs portraits locaux, la transition de libération, les modèles libérés, le ray picking, la caméra et le repère du Duel. Le propriétaire appelle son `dispose` avant celui du monde parent. Les amis libérés sont masqués pendant le cast du Duel natif pour éviter les doublons.

## Vérification

Le niveau suit Level Design Master révision `027a64122f07f68fec7fc7a672990c8b4e0202de`. Le parcours modifié se concentre sur une découverte, une décision publique, sa conséquence native, un retour et une reprise. La route navigable et ses voies d’accès sont vérifiées dans le lot Battle City. Cette fiche sépare les gestes automatisés de toute mesure de découverte humaine.

| Contrôle | Source | Résultat |
| --- | --- | --- |
| Catalogue canonique, validation de sauvegarde, reprise des gestes et preuves | `tests/soul-cards.test.mjs` | 5 tests passés |
| Altitude, trois sceaux distincts, picking, trois amis libérés, géométrie finie et libération des ressources | `tests/soul-card-world.test.mjs` | 1 test passé |
| Trois combinaisons confirmées dans le moteur, puis leurs trois relectures | `scripts/audit-soul-hearts.mjs` | 6 Invocations natives confirmées, aucun ami libéré par l’entraînement |
| Parcours depuis l’application, tactile/clavier, préparation et annulation | `scripts/audit-soul-cards.py` | 320 × 820 plat et 390 × 820 en 3D passés, 3 combinaisons confirmées par format, 3 préparations annulées au bon sceau par format, reprise et preuve relue après rechargement, zéro erreur navigateur |
| Victoires réelles et libération depuis le carnet natif | `scripts/audit-soul-duels.mjs` | Lot parent passé, 3 victoires natives, 27 tours, 235 reprises, 3 amis libérés |

Les durées des actions automatisées sont des temps de test, pas une durée de campagne découverte. Aucun essai humain à l’aveugle ni mesure de performance sur téléphone physique ne permet encore de qualifier cette activité de qualité AAA ou de fidélité visuelle 1:1.
