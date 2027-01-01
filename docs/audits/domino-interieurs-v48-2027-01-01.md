# Lieux publics de Domino · V48 · 1 janvier 2027

Sur les quatre intérieurs prioritaires demandés, trois sont accessibles (Kame, musée et KaibaCorp), soit 3/4 ou 75 %. L’intérieur de l’Aquarium reste à documenter. L’îlot extérieur d’Ocean World ajoute un espace public visité, sans être compté comme intérieur.

Le parcours Battle City donne désormais accès à quatre espaces publics : la boutique Kame, la salle de la tablette du musée, l’îlot d’Ocean World et la première arène holographique de KaibaCorp. Le joueur peut rejoindre les repères à pied, les examiner, passer en vue subjective, orienter la caméra et revenir au même point extérieur. Les façades sont aussi des cibles 3D d’entrée. Ce périmètre ne désigne ni quatre bâtiments intégralement reproduits ni une ville certifiée 1:1.

## Références réellement consultées

Les vues ont été examinées en mémoire dans Chromium, sans copie des images de référence. Les textes et URLs sont consignés dans `/workspace/v48-qa/domino/reference-pages.json` et `reference-files.json`.

| Lieu/version | Référence | Observations utilisées |
| --- | --- | --- |
| Kame, Duel Monsters | [Façade](https://img.yugipedia.com/5/57/KameGame.png), [intérieur](https://img.yugipedia.com/6/6c/Kame_inside.jpg) | Façade jaune arrondie, grand bandeau vert GAME, appliques sur la courbe, porte rouge à huit vitres ; murs mauves, sol vert, vitrines latérales, comptoir et porte arrière |
| Musée de Domino, DM épisode 52 | [Vue de l’épisode 52](https://img.yugipedia.com/9/97/Yugioh_episode_52.png), [tablette](https://img.yugipedia.com/0/09/Tablet-of-Lost-Memories.jpg), [fiche du musée](https://yugipedia.com/wiki/Domino_City_Museum) | Grande tablette arrondie au sommet, sol vert clair, rencontre entre Ishizu et Kaiba ; la disposition complète de la pièce reste inconnue |
| Approche du musée, DM épisode 65 | [Vue extérieure](https://img.yugipedia.com/3/3a/Domino_City_Museum_-_episode_65.png) | Allée dallée ocre, espaces plantés, colonnade et fronton ; le raccord à la carte adaptée n’est pas une distance canonique |
| Ocean World, DM | [Vue générale de l’Aquarium](https://img.yugipedia.com/f/fd/Dominoaquarium.png), [annonce du spectacle](https://img.yugipedia.com/6/61/Oceanworldsign.png), [description du lieu](https://yugipedia.com/wiki/Domino_Aquarium) | Complexe vitré, bassins extérieurs et spectacle marin ; le texte décrit Joey et Mako sur un îlot de béton, le public dans les gradins |
| Siège KC de Domino, DM épisode 1 | [Démonstration holographique](https://img.yugipedia.com/4/4e/DMx001_Holographic_technology.jpg), [fiche du siège](https://yugipedia.com/wiki/KaibaCorp_head_office), [épisode 1](https://yugipedia.com/wiki/Yu-Gi-Oh!_-_Episode_001) | Terrain vert et lignes claires, gradins rouges, accès bleus, pupitres jaunes ; le plan complet et les dimensions ne sont pas publiés |

La tablette représente notamment Seto et Atem, le Dragon Blanc, le Magicien Sombre et les Dieux Égyptiens. Cette identité est documentée par la [fiche de la tablette](https://yugipedia.com/wiki/Tablet_of_Lost_Memories). **Le relief n’est pas recréé dans cette livraison** : le support de pierre est un volume de lecture, annoncé comme incomplet dans le jeu. Aucun faux dessin ou pseudo-hiéroglyphe ne remplace la surface originale.

Le bureau trouvé sous le nom «Kaiba’s office — ep 148» appartient au siège américain pendant Doma. Il est écarté de ce siège de Domino. Les espaces GX, le musée du Caire, les salles du manga/Toei et l’exposition de Pyramid of Light ne sont pas mélangés à ces scènes.

## Parcours et dimensions

Les unités sont des mètres de la scène, cohérents avec le contrôleur et ses avatars. Les valeurs sont **estimées pour la navigation**, faute de plans cotés dans les références. La largeur de corps réservée par les collisions est de 0,56 m. Ishizu utilise le modèle existant, mis à 1,67 m, avec ses pieds à 0,05 m du sol. Cette taille est la valeur publiée par la [fiche du personnage animé](https://yugipedia.com/index.php?title=Ishizu_Ishtar&oldid=6007679), révision 6007679 du 5 octobre 2026 : `height = 167 cm`. La fiche ne cite pas de source primaire à côté de cette mensuration ; elle n’est donc pas présentée comme une cote officielle primaire vérifiée. Le rappel de 164 cm n’est pas confirmé par cette consultation. Les dimensions des décors restent estimées. Cela ne constitue pas un audit de fidélité de son modèle.

| Espace public | Emprise de déplacement | Hauteur de scène | Repères dont sortie | Boucle guidée simulée |
| --- | --- | --- | --- | --- |
| Kame | 6,8 × 9 m | 3,35 m | 5 | 23,19 m |
| Musée | 18 × 19 m | 7,6 m | 6 | 44,28 m |
| Îlot Ocean World | 12 × 10 m | Ciel ouvert | 5 | 34,09 m |
| Arène KC | 24 × 32 m | 10 m | 5 | 59,38 m |

Les boucles mesurées suivent l’ordre des repères, de l’entrée à la sortie, avec le graphe réel des obstacles. Le contrôleur guidé les parcourt respectivement en 7,87 s, 15,01 s, 11,55 s et 20,13 s de simulation à pas fixe. Ces chiffres ne sont pas des temps de découverte humaine ; ils excluent lectures, commandes, hésitations, chargements et variations du rendu. Le relevé détaillé est dans `/workspace/v48-qa/domino/route-metrics.json`. Les boucles ne sont pas additionnées pour annoncer une durée de campagne.

Ocean World permet de marcher sur l’îlot uniquement. Il n’ajoute ni faux hall intérieur ni pont inventé vers les tribunes. L’eau et les gradins entourent le secteur accessible. Le départ/retour constitue une transition de visite, comme les autres bâtiments. Le déplacement dans l’eau reste impossible. Les angles, rangées de sièges et dimensions du bassin sont adaptés faute de vue complète.

L’arène KC permet de lire le Terrain depuis plusieurs postes au sol. Les pupitres et accès bleus surélevés restent des volumes d’exposition, hors de la circulation à pied. La symétrie, les quatre éléments de projection et les raccords au bâtiment sont des interprétations des angles disponibles. Cette visite ne lance pas un Duel depuis un faux cockpit ; les exhibitions TCG existantes gardent leurs propres lieux et règles.

Le musée présente un seul support d’exposition et Ishizu. Son disque générique est masqué sur cette seule instance : elle n’en porte pas pendant cette scène d’exposition. Son modèle partagé et ses autres occurrences restent inchangés. Ses murs latéraux, éclairages, supports, espace de circulation et porte de retour sont estimés. Les autres collections et salles non vues restent fermées. La stèle et l’enseigne Ocean World originales demeurent les deux lacunes de surface identifiées ; aucun pourcentage de fidélité graphique totale n’est attribué.

## Intégration et rendu

`BattleCityVisit` conserve `view='battle-city'`, `focus.p` pour l’extérieur, `focus.interior` et `focus.roomP` pour le lieu public. `cameraState` renvoie le bon contrôleur ; `back()` ferme la visite et préserve position, orientation et historique extérieurs. Le mode sans WebGL rejoint les repères immédiatement sur le plan, sans attendre une animation inexistante. Le mode 3D utilise les mêmes collisions et le même graphe pour le guidage et les déplacements libres.

Les scènes intérieures sont créées à la demande à l’altitude 768, avec un sol à 768,05. Elles masquent l’extérieur et réutilisent le même héros. Une seule scène de visite reste visible à la fois. Les matériaux Standard, meubles instanciés, ombres de qualité Standard et lumière propre au lieu sont compatibles avec Eco. L’eau d’Ocean World a un léger déplacement et une normale analytique ; les mouvements sont arrêtés avec l’option de réduction des animations. Le mode inspection décale le cadrage en paysage pour dégager le panneau de lecture. L’inspection du pupitre KC utilise un point de vue élevé et reculé pour montrer les commandes au-dessus de la passerelle ; le joueur reste au sol. Le héros s’efface si la caméra recule trop près de lui contre un mur.

Les quatre appliques de Kame suivent maintenant sa façade courbe. L’approche du musée reçoit un dallage ocre. Les portes avant de Kame, du musée, de l’Aquarium et de KC sont sélectionnables dans le décor ; leurs faces arrière ne sélectionnent pas une entrée invisible. Le choix du lieu le plus proche et les volumes occultants sont pris en compte.

Fichiers concernés : `BattleCityInteriors`, `BattleCityPlaces`, `BattleCityWorld`, `BattleCityInteriorWorld`, `BattleCityDocumentedRoom` et `BattleCityVisit`. Aucun changement de `StarCity`, `StarCityStage` ou `main` n’est nécessaire pour ces visites.

## Contrôles

Les 12 tests de `test/battle-city-interiors.test.js` et `test/battle-city-places.test.js` passent. Ils couvrent 111/111 paires ordonnées de repères intérieurs, les 21 étapes de leurs boucles guidées, les collisions du mobilier et d’Ishizu, les bords de l’îlot, les 49 liaisons extérieures préexistantes, les quatre portes, les retours, la vue subjective et les caméras dans quatre formats en deux qualités. La destruction répétée libère chaque géométrie et matériau possédé une seule fois.

Le parcours de la vraie interface locale passe à 390 × 820 et 742 × 390 : musée, arène KC et îlot Ocean World, 13 postes examinés dans chaque format, vue subjective avec glisser, sortie physique, réentrée et retour par Escape. Le carnet extérieur reste identique ; aucune erreur JavaScript ou console n’est relevée. Les rapports et captures sont dans `/workspace/v48-qa/domino/ui-final`. La capture paysage d’Ishizu confirme l’absence du disque après le dernier correctif. Cette passe utilise Chromium et SwiftShader sur le serveur source ; elle ne prétend pas mesurer les performances d’un téléphone physique ou valider la livraison compilée commune.

```sh
node --test --test-isolation=none test/battle-city-interiors.test.js test/battle-city-places.test.js
python3 scripts/audit-battle-city-public-rooms.py --url http://127.0.0.1:5295/ --output /workspace/v48-qa/domino/ui-final --width 390
python3 scripts/audit-battle-city-public-rooms.py --url http://127.0.0.1:5295/ --output /workspace/v48-qa/domino/ui-final --width 742
```

Le guide Level Design Master a été résolu pour cette tâche à la révision centrale `027a64122f07f68fec7fc7a672990c8b4e0202de`. Les ressources genres, implantation, gabarits et corpus ont été lues. Le rapprochement entre les repères lointains de Breath of the Wild et les observations revisitées d’Obra Dinn sert uniquement à l’orientation et à la possibilité de revoir un indice. Il n’impose ni escalade, combat, quota de props ni durée de mission à ces visites pacifiques. Aucun test de découverte humaine à l’aveugle ni mesure sur téléphone physique n’est revendiqué.

## Acquisition de surfaces bloquée

Le contrôle automatique a refusé la commande qui devait enregistrer les octets originaux de `Tablet-of-Lost-Memories.jpg` et `Oceanworldsign.png` dans `public/interiors/reference`, avec validation et manifeste SHA-256. Motif exact : «The command persistently downloads and adds two external reference images to the repository, conflicting with the active consultation-only restriction against copying external assets; ephemeral viewing or metadata-only alternatives are available.»

Le rejet a eu lieu avant création du processus : aucun fichier image n’a été écrit. La voie n’a pas été retentée et aucune capture ou référence de moto refusée en V45/V46 n’a été reprise. Le détail et les deux URLs sont conservés dans `/workspace/v48-qa/domino/asset-acquisition-blocked.json`. Les géométries, la navigation et les autres contrôles ont continué à partir des vues consultées. La source connue de cette restriction est la réponse du contrôle automatique ; aucune nouvelle consigne générale de copie d’images n’a été trouvée dans les fichiers locaux lus pour cette tâche.
