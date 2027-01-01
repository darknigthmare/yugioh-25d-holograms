# Équipements portés de Duel V44

Douze équipements sont sélectionnables dans la ville. Le gant réutilise le modèle du projet. Les onze disques possèdent des géométries, couleurs et silhouettes distinctes. Les reconstructions ne disposent pas encore d’une validation visuelle exhaustive contre les plans de la série. Ce catalogue couvre douze choix identifiés et ne représente pas la totalité des variantes de chaque personnage.

| Équipement | Modèle | Particularité prise en compte |
| --- | --- | --- |
| Royaume des Duellistes | Gant à étoiles existant | Main droite, dix emplacements, étoiles provenant de la progression |
| Battle City | Disque standard | Moyeu rouge, secteurs argentés, cinq zones articulées et Deck |
| Duel Academy | Disque GX | Plateaux plus rectilignes, coque large et cinq touches d’activation |
| Doma | Disque du Chaos | Lame courbe, contour mauve, griffes dorées et centre rouge |
| Yusei | Disque hybride 5D’s | Lame déployée en Duel au sol, logement du Wrist Dealer distinct |
| Yuma | D-Pad ZEXAL | Centre violet, coque rouge, secteurs bleus et contours angulaires |
| Dimension Standard | Disque ARC-V | Boîtier gris et orange, lame lumineuse orange |
| Playmaker | Terminal VRAINS | Terminal tactile violet et noir, œil de l’IA, absence de plateaux physiques |
| Kaiba | Disque de The Dark Side of Dimensions | Corps sombre et bleu, secteurs et Deck virtuels |
| Royaume des Duellistes | Prototype de Kaiba | Disque circulaire à carte centrale et quatre sous-zones, relié au poignet par un câble |
| SEVENS | Disque Goha en mode Rush | Corps hexagonal blanc, lame rouge en forme de 7, trois zones et triangles jaunes |
| GO RUSH!! | Disque standard en mode Rush | Corps hexagonal blanc, lame bleue sortant de l’arrière, silhouette en G et trois zones |

## Intégration

`src/content/DuelEquipment.js` exporte le catalogue `duelEquipment`, `equipmentProfile(id)`, `readDuelEquipment(window)` et `saveDuelEquipment(window,id)`. La préférence locale est `ygo_city_equipment_v1`. Une valeur inconnue ou un stockage indisponible renvoie le disque Battle City.

`createTravellerParts` accepte une option `equipment`. Dans le navigateur, sa valeur par défaut provient de la préférence. Le héros utilise ce choix dans les scènes qui emploient le voyageur partagé. Les PNJ conservent leurs consoles antérieures. Le chemin Node sans préférence explicite conserve le modèle précédent pour les tests et les outils hors navigateur.

L’acteur expose `setEquipment(id)`, `equipment`, `equipmentWrist`, `starWrist` et `freeHand`. Un changement d’équipement conserve les 64 os et les cinq ancres de ciblage. Le port du disque migre vers l’avant-bras gauche. Le gant se place sur la main droite. La pioche suit le logement réel du Deck après un changement, même sur un acteur créé avec l’ancienne console. Le geste d’attente et le regard du héros suivent le bras droit lorsque le gant est choisi.

La géométrie des accessoires reste dans le même maillage skinné que le personnage. Le catalogue indique le nombre de zones physiques et si le modèle peut se replier. Les modèles Rush ne rendent que trois plateaux, sans modifier les règles du Duel TCG ni ses cinq zones natives. Le prototype présente son disque et son câble mais ne reproduit pas encore le lancer de disque ni les règles Expert de cet épisode.

Le changement de résolution conserve le même matériau, le même squelette et les mêmes uniformes de points de vie et d’occupation des zones. Les anciens maillages restent masqués dans l’acteur pour que la fermeture de scène libère leurs ressources graphiques. Une sélection déjà portée réutilise son maillage.

`StarCityCrowd` place les pièces mobiles du gant dans le repère du poignet porteur. Le siège du brassard et sa rotation suivent le côté droit du héros. Les scènes et contrôles historiques utilisant le gant à gauche restent compatibles.

## Contrôles

La commande suivante passe 33 tests sur 33, dont quatre tests dédiés aux équipements.

```bash
node --test --test-isolation=none test/duel-equipment.test.js test/traveller-poses.test.js test/traveller-rig.test.js test/traveller-materials.test.js
```

La scène réelle de la ville a produit 27 vues pour les neuf choix, déployés, tournés et repliés, sous Chromium avec WebGL2 et SwiftShader. Six vues supplémentaires ont confirmé le brassard droit après la correction de caméra et le cœur rouge du Disque du Chaos. Trois vues supplémentaires ont ensuite vérifié les modèles Prototype, SEVENS et GO RUSH dans cette même ville, soit 36 captures au total. Aucune erreur de compilation ou de console n’a été observée. Le gant de la partie fraîche montre exactement deux étoiles dorées sur dix emplacements. Ces captures mesurent le rendu logiciel et ne qualifient pas les performances sur un téléphone.

Les contrôles dédiés vérifient les douze choix, 36 géométries sur trois niveaux de détail, les indices et poids des os, les positions de pioche, le port gauche des disques, le poignet droit du gant, les points de vie, les cinq zones, la migration d’un ancien acteur, le réemploi des maillages et leur libération. Les tests de déplacement, de parole, de foule et de matériaux préexistants passent également.

Les personnages équipés utilisent de 856 à 1 300 triangles au niveau distant, de 4 911 à 5 549 au niveau rue et de 21 855 à 22 701 au niveau portrait. Ces nombres incluent le corps entier. Le gant démontable de la cérémonie possède ses propres lots.

## Références consultées

- [Dueling Glove](https://yugipedia.com/wiki/Dueling_Glove) décrit le gant standard droit et ses dix jetons.
- [Duel Disk](https://yugipedia.com/wiki/Duel_Disk) décrit les versions et les différences entre disques physiques et interfaces virtuelles.
- [Chaos Duel Disk](https://yugipedia.com/wiki/Chaos_Duel_Disk) décrit le repliement télescopique de la lame courbe.
- [D-Pad](https://yugipedia.com/wiki/D-Pad) décrit l’interface de Duel et tablette de ZEXAL.
- [Wrist Dealer](https://yugipedia.com/wiki/Wrist_Dealer) décrit le logement du Deck compatible avec les disques hybrides et les D-Wheels.

La consultation a porté sur le texte. Aucun nouvel asset externe n’a été ajouté par ce chantier.

## Travail restant

La validation plan par plan et les proportions de chaque composant restent à faire. Le brassard démontable du gant est fourni par la cérémonie de la ville et n’est pas encore monté dans les scènes qui ne créent pas cette cérémonie. Les anneaux de projection et l’interface de main virtuelle de VRAINS restent à détailler. Le serre-tête neural et son câble de DSOD sont absents. Les variantes des personnages, les autres disques de Doma, les modèles personnalisés, les DiaDhank et les autres variantes des prototypes ne sont pas inclus dans ces douze choix. Les règles propres à ces époques doivent être activées par un mode de jeu explicite et ne dépendent pas du choix cosmétique du disque.
