# Objets Millénium et Jeux des Ombres V45

Les sept Objets Millénium possèdent chacun un modèle 3D distinct, un emplacement porté et une épreuve jouable. Cette extension adapte leurs pouvoirs dans un labyrinthe de l’esprit. Les chambres et leurs énigmes constituent une mise en scène conçue pour ce jeu. Leur disposition ne reproduit pas un épisode à l’échelle 1:1.

| Objet | Forme du modèle | Pouvoir interactif |
| --- | --- | --- |
| Puzzle | Pyramide inversée, joints gravés, Œil de Wdjat et chaîne | Réunit les six sceaux précédents, ouvre le passage final et l’accès au Duel natif facultatif |
| Anneau | Anneau doré, triangle intérieur et cinq pointes pendantes | Indique la direction de la prochaine trace et illumine son repère dans la chambre |
| Clé | Ankh avec boucle et barre transversale, sans Œil de Wdjat | Ouvre physiquement la porte de l’âme et donne accès aux souvenirs de la salle |
| Balance | Fléau, chaînes et deux plateaux concaves | Pèse les aveux du gardien et stabilise les plateaux lorsque le sceau est acquis |
| Collier | Collier doré avec plaques et Œil de Wdjat | Affiche une vision de la succession des portes et matérialise leur trajet lumineux |
| Œil | Œil doré porté au visage | Révèle un souvenir du gardien et sa trace dans la salle |
| Baguette | Sceptre doré, œil central et ornements latéraux | Déplace le gardien vers le levier, ouvre sa grille et lui donne l’ordre de revenir |

Ces pouvoirs utilisent les éléments et dialogues de l’aventure. Ils ne lisent aucune main adverse, aucun Deck adverse ni aucune décision future du moteur TCG.

## Jouer

L’entrée se fait depuis la ville par les Jeux des Ombres. Le Puzzle est déjà porté au vestibule. Les six autres Objets sont à récupérer sur leur piédestal. Les chambres peuvent être parcourues dans l’ordre choisi. Leur repère mural reprend la silhouette de l’Objet correspondant.

Le plan propose un trajet guidé qui emprunte réellement les couloirs. Le joueur peut aussi marcher avec ZQSD, WASD, les flèches ou le joystick. Toucher le sol ou un piédestal donne une destination. E active l’interaction proche et F le pouvoir. M ouvre le plan. V change de vue. En vue subjective, J et L tournent la caméra, I et K règlent la hauteur du regard. Les commandes de rotation sont aussi disponibles à l’écran.

Après l’activation du pouvoir, les trois réponses de la chambre deviennent accessibles. Choisir une réponse éloignée mène le personnage jusqu’au repère avant de la valider. Les trois touches numériques correspondent aux trois réponses. Les messages et les repères lumineux donnent la même information, pour compléter les indices de couleur.

Trois erreurs vident la concentration et ramènent le joueur au vestibule. Les sceaux déjà obtenus et les objets récupérés restent acquis. Les portes déjà ouvertes le restent, y compris après un échec et une reprise. La dernière chambre attend les six premiers sceaux. Réussir son épreuve ouvre un passage visible et propose une exhibition TCG facultative.

La progression se conserve dans `ygo_shadow_trials_v1`, avec un format et une version propres. Les positions invalides reviennent au vestibule. Les étapes des épreuves, les objets acquis, le choix porté et les ouvertures sont validés à la lecture. Si le stockage est refusé, la session reste jouable et l’interface l’indique.

## Fiche de niveau

La conception suit Level Design Master à la révision `79c36483025a961090635b4f1e3490c8a5014390`. Les références utilisées portent sur les preuves lisibles dans les énigmes, les choix réversibles et le coût de reprise.

| Paramètre | Valeur |
| --- | --- |
| Périmètre | Extension facultative de sept épreuves, avec six chambres accessibles avant la finale |
| Lieu | Labyrinthe de l’esprit, dans une scène séparée de la circulation urbaine |
| Hauteur de scène | 128 unités, sol visuel à 127,99 |
| Grille du sol | 1 972 cellules de 1 m² |
| Parois | 594 segments de mur de 4,2 m de hauteur |
| Rayon de collision du joueur | 0,27 m |
| Marche et course | 3,2 et 4,6 m/s |
| Interaction proche | 2,15 m |
| Parcours contrôlé | 368,94 m pour l’ordre Anneau, Clé, Balance, Collier, Œil, Baguette et Puzzle, réponses comprises |
| Temps de déplacement du parcours contrôlé | Environ 115 s à la marche ou 80 s en course, sans lecture ni résolution |
| Découverte humaine | Durée non mesurée, à établir par des essais joueurs |
| Caméra | Vue extérieure, vue subjective et décalage du cadre en paysage court pour garder le personnage à côté du panneau |
| Accessibilité | Clavier, joystick, toucher, guidage, commandes textuelles, réduction des animations et représentation à plat |
| Reprise | Sauvegarde à chaque action, en déplacement et à la sortie, avec conservation des sceaux après échec |

Le parcours mesuré utilise un ordre déterminé. Il ne représente pas une preuve du trajet global le plus court parmi tous les ordres des chambres.

| Séquence | Repère et décision | Effet persistant | Reprise |
| --- | --- | --- | --- |
| Vestibule | Le plan distingue six branches et la chambre finale | Choix de la chambre à explorer | Point de retour après trois erreurs |
| Anneau | Trois échos successifs, pointés dans le monde | Premier sceau et Anneau équipé | Relecture de l’écho après erreur |
| Clé | Piédestal accessible devant la porte fermée | Porte ouverte et deux souvenirs reconnus | La porte ne se referme plus derrière le joueur |
| Balance | Deux aveux à confronter à la trace annoncée | Sceau du jugement et plateaux stabilisés | Les autres sceaux restent acquis |
| Collier | Vision des trois signes à franchir | Sceau de la vision | La séquence peut être revue |
| Œil | Deux souvenirs publics du gardien | Sceau de la mémoire | La trace peut être révélée de nouveau |
| Baguette | Levier, grille puis rappel du gardien | Grille ouverte et sceau du commandement | La grille reste ouverte même après une mauvaise réponse |
| Puzzle | Six lueurs déjà réunies | Septième sceau et passage final | La réussite se conserve et la zone reste explorable |

Le corpus du skill a servi à comparer les indices de *The Case of the Golden Idol* et les transformations réversibles de *Portal 2*. L’adaptation retenue montre une preuve au moyen du pouvoir, puis transforme un élément du lieu. Elle ne reprend ni leurs niveaux ni leurs énigmes. Les épreuves de cette version restent guidées par leurs indices explicites.

## Intégration

`MillenniumTrials.js` contient le catalogue, les règles, les collisions, les chemins et la sauvegarde. `readShadowProgress(boardOrWindow)` lit seulement cette progression locale.

`MillenniumRelics.js` exporte `createMillenniumRelic(id, {eco})` et `attachMillenniumRelic(actor, id, {eco})`. Le Puzzle, l’Anneau et le Collier suivent le torse, l’Œil suit le visage, les autres Objets suivent la main libre. Les modèles réutilisent le matériau PBR et la lumière de la scène. Les pièces statiques de même matériau sont regroupées. Le modèle standard contient entre 708 et 5 824 triangles par Objet, contre 236 à 1 404 en Éco.

`ShadowWorld.js` exporte `createShadowWorld(scene, {eco, reduced})`. Le monde expose `draw`, `camera`, `pick`, `court` et `dispose`. Son héros et ses gardiens réutilisent le squelette existant. Ses poussières se déplacent dans le shader. Les sons courts reprennent le bus d’effets existant et ses réglages de volume.

Le terrain du Duel natif se situe au centre de la dernière chambre, en `(0, -54)` à la hauteur 128. `court(site, progress)` fournit le repère et un état de décor avec `table: true`. Ce mode masque le héros local, les deux gardiens et les accessoires centraux qui gêneraient le plateau. Le moteur du Duel, ses cartes et ses règles restent gérés par l’exhibition native.

## Vérification

```bash
node --test --test-isolation=none test/millennium-trials.test.js test/millennium-relics.test.js
python3 scripts/audit-shadow-trials.py --url http://127.0.0.1:5295/ --output ../v45-qa/shadow-browser --width 390 --width 1280
python3 scripts/audit-shadow-trials.py --url http://127.0.0.1:5295/ --output ../v45-qa/shadow-flat --width 320 --flat
python3 scripts/audit-shadow-input.py --url http://127.0.0.1:5295/ --output ../v45-qa/shadow-input
```

Un contrôle supplémentaire maintient une touche de marche puis un joystick capturé pendant l’entrée et la sortie d’une chambre. Le titre et les commandes se mettent à jour sans recréer le stick, appeler le changement de vue racine ou relâcher le déplacement. Le même élément conserve sa capture et le personnage continue à avancer au pas suivant.

Les dix tests Node couvrent les sept pouvoirs, les échecs, les positions de sauvegarde, chaque étape interrompue, le retour derrière une grille déjà ouverte, la navigation entre tous les piédestaux et les réponses, les quatorze variantes géométriques Éco et Standard, les attaches au personnage et la libération des ressources.

Les sept épreuves ont réussi en WebGL sous Chromium aux formats 320 × 820, 390 × 820, 568 × 320 et 1 280 × 760. Le mode à plat a aussi réussi en 320 × 820. La sortie par le passage final a été vérifiée séparément en 1 280 × 760. Chaque partie contrôlée inclut trois erreurs et sept reprises, avec zéro erreur de console dans les rapports retenus.

L’audit navigateur pilote les commandes de la factory utilisée par la ville. Il emploie la navigation et les règles réelles de cette extension, sans fabriquer de réussite. Il vérifie trois réponses incorrectes, les sept épreuves, sept reprises et la sortie. Les temps de marche y sont avancés par le contrôleur à pas fixes. Cet audit ne remplace pas un essai utilisateur en temps réel ni le contrôle d’intégration de l’entrée depuis la ville.

## Sources et limites

Les descriptions publiques consultées sont [Millennium Items](https://yugipedia.com/wiki/Millennium_Items), [Millennium Key](https://yugipedia.com/wiki/Millennium_Key), [Millennium Rod](https://yugipedia.com/wiki/Millennium_Rod) et [Millennium Necklace](https://yugipedia.com/wiki/Millennium_Necklace). La Clé conserve notamment sa forme d’ankh sans Œil de Wdjat.

Aucune image externe ni nouveau monstre ou nouvelle carte n’a été ajouté par ce chantier. Les gardiens réutilisent les personnages du projet. Les scènes ne reproduisent pas tous les pouvoirs et châtiments des Objets dans la série. La capture des âmes, les possessions de personnages précis et les autres variantes des Jeux des Ombres restent à concevoir. La fidélité visuelle des modèles nécessite encore des comparaisons plan par plan. Les contrôles WebGL emploient un rendu logiciel et ne qualifient pas les performances sur un téléphone réel.
