# V42 · De la Cité aux îles

État du 27 décembre 2026. La comparaison part de la V41 (`98a6d98`). Cette version développe deux aventures dans le projet existant. Les lieux, dialogues et mises en scène sont propres à ces campagnes. Les cartes exposées proviennent du catalogue du jeu. Aucun nouveau monstre ni aucune carte inventée n’ont été ajoutés.

## Prendre ses repères

À l’accueil, choisir **Entrer en ville**. La baie est traversable à pied. Au sud du marché, le Club expose les six Decks. Deux cours permettent de s’entraîner sans conséquence sur le tournoi. Au nord, les deux jetées mènent à la Vallée des Terrains. À l’ouest, le bac du Ponton du couchant rejoint les Quais d’ambre des Feux du Détroit. À l’arrivée, on peut débarquer ou retrouver sa dernière position. Les deux progressions restent indépendantes.

- **C** ouvre les parcours du Carnet. Épingler une piste fait apparaître la distance et la direction du prochain passage praticable. Le choix reste enregistré après un transfert.
- **M** ouvre le Plan. Choisir une destination pour comparer marche, monorail et navette. Il y a cinq gares et trois pontons. La **Vue passager** permet de regarder vers la baie ou vers la vallée pendant le trajet. On peut aussi marcher ou courir sur les deux ponts, sous les arcades et le long de l’aqueduc.
- **V** ou l’œil bascule entre la caméra derrière le duelliste et la vue à hauteur des yeux dans les deux campagnes. Glisser sur l’image pour regarder autour de soi. Au clavier, utiliser J/L et I/K, puis Début pour remettre l’horizon à niveau.
- **G** montre le gant. Choisir **Au poignet** pour l’examiner sur place ou **Vitrine** pour le faire pivoter. Dans le Carnet, l’Atelier permet de sélectionner une finition obtenue en Duel.
- **P** ouvre le mode photo de la Cité. Les 18 points de vue comprennent le regard du duelliste. On peut masquer son avatar, régler l’éclairage et la pluie puis choisir une optique naturelle, diffuse ou cinéma. Les changements effectués pour la photo disparaissent au retour au jeu.
- Le bouton **Ambiance des lieux** se trouve dans **Carnet → Fluidité et météo** en ville et dans **Aide** sur les îles. Le réglage est commun aux deux campagnes sur cet appareil. Il coupe le paysage sonore et les moteurs tout en laissant les indications de jeu audibles. Le volume des effets s’applique à l’ensemble.
- Sans WebGL, le plan interactif permet de visiter les lieux, de dialoguer et de jouer les Duels. La réduction des animations évite les déplacements de caméra imposés et propose un défilement manuel des séquences.

### Une boucle par le port

1. Récupérer le souvenir de la **Jetée des lanternes** et battre le duelliste du **Quai des départs**. Le Carnet suit la quête facultative **Le billet sans nom**.
2. Prendre le billet au **Ponton du couchant**. Embarquer pour les îles. La vue de proue suit le chenal entre les deux rives.
3. Rallumer la première lentille, examiner **Le manifeste** près des caisses et reparler au **Cadet de la salle**. Choisir le verre d’ambre ou les balises basses.
4. Revenir au ponton de la Cité pour achever le signal. Le choix reste inscrit dans la sauvegarde du tournoi. On peut revoir la séquence d’arrivée sans rejouer les Duels.

Depuis un ponton, **Les feux de la baie** permet de piloter la navette au joystick, avec ZQSD, WASD ou les flèches. **M** affiche la carte marine, **V** change la caméra et **E** interagit à proximité. Toucher une destination sur la carte engage le pilote automatique. Chaque balise propose de retrouver la DEF d’un monstre face recto sous deux Magies de Terrain. Les six réponses ont été confrontées aux valeurs du moteur. Une fois les six feux allumés, la navette laisse un sillage lumineux.

### S’entraîner et retrouver ses adversaires

Le Club et les deux cours ouvrent les **Combinaisons guidées**. Deux exercices par Deck font manipuler les cartes, choisir les zones, les Matériels et les Sacrifices directement sur le plateau. Le moteur valide chaque action. Les 12 solutions représentent 87 décisions et 62 placements autorisés. L’indice, l’annulation et la reprise à zéro restent disponibles. Les exercices utilisent des situations préparées et ne consomment aucune carte.

Une première victoire dans chacun des douze lieux de la Cité débloque un **Combat de rue**. Depuis le Plan ou le Carnet, choisir l’heure, repérer le losange et rejoindre le duelliste. Les douze duellistes ont chacun quatre rendez-vous possibles, dont un abri en cas de pluie. La cible à choisir dépend de l’ATK, du Terrain et de l’objectif affiché. Les 24 attaques possibles ont été jouées dans le moteur, avec 22 activations de Terrain. Une réussite grave une signature sur le gant. Aucune étoile n’est engagée.

### Huit parcours dans la Cité

| Parcours | Objectif | Résultat dans le carnet de contrôle |
|---|---|---|
| Les dix étoiles | Réunir les six fragments et dix étoiles puis remporter la demi-finale et la finale | 8/8 |
| Les sceaux du Port | Retrouver deux souvenirs puis réussir les deux défis du quartier | 4/4 |
| Les reflets des Jardins | Rapporter deux autres souvenirs et remporter deux Duels | 4/4 |
| Les deux cours | Résoudre deux exercices pour chacune des six techniques | 12/12 |
| Les six techniques | Réussir l’Invocation du Deck puis gagner le Duel | 6/6 |
| La première rame | Gagner le titre et les quatre défis puis rallumer le signal à la Tour | 6/6 |
| Le retour des eaux | Résoudre trois épreuves dans chacun des six sanctuaires et ouvrir la vanne | 19/19 |
| Les pierres du gant | Gagner un Duel sur chaque Terrain de la Vallée | 6/6 |

Ces valeurs proviennent d’une progression d’essai terminée. Une nouvelle partie commence avec deux étoiles. Les six sceaux correspondent à Yami, Umi, Terre Dévastée, Sogen, Forêt et Montagne. Le passage de l’eau sous les arches et la remise en marche des fontaines restent visibles après la cinématique. La première rame conclut l’histoire du tournoi au lever du jour.

## Les huit chantiers de la V41

| Chantier | Résultat V42 | Périmètre et limites |
|---|---|---|
| 1. Fluidité et rendu | Quatre vues de mesure, comparaison de deux relevés, réglages Éco, Adaptatif, Standard et Ultra | Essais sous SwiftShader. Les deux familles de GPU physiques restent à mesurer, soit 0/2. |
| 2. Défis des quartiers | 4/4 gagnés au Port et aux Jardins, puis 6/6 invitations supplémentaires dans la Vallée | Les Duels annexes sont sans mise. Chaque invitation utilise un Deck de 40 cartes avec trois exemplaires du Terrain correspondant. |
| 3. Cérémonies | 123/123 relues dans le carnet d’essai | Le gain est plafonné à dix étoiles. La relecture reconstruit la situation de l’époque et préserve le solde courant. Quand le choix esthétique manque en V41, la finition est déduite des déblocages connus. |
| 4. Dialogues | 4/4 souvenirs pris en compte | Avant la collecte, le duelliste indique la piste. Il reconnaît le souvenir rapporté puis tient compte de la victoire. |
| 5. Revanches | 3/3 nouvelles techniques et 6/6 finitions au total | Synchro, Xyz et Lien rejoignent Sacrifice, Rituelle et Fusion. Chaque premier succès ouvre les trois Decks de revanche sur ce lieu. |
| 6. Reprise | 18/18 transferts de Duel et 12/12 de campagne | Chromium, Firefox et WebKit sous Linux, dans les six directions. Deux des trois navigateurs visés sont disponibles. Safari sur appareil Apple reste à tester. |
| 7. Coûts et retours | 56/56 Duels, 2 163/2 163 reprises et 402 paiements sans doublon | Chaînes de trois à cinq Maillons, copies homonymes, changements de contrôle, retours différés ou annulés. Les coûts sont rattachés au bon Maillon et à la bonne copie. |
| 8. Pioches de l’IA | 174/348 en V41, 348/348 en V42 | Horizon de trois tours. Les 300 combats et 48 remplacements incluent 96 changements d’effet continu et 24 décisions à réexaminer. Les défaites par Deck vide passent de 162 à 0 dans cet échantillon. |

## Règles, Duels et déplacements

Le moteur local WebAssembly détermine les actions légales. Le Club regroupe 34 cartes distinctes issues des six Decks. Les 544 sélections possibles ont été confrontées au moteur, dont 24 groupes légaux. Dans la Vallée, les 864 propositions et 48 activations ont été vérifiées sur 30 positions, dont 12 combats. Les six invitations ont produit 53 activations du Terrain par les adversaires sur les 36 revanches contrôlées.

Le parcours d’essai enchaîne 15 victoires pour débloquer les accès puis les 108 couples formés par 18 lieux et six Decks. Les Duels vont jusqu’à zéro LP adverse, avec sauvegarde et reprise. Les 123 parties représentent 1 146 tours et 32 991 réponses, dont 7 247 rejouées à la reprise. Les mélanges ont été choisis pour exercer les différentes victoires. Ces résultats ne mesurent ni la difficulté de l’IA ni la proportion de toutes les règles TCG implémentées. D’autres cas vérifient les défaites par combat et par abandon. Les trois essais d’Invocations annulées utilisent un Deck de contrôle modifié hors campagne.

Un second essai utilise 32 tirages indépendants par confrontation. Les 3 456 Duels se terminent en 52 036 tours. Le pilote de test gagne 2 498 fois (72,28 %). La médiane est de 13 tours, avec un dixième des résultats à 7 tours ou moins et un dernier dixième à 26 tours ou plus. Parmi les 3 456 fins de partie, 3 453 se terminent à zéro LP et trois par épuisement du Deck. Cette distribution décrit les choix de ce pilote automatique. Elle ne prédit pas les chances d’une personne. Après optimisation de la lecture des caractéristiques des cartes, une deuxième exécution a reproduit les 3 456 résultats à l’octet près.

| Politique du pilote sur les mêmes 576 parties du Deck Fusion | Duels avec Fusion | Victoires avec Fusion | Victoires totales | Fins par Deck vide | Tours moyens |
|---|---:|---:|---:|---:|---:|
| Habituelle | 9 | 4 | 260 | 1 | 17,97 |
| Attente des Matériels | 169 | 76 | 147 | 73 | 34,56 |
| Équilibrée | 70 | 47 | 264 | 17 | 23,36 |

Conserver systématiquement les Matériels augmente le nombre de Fusions et réduit les chances de gagner dans cet essai. Les quatre victoires d’écart entre les pilotes habituel et équilibré ne suffisent pas à établir un avantage. Les variantes servent aux essais. Elles ne changent ni les règles ni les tirages de la campagne.

Lors du dernier contrôle de retour de bannissement, les 16 Duels suivent les mêmes 786 décisions sur 72 tours avant et après correction. Le journal reconnaît désormais 20 retours sur 20, contre 14 auparavant, et rattache les huit retours liés au bon Maillon. Les 829 reprises incluent des changements de contrôle d’une même copie. Le résultat du moteur est inchangé.

Le suivi des coûts décale les emplacements des piles à chaque mouvement. Il lit le motif d’un bannissement uniquement quand un emplacement public et une origine appropriée permettent de le rattacher à un coût. Les tests incluent le départ d’un Jeton et les mouvements dont le motif doit rester masqué.

Le plan a été testé sur 9 352 trajets guidés en ville et 167 dans les îles. Cent mille pas supplémentaires ont servi à chercher les sorties de chaussée aux angles et aux raccords. Cinq stations donnent 20 liaisons orientées et trois pontons en donnent six. Douze traversées entre les deux campagnes et quatre annulations ont été vérifiées sur les plans ou en 3D.

Pour les indications de correspondance, 16 995 itinéraires relient les 103 départs de contrôle aux 55 destinations fixes selon trois préférences. Avec les douze rendez-vous, un autre relevé couvre 26 643 itinéraires vers 67 destinations. Il comprend 16 798 marches directes, 4 490 trajets en train et 5 355 en navette. Les 48 positions des rivaux et les 3 024 parcours vers leurs rendez-vous ont été vérifiés. Les relevés se recoupent.

Les 30 lieux des deux campagnes ont une vue de Duel issue du décor 3D. Une Magie de Terrain active garde la priorité. Les présentations d’avant-match montrent des cartes des Decks, sans révéler la main adverse. Sur téléphone, la vue compacte regroupe les 32 zones. Le bandeau de choix des Matériels Xyz se place sous le plateau. Les 320 centres de zone ont été contrôlés sur cinq largeurs et deux sélections en cours.

## Sauvegardes et compatibilité

- Les 81 anciens Duels de contrôle répartis sur les 24 couples V41 sont rechargeables. Les 3 410 historiques examinés restent lisibles, sur les 720 ordres possibles des qualifications.
- Les 11 556 permutations incorrectes de lieu et de Deck ont été refusées, tout comme les 108 tentatives de réemploi d’un ticket consommé. Les 24 sélections incohérentes ont été rejetées avant remplacement du Duel. Les neuf sélections valides ont été conservées.
- L’historique est compacté au passage de deux millions d’octets. Si la forme compacte dépasse encore la limite de transfert, le jeu préserve la dernière sauvegarde valide et signale le dépassement. Une archive trop grande ne peut pas être réimportée telle quelle. Les anciennes sauvegardes locales jusqu’à quatre millions d’octets ont une voie de récupération.
- Le transfert comprend des informations privées sur les deux Decks et les décisions. Garder les fichiers de Duel confidentiels. Une sauvegarde de campagne reste modifiable par la personne qui détient le fichier.

## Décor et coût du rendu

La baie utilise des bâtiments et passants instanciés, un atlas de panneaux, des ombres réglables, des sources lumineuses précalculées, un ciel évolutif et des réflexions sur l’eau. Les reflets détaillés utilisent une seconde caméra à résolution bornée, partagée avec les pavés mouillés. La pluie évite les passages couverts. Le relief comporte quatre plans et laisse ouverts les deux chenaux. On distingue les îles en sortant du port, puis le Dôme et le monorail depuis l’autre rive. Le Club abrite les six vitrines et les coupes. Les détails proches des duellistes comprennent les coutures, les visières et l’emblème du manteau.

Le mode Ultra ajoute une diffusion des hautes lumières, des rayons de soleil masqués par le relief et une correction des couleurs. Le traitement précède l’interface. Dans les îles, le réglage de qualité se trouve dans l’aide et reste indépendant de celui de la Cité. Les deux mondes suspendent les rendus inutiles au repos en mouvement réduit.

Le reflet et la caméra principale partagent la carte des ombres du même instant. Avant la correction, la première image pouvait montrer dans l’eau ou sur les dalles les ombres du plan précédent. La première et la troisième image figées sont identiques sur les six changements de plan testés en Standard et les six en Ultra, à 715 × 437 px. Une seule passe des ombres est exécutée par image. Les totaux d’appels et de triangles restent identiques sur les douze comparaisons.

À bord, la caméra de proue est placée devant la cabine. La rose des vents, les lattes du pont et le médaillon sont intégrés au modèle de proximité. À distance, la navette utilise 170 triangles. L’approche des Quais d’ambre fait apparaître les marchés sur deux niveaux, la porte et la lentille centrale. Le relief de l’archipel occupe 92 055 octets en Éco et 191 241 octets en Standard pour la géométrie mesurée, hors textures et allocations du pilote.

Les onze ambiances tiennent compte du lieu, de l’orientation du regard, de la vitesse ou de la position dans le train. Les chutes d’eau et les fontaines dépendent de l’ouverture de l’aqueduc. Les 44 contrôles du signal stéréo à 48 kHz sous Chromium couvrent le panoramique, l’arrêt en cours de lecture et le volume nul.

Dans une scène de mesure, les mises à jour des instances des passants passent de 331 664 à 37 316 octets dans la Cité et de 227 468 à 44 156 octets dans le Détroit en Standard. Ce sont les données transférées pour les poses. Le temps d’image doit être mesuré séparément.

Le gant seul, avant les ajouts de la manche et des signatures, passe de 78 à 21 appels de dessin et de 7 244 à 5 206 triangles. Selon la finition, il demande 21 à 27 appels. La coupe passe de dix à quatre appels. Deux pertes et restaurations forcées du contexte WebGL par campagne ont été vérifiées, avec contrôle des ressources et des écouteurs après destruction.

### Comparaison en ville

Chaque relevé dure au moins six secondes devant la gare, après obtention du titre. Le tableau donne les appels et triangles maximaux par image, puis la moyenne d’images par seconde et le temps au 95ᵉ percentile. Les deux valeurs de chaque case correspondent à la V41 puis à la V42. La fenêtre mesure 800 px de haut. Les mesures sont réalisées successivement dans Chromium avec SwiftShader sur la même machine virtuelle. Chaque série est une observation unique, sensible à la charge de la machine.

| Mode et largeur de fenêtre | Résolution interne finale | Appels | Triangles | Images/s | P95 en ms |
|---|---|---:|---:|---:|---:|
| Éco 390 | 390 × 800 | 161 → 45 | 98 852 → 28 194 | 7,4 → 7,3 | 233,4 → 200 |
| Éco 1 024 | 876 × 684 | 175 → 50 | 100 368 → 45 782 | 4,1 → 3,6 | 550,1 → 449,9 |
| Standard 390 | 390 × 800 | 161 → 65 | 98 852 → 66 844 | 3,3 → 2,8 | 399,9 → 733,3 |
| Standard 1 024 | 1 024 × 800 | 175 → 68 | 100 368 → 84 502 | 1,5 → 1,3 | 1 350 → 2 466,6 |
| Adaptatif 390 | 249 × 512 | 161 → 46 | 98 852 → 43 804 | 3,9 → 4,0 | 533,3 → 433,3 |
| Adaptatif 1 024 | 655 × 512 | 175 → 48 | 100 368 → 55 940 | 1,7 → 2,7 | 1 633,3 → 1 033,3 |

La mesure de la V42 inclut désormais les appels et triangles de la passe des ombres. Ceux de la V41 l’excluaient. Cela affecte la comparaison des compteurs en Standard. Les fréquences incluent le coût de la scène complète dans les deux versions.

Un autre essai isole la conversion des couleurs des façades en mode Éco. Sur la même vue fixe avec lecture synchronisée, 36 mesures par variante donnent 213,97 ms puis 194,56 ms de moyenne. Sur dix images, 1 521 pixels sur 5 991 840 changent de plus de trois niveaux sur 255. Ce gain de 9,1 % concerne la vue de cet essai.

Les appels diminuent dans les six essais. En Éco et Standard, la fréquence moyenne observée baisse malgré cette diminution. En Adaptatif, trois intervalles consécutifs de plus de 100 ms entraînent une réduction immédiate des détails. La qualité remonte progressivement. Une image lente isolée ne suffit pas. Sur la machine de test, la fréquence reste basse dans les trois modes. Pour une mesure sur son appareil, ouvrir le Carnet puis **Fluidité et météo** et choisir **Tester les quatre vues**.

## Catalogue

| Indicateur | Quantité | Taux |
|---|---:|---:|
| Terrains TCG avec image locale | 329 / 329 | 100 % |
| Terrains illustrés, tous formats | 339 / 344 | 98,55 % |
| Titres français ou alias | 14 234 / 14 356 | 99,15 % |
| Cartes avec illustration locale, dont 92 recadrages | 498 / 14 356 | 3,47 % |
| Jetons avec illustration locale | 143 / 240 | 59,58 % |
| Indicateurs historiques au maximum | 34 / 52 | 65,38 % |

Ces comptes portent sur la présence des fichiers. Les six environnements de la Vallée sont des interprétations jouables. Une image locale n’atteste pas l’existence d’un modèle 3D fidèle. Aucun taux global de fidélité visuelle ou de couverture du règlement n’est déduit de ces contrôles.

## Reproduire les essais

Les 6 503 tests Node des 365 fichiers de test ont réussi en neuf groupes isolés, sans cas ignoré. Deux compilations successives ont produit les mêmes 1 485 fichiers à l’octet près. Les listes et les sorties complètes accompagnent le paquet de contrôles. Les scripts suivants s’exécutent depuis la racine du dépôt, après installation des dépendances.

```sh
npm run build
npm run audit:field-assets
npm run audit:progress
node --test --test-isolation=none test/star-*.test.js test/bay-reflection.test.js test/campaign-*.test.js
node scripts/audit-star-rematches.mjs
node scripts/audit-star-practice.mjs
node scripts/audit-star-valley.mjs
node scripts/audit-star-meetings.mjs
node scripts/audit-star-workshops.mjs
node scripts/audit-native-cost-returns.mjs
node scripts/audit-native-cost-countercases.mjs
node scripts/audit-native-cost-delays.mjs
node scripts/audit-native-draw-horizon.mjs
node scripts/audit-star-distribution.mjs 0 32 serie.jsonl 81a8d3716e462ebf9b45ae96e93b2b8b
```

Les essais Python utilisent Playwright. Les audits de navigation acceptent l’URL du serveur local et un dossier de sortie. L’audit d’accueil (`scripts/audit-campaign-hub.py`) contrôle les deux vues des campagnes et 28 sauts de navigation au toucher et au clavier entre 320 et 1 400 px. Certains audits préparent un historique afin de tester directement la fin de campagne. Les victoires complètes sont mesurées séparément par le script de revanches. Le classeur indique les cas et les dénominateurs pour chaque mesure.

## Huit priorités proposées

1. Relever les temps d’image sur un téléphone, une carte dédiée et Safari iOS, puis ajuster les ombres et les reflets à ces mesures.
2. Ouvrir la gare du Centre à pied, du hall aux quais, et raccorder l’embarquement à la vue passager existante.
3. Rendre les départs et les retours des douze rivaux visibles en rue en animant leurs trajets vers les abris.
4. Prolonger la quête du billet par une finale sur chaque rive, avec un ordre de Duels différent selon le signal choisi.
5. Ouvrir des épreuves de construction de Deck à partir de la collection, avec validation de la liste de restrictions avant la rencontre.
6. Enseigner les fenêtres de réponse et les effets simultanés par des exercices jouables directement sur le plateau.
7. Ajouter des contrôles de reprise en Match entre deux manches, après passage par le Side Deck, sur ordinateur et téléphone.
8. Refaire le comparatif des trois stratégies Fusion avec des mélanges inédits et chercher une stratégie qui réduise les fins par épuisement du Deck.
