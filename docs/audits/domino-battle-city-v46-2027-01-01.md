# Parcours Battle City V46

## Périmètre et méthode

Un quartier facultatif séparé relie sept lieux connus de Domino. Il ne remplace ni ne renomme la baie originale. Les coordonnées restent propres à la visite, à l’altitude 256 ; le déplacement ne modifie pas la position sauvegardée dans la baie. Les Duels proposés sont des exhibitions TCG adaptées, sans prétendre reproduire les Decks ou les règles particulières d’un épisode.

La méthode Level Design Master a été lue dans la copie centrale à la révision `027a64122f07f68fec7fc7a672990c8b4e0202de`, avec les références genres, monde et implantation. Le diagnostic du corpus sur la respiration a aussi été consulté. Le principe retenu est un retour au calme et un choix de destination avant chaque Duel. Les menaces de Left 4 Dead ne conviennent pas à cette visite pacifique ; la séparation entre décor périphérique et surface lisible, illustrée par Tetris Effect, s’applique au plateau TCG.

Les textes des sept pages ci-dessous ont été consultés en ligne. Six illustrations de l’anime ont été regardées dans un navigateur éphémère avec cache désactivé et téléchargements refusés. Aucun fichier d’image de référence n’a été enregistré ou ajouté aux assets. Aucun service de génération n’a reçu ces images.

| Lieu | Source consultée | Éléments visuels observés et réalisés |
| --- | --- | --- |
| Kame Game Store | https://yugipedia.com/wiki/Kame_Game | Entrée jaune arrondie, débord vert, enseigne GAME, porte rouge à vitrages, toits verts à plusieurs pans |
| Lycée de Domino | https://yugipedia.com/wiki/Domino_High_School | Longues rangées de fenêtres bleues, bandes horizontales grises, travée centrale jaune et horloge sous un toit rouge |
| Place de l’Horloge | https://yugipedia.com/wiki/Clock_Tower_Square | Fontaine circulaire avec horloge sur mât, place carrelée et façades vitrées ; aucun clocher gothique ajouté |
| Musée de Domino | https://yugipedia.com/wiki/Domino_Museum | Fronton triangulaire, colonnade centrale, ailes latérales et escalier d’approche |
| Aquarium de Domino | https://yugipedia.com/wiki/Domino_Aquarium | Hall vitré, toiture bleue et bassin extérieur avec île en béton ; détails de structure simplifiés |
| Jetée de Domino | https://yugipedia.com/wiki/Domino_Pier | Ponton au-dessus de l’eau, charpente métallique et chaînes du Duel Yugi/Joey |
| Siège de KaibaCorp | https://yugipedia.com/wiki/KaibaCorp_head_office | Texte consulté : douze étages au-dessus du rez-de-chaussée, bureaux et arène intérieure. Le volume du bâtiment reste provisoire ; sa façade n’est pas déclarée comparée à une référence Battle City |

Les images réellement observées sont `KameGame.png`, `Domino_High_School.jpg`, `Domino_Museum.jpg`, `Dominoaquarium.png`, `Clock_Tower_Square_-_ep_56.png` et `DMx075_Duel_Setup.jpg` sur `img.yugipedia.com`. Les métadonnées et adresses peuvent être conservées comme texte ; les images ne sont pas distribuées avec cette V46.

## Parcours et proportions

Les mêmes coordonnées servent au décor, aux interactions, aux obstacles, aux destinations et aux cours de Duel. Les bâtiments occupent leurs emprises réelles de modèle. Les pupitres de souvenirs se trouvent sur des surfaces libres : Solomon `(-40, 0)`, Seto `(42, -112)`, Mokuba `(48, -112)`. Les socles mesurent 1,75 × 1,05 m. Leur volume et une marge de corps sont exclus de la navigation ; le guidage finit 1,50 m devant la stèle, puis ouvre le souvenir. Ces souvenirs appartiennent explicitement au Royaume des Duellistes ; ils ne sont pas présentés comme des captures pendant Battle City.

| Mesure | Avant | Après | Source et statut |
| --- | --- | --- | --- |
| Lieux de cette route séparée | Absente | 7 | Données sources et tests |
| Liaisons du réseau d’audit | Absentes | 8 réversibles | Modèle LDM, simulation |
| Parcours entrée → sept lieux | Absent | 375,662 m | Contrôleur partagé et tracé de navigation, simulation |
| Marche sans arrêt | Non applicable | 92,07 s à 4,08 m/s | Calcul, hors lecture et Duel |
| Guidage sans arrêt | Non applicable | 78,76 s à 4,77 m/s | Calcul, hors lecture et Duel |
| Sprint continu | Non applicable | 52,18 s à 7,2 m/s | Borne théorique, sans temps de décision |
| Sol des cours natifs | Non applicable | 0,05 m local | Contrat d’intégration |
| Origine plateau natif | Non applicable | 0,23 m local, échelle 0,213 | Conversion partagée des cartes et caméras |

Le quartier couvre 138 × 160 m de terrain principal et une jetée de 24 × 26 m. Les routes ont deux trottoirs et des traversées lisibles. Un réseau de visibilité évite les bâtiments, la fontaine, les marches du musée, les troncs et les poteaux de la jetée. Le contrôleur vérifie aussi le segment entre deux pas ; le sprint ne traverse pas un angle de façade. L’eau reste hors du sol praticable. Les distances entre lieux sont une adaptation et ne constituent pas une carte canonique à l’échelle 1:1.

Il s’agit d’une promenade facultative courte, complétée par les trois lieux d’exhibition et les souvenirs. Les 79 secondes de guidage ne sont pas annoncées comme une campagne complète de plusieurs dizaines de minutes. Aucun combat, aller-retour répété ou ralentissement n’est imposé pour augmenter artificiellement sa durée.

## Contrôles

`node --test --test-isolation=none test/battle-city-places.test.js` : quatre tests réussis. Ils couvrent les 49 trajets entre lieux, le circuit intégral avec le contrôleur réellement utilisé, l’interruption manuelle et la reprise, 3 000 pas aléatoires avec collisions, deux qualités géométriques, les caméras, le picking dans les coordonnées mondiales, la conservation des métadonnées des Duels et le nettoyage idempotent. Les ressources d’un module enfant tel que SoulCardWorld gardent leur propre propriétaire.

Le contrôle LDM `world.py` retourne `within_model`, sans lieu inaccessible ni branche sans retour. Son taux de couverture ne mesure que les seuils du modèle de réseau. Il ne certifie ni la qualité visuelle ni la durée d’une découverte humaine.

La passe combinée avec `test/star-duel-arena.test.js` termine à douze tests réussis, y compris les arènes existantes et la nouvelle projection agrandie.

Le script `scripts/audit-battle-city.py` ouvre l’entrée normale du jeu et teste les sept destinations, les vues d’observation, la vue subjective, le clavier, le joystick tactile et la sortie avec la position et l’historique de la baie inchangés. Cette boucle complète a passé les formats 390 × 820 et 1 280 × 790, sept lieux dans chacun. La vue subjective, le clavier et le joystick tactile ont passé leurs contrôles ; la position et l’historique de la baie restent inchangés à la sortie. Les captures Kame, lycée, place, musée, aquarium, KC et jetée ont été inspectées sur mobile ; Kame, musée et jetée ont aussi été inspectés sur bureau. Le rapport externe est `/workspace/v46-qa/battle-city-final/report.json`. Les temps muraux cumulés des annonces d’approche atteignent 138,621 s sur mobile et 329,226 s sur bureau dans Chromium logiciel partagé. Ils incluent les coûts de rendu et de chauffe et ne constituent pas des chronos de découverte humaine ni une comparaison entre appareils réels.

Une passe paysage fraîche en 742 × 390 a aussi validé Kame → siège KC → approche devant le sceau de Seto → ouverture du souvenir → retour à la même visite, puis V, clavier, joystick et sortie sans changer la sauvegarde de la baie. Elle utilise `--memory-route` et son rapport est `/workspace/v46-qa/battle-city-memory/report.json`. Les captures du souvenir et de la vue subjective ont été inspectées ; les socles ne sont pas traversés par le guidage.

Les primitives colorées sont regroupées dans vingt lots d’instances GPU, au lieu de créer un appel par fenêtre ou par objet. L’inventaire géométrique hors enseignes montées avec Canvas, interface et SoulCardWorld compte environ 15 522 triangles en Éco et 26 020 en Standard, avec 174 936 et 300 256 octets de géométries et d’instances. Ce relevé de modèles ne mesure pas les performances de l’application complète ni ses passes de rendu.

## Fidélité restant à établir

Les illustrations consultées ne fournissent pas de dimensions absolues ni de plan géographique reliant les lieux. Les profondeurs invisibles, le nombre exact de baies, les détails d’enseignes et les raccords du bâti restent interprétés. La tortue de l’enseigne Kame, les sculptures de Dragons Blancs à KaibaCorp et les intérieurs sont incomplets. Le bassin de l’aquarium ne reproduit pas tout le spectacle Ocean World et ses animaux. Son exhibition TCG utilise le parvis, pas encore l’île du Duel de l’épisode ; ce choix est annoncé dans les détails du lieu. La visite ne simule pas les chaînes sur les duellistes ni l’issue mortelle du piège de Marik.

Les géométries utilisent des matériaux procéduraux simples et des instances GPU. Cette étape améliore l’identité des lieux ; elle ne certifie pas une qualité AAA ni une fidélité visuelle globale de 100 %. Les performances sur téléphone physique et Safari restent à mesurer.
