# Domino V47 : boutique Kame et façade KaibaCorp

## Périmètre livré

Une salle publique de Kame Game Store est maintenant jouable depuis la route de Domino. Elle contient les vitrines latérales, les boîtes de jeux, le comptoir arrière, Solomon, le présentoir du fond, le calendrier et les deux portes. Quatre repères se visitent à pied ; la cinquième destination est la sortie. L’entrée fonctionne depuis le bouton du lieu ou la porte rouge 3D. Le retour par la porte, le bouton Rue de Domino et Échap retrouve la position extérieure de la visite. La position et le carnet sauvegardés dans la baie ne changent pas.

La tour de KaibaCorp reprend désormais la façade incurvée et les couleurs observées dans la série DM : vitres bleues, ossature claire, portail jaune, enseigne rouge et cube KC. Trois statues du véritable Dragon Blanc aux Yeux Bleus réutilisent son modèle déjà présent dans le jeu, avec un matériau de pierre. Les lettres GAME de Kame ont aussi une épaisseur et suivent le débord arrondi.

| Périmètre nommé | Résultat | Portée |
| --- | --- | --- |
| Intérieurs prioritaires Kame / musée / aquarium / KC | 1/4 | Salle publique Kame livrée ; les trois autres ne sont pas déclarés réalisés |
| Repères publics de la salle Kame | 4/4 | Comptoir, vitrines gauche/droite, porte du fond |
| Sortie et retour au lieu extérieur | Disponible | Porte à pied, bouton et Échap |
| Paires de repères de la salle contrôlées | 25/25 | 20 déplacements entre repères différents et 5 positions identiques |
| Paires de lieux extérieurs conservées | 49/49 | 42 déplacements entre lieux différents et 7 positions identiques |
| Références visuelles regardées pour cette V47 | 3 | Intérieur Kame, façade Kame et façade KC dans DM |
| Fidélité globale 1:1 | Non certifiée | Les cotes absolues, les détails invisibles et plusieurs poses restent inconnus |

## Références réellement consultées

Les trois images ont été regardées dans un navigateur éphémère, avec cache désactivé et téléchargement d’assets refusé. Aucun fichier de ces images n’est enregistré dans le dépôt ou utilisé comme texture. La consultation n’a pas repris les captures de motos refusées en V46.

| Source | Observation utilisée |
| --- | --- |
| [Kame Game Store](https://yugipedia.com/wiki/Kame_Game), [vue intérieure DM](https://img.yugipedia.com/6/6c/Kame_inside.jpg) | Pièce étroite, murs violets, carrelage vert, vitrines basses de chaque côté, dessus de bois clair, comptoir au fond, petit présentoir arrière gauche, boîtes sur une étagère arrière, calendrier et porte du fond à droite |
| [Façade Kame DM](https://img.yugipedia.com/5/57/KameGame.png) | Entrée arrondie, débord vert, lettres GAME épaisses et porte rouge vitrée |
| [Siège KaibaCorp](https://yugipedia.com/wiki/KaibaCorp_head_office), [vue DM](https://img.yugipedia.com/3/3e/KaibaCorp.png) | Façade bleue incurvée et striée de montants clairs, soubassement jaune, enseigne rouge, cube KC et grandes statues blanches |

Le texte du siège confirme treize niveaux en comptant le rez-de-chaussée, deux sous-sols, trois statues de Dragons Blancs et une arène intérieure. Les trois statues sont donc présentes, mais la vue ne donne pas la position exacte de la troisième. Leurs poses reprennent un modèle de carte existant et ne sont pas certifiées identiques aux sculptures de l’anime.

La porte du fond de Kame demeure fermée. Le texte confirme un logement familial dans le bâtiment, mais la destination précise de cette porte n’a pas été vérifiée. Le plafond, les dos de meubles, les couvertures illisibles des jeux et les dimensions sont des interprétations nécessaires à une pièce navigable. Aucune nouvelle illustration de personnage ou de monstre n’a été inventée sur les boîtes ; elles ne constituent pas des cartes jouables. Le placement de Solomon derrière le comptoir et sa taille de 1,58 m reprennent le modèle existant et restent des choix d’intégration sans cote canonique validée.

## Mesures et level design

Level Design Master a été résolu pour cette tâche par lecture de `main`, puis actualisation de la copie centrale à `027a64122f07f68fec7fc7a672990c8b4e0202de`. Le guide, les références genres / implantation / étages et deux cas du corpus ont été consultés. Le repère de la porte rouge conserve une orientation claire lors du passage intérieur/extérieur ; les meubles restent hors des accès utiles. Les combats, armes et sauts des exemples Titanfall 2 / Half-Life 2 ne sont pas transposés à cette visite pacifique.

| Mesure | Avant | Après | Nature de la preuve |
| --- | --- | --- | --- |
| Salle publique Kame | Absente | 6,8 × 9 m, hauteur libre 3,35 m | Dimensions de travail du modèle, pas cotes canoniques |
| Aisle entre vitrines | Absente | Environ 4,6 m physiques | Emprises du décor ; marge de corps appliquée au contrôleur |
| Parcours entrée → comptoir → gauche → droite → porte du fond → sortie | Absent | 23,191 m | Calcul du tracé praticable |
| Marche intérieure | Absente | 2,53 m/s | Contrôleur extérieur réutilisé avec cadence intérieure ×0,62 |
| Guidage intérieur | Absent | 2,96 m/s | Déplacement seul, environ 7,84 s sur le parcours cité |
| Sol intérieur | Absent | 768,05 m dans la scène séparée | Alignement des semelles et du picking |
| Parcours extérieur des sept lieux | 375,662 m | 375,662 m | Tracé conservé malgré les socles des statues |

La salle utilise des coordonnées indépendantes du parcours extérieur. Les vitrines, le comptoir et la zone de service constituent des obstacles. Le contrôleur vérifie chaque segment et cède immédiatement au clavier ou au joystick. Les caméras restent dans la pièce ; elles masquent le corps du joueur lorsqu’un mur oblige la caméra à s’en approcher. La vue subjective et le glisser utilisent la position intérieure. Les détails d’un meuble se regardent depuis son point d’approche, sans traverser sa géométrie.

Le mobilier emploie des instances GPU, des boîtes à arêtes adoucies, des vitres transparentes et des matériaux physiques. Le mode Standard prévoit une lumière directionnelle avec ombres ; la qualité Éco conserve un éclairage plus simple. Ces choix ne constituent pas une certification AAA.

## Vérification

```sh
node --test --test-isolation=none test/battle-city-interiors.test.js test/battle-city-places.test.js
python3 scripts/audit-battle-city-interiors.py --output /workspace/v47-qa/domino/ui-final --width 390 --width 1280 --width 742
```

Sept tests ciblés passent : routes intérieures et extérieures, interruptions et collisions, alternance des scènes et des caméras, picking de la porte et des repères, conservation des coordonnées extérieures et libération idempotente des ressources en Éco et Standard.

L’application complète a passé la visite Kame en 390 × 820, 1 280 × 790 et 742 × 390. Chaque format traverse les quatre repères, sort par la porte, rentre à nouveau, ressort par Échap et conserve le carnet et la position de la baie. La vue subjective, le glisser de caméra, le clavier et le joystick tactile ont passé leurs contrôles. Les captures d’entrée et du comptoir ont été inspectées ; une étagère qui coupait le visage de Solomon a été reculée et les vitrines rendues creuses pour montrer réellement leur contenu.

Le rapport de l’application est `/workspace/v47-qa/domino/ui-final/report.json`. Les contrôles de façade KC et d’approche du souvenir sont conservés dans le même dossier QA sous `exterior` et `kc-camera`, séparément des mesures calculées. Les essais utilisent Chromium / SwiftShader sous Linux ; téléphone physique et Safari restent à mesurer.

## Reste à faire

Le musée, l’aquarium et le siège KaibaCorp n’ont pas encore de nouvel intérieur jouable dans cette route. Les textes consultés décrivent leurs usages, mais les vues disponibles ne suffisent pas à certifier un plan complet : salle de l’exposition égyptienne, circulation publique du bassin et arène/bureaux de KC demandent des références supplémentaires. Le spectacle de l’aquarium et son île de Duel restent également à intégrer à cette nouvelle route.

Kame conserve une seule pièce publique. L’étage et les espaces privés, la tortue de l’enseigne, les couvertures originales des boîtes et les dimensions exactes restent à établir. Pour KC, le couronnement non visible, les dimensions absolues, les poses de statues et leur implantation complète restent interprétés. La police des lettres 3D est Helvetiker, fournie avec Three.js ; sa notice complète est embarquée dans les métadonnées du modèle pour rester présente après minification. Ce n’est pas une certification de la typographie originale de l’anime.
