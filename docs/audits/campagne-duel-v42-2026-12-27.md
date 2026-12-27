# V42 · De la Cité aux îles

État du 27 décembre 2026. La comparaison part de la V41 (`98a6d98`). Cette version développe deux aventures dans le projet existant. Les lieux, dialogues et mises en scène sont propres à ces campagnes. Les cartes exposées proviennent du catalogue du jeu. Aucun nouveau monstre ni aucune carte inventée n’ont été ajoutés.

## Prendre ses repères

À l’accueil, choisir **Entrer en ville**. La baie est traversable à pied. Au sud du marché, le Club expose les six Decks. Deux cours permettent de s’entraîner sans conséquence sur le tournoi. Au nord, les deux jetées mènent à la Vallée des Terrains. À l’ouest, le bac du Ponton du couchant rejoint les Quais d’ambre des Feux du Détroit. À l’arrivée, on peut débarquer ou retrouver sa dernière position. Les deux progressions restent indépendantes.

- **C** ouvre le Carnet. Épingler une piste fait apparaître la distance et la direction du prochain passage praticable. Le choix reste enregistré après un transfert.
- **M** ouvre le Plan. Le monorail dessert cinq stations et les navettes desservent trois pontons. On peut aussi marcher ou courir sur les deux ponts, sous les arcades et le long de l’aqueduc.
- **G** montre le gant. Dans le Carnet, l’Atelier permet de sélectionner une finition obtenue en Duel.
- **P** ouvre le mode photo. Le joueur peut cadrer librement, masquer son avatar et choisir une ambiance parmi quatre, avec ou sans pluie. Les changements effectués pour la photo disparaissent au retour au jeu.
- Sans WebGL, le plan interactif permet de visiter les lieux, de dialoguer et de jouer les Duels. La réduction des animations évite les déplacements de caméra imposés et propose un défilement manuel des séquences.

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
| 7. Coûts et retours | 40/40 Duels, 1 334/1 334 reprises et 368 paiements sans doublon | Chaînes de trois à cinq Maillons, copies homonymes, retours différés ou annulés. Les coûts sont rattachés au bon Maillon et à la bonne copie. |
| 8. Pioches de l’IA | 174/348 en V41, 348/348 en V42 | Horizon de trois tours. Les 300 combats et 48 remplacements incluent 96 changements d’effet continu et 24 décisions à réexaminer. Les défaites par Deck vide passent de 162 à 0 dans cet échantillon. |

## Règles, Duels et déplacements

Le moteur local WebAssembly détermine les actions légales. Le Club regroupe 34 cartes distinctes issues des six Decks. Les 544 sélections possibles ont été confrontées au moteur, dont 24 groupes légaux. Dans la Vallée, les 864 propositions et 48 activations ont été vérifiées sur 30 positions, dont 12 combats. Les six invitations ont produit 53 activations du Terrain par les adversaires sur les 36 revanches contrôlées.

Le parcours d’essai enchaîne 15 victoires pour débloquer les accès puis les 108 couples formés par 18 lieux et six Decks. Les Duels vont jusqu’à zéro LP adverse, avec sauvegarde et reprise. Les 123 parties représentent 1 146 tours et 32 991 réponses, dont 7 247 rejouées à la reprise. Les mélanges ont été choisis pour exercer les différentes victoires. Ces résultats ne mesurent ni la difficulté de l’IA ni la proportion de toutes les règles TCG implémentées. D’autres cas vérifient les défaites par combat et par abandon. Les trois essais d’Invocations annulées utilisent un Deck de contrôle modifié hors campagne.

Le plan a été testé sur 9 352 trajets guidés en ville et 167 dans les îles. Cent mille pas supplémentaires ont servi à chercher les sorties de chaussée aux angles et aux raccords. Cinq stations donnent 20 liaisons orientées et trois pontons en donnent six. Douze traversées entre les deux campagnes et quatre annulations ont été vérifiées sur les plans ou en 3D.

Les 30 lieux des deux campagnes ont une vue de Duel issue du décor 3D. Une Magie de Terrain active garde la priorité. Les présentations d’avant-match montrent des cartes des Decks, sans révéler la main adverse. Sur téléphone, la vue compacte regroupe les 32 zones. Le bandeau de choix des Matériels Xyz se place sous le plateau. Les 320 centres de zone ont été contrôlés sur cinq largeurs et deux sélections en cours.

## Sauvegardes et compatibilité

- Les 81 anciens Duels de contrôle répartis sur les 24 couples V41 sont rechargeables. Les 3 410 historiques examinés restent lisibles, sur les 720 ordres possibles des qualifications.
- Les 11 556 permutations incorrectes de lieu et de Deck ont été refusées, tout comme les 108 tentatives de réemploi d’un ticket consommé. Les 24 sélections incohérentes ont été rejetées avant remplacement du Duel. Les neuf sélections valides ont été conservées.
- L’historique est compacté au passage de deux millions d’octets. Si la forme compacte dépasse encore la limite de transfert, le jeu préserve la dernière sauvegarde valide et signale le dépassement. Une archive trop grande ne peut pas être réimportée telle quelle. Les anciennes sauvegardes locales jusqu’à quatre millions d’octets ont une voie de récupération.
- Le transfert comprend des informations privées sur les deux Decks et les décisions. Garder les fichiers de Duel confidentiels. Une sauvegarde de campagne reste modifiable par la personne qui détient le fichier.

## Décor et coût du rendu

La baie utilise des bâtiments et passants instanciés, un atlas de panneaux, des ombres réglables, des sources lumineuses précalculées, un ciel évolutif et des réflexions sur l’eau. Les reflets détaillés utilisent une seconde caméra à résolution bornée, partagée avec les pavés mouillés. La pluie évite les passages couverts. Les îles disposent de nouvelles berges, de ponts et d’un port de correspondance. Les deux mondes suspendent les rendus inutiles au repos en mouvement réduit.

Le gant seul passe de 78 à 21 appels de dessin et de 7 244 à 5 206 triangles. Selon la finition, il demande 21 à 27 appels. La coupe passe de dix à quatre appels. Deux pertes et restaurations forcées du contexte WebGL par campagne ont été vérifiées, avec contrôle des ressources et des écouteurs après destruction.

### Comparaison en ville

Chaque relevé dure au moins six secondes devant la gare, après obtention du titre. Le tableau donne les appels et triangles maximaux par image, puis la moyenne d’images par seconde et le temps au 95ᵉ percentile. Les deux valeurs de chaque case correspondent à la V41 puis à la V42. La fenêtre mesure 800 px de haut. Les mesures sont réalisées successivement dans Chromium avec SwiftShader sur la même machine virtuelle. Chaque série est une observation unique, sensible à la charge de la machine.

| Mode et largeur de fenêtre | Résolution interne finale | Appels | Triangles | Images/s | P95 en ms |
|---|---|---:|---:|---:|---:|
| Éco 390 | 390 × 800 | 161 → 45 | 98 852 → 29 496 | 7,4 → 6,9 | 233,4 → 216,6 |
| Éco 1 024 | 876 × 684 | 175 → 53 | 100 368 → 46 972 | 4,1 → 3,4 | 550,1 → 483,2 |
| Standard 390 | 390 × 800 | 161 → 50 | 98 852 → 49 738 | 3,3 → 2,9 | 399,9 → 733,4 |
| Standard 1 024 | 1 024 × 800 | 175 → 53 | 100 368 → 63 206 | 1,5 → 1,4 | 1 350 → 2 333,2 |
| Adaptatif 390 | 249 × 512 | 161 → 49 | 98 852 → 45 058 | 3,9 → 5,8 | 533,3 → 300 |
| Adaptatif 1 024 | 655 × 512 | 175 → 51 | 100 368 → 57 034 | 1,7 → 2,8 | 1 633,3 → 1 133,4 |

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

Les tests Node couvrent 365 fichiers en neuf groupes isolés, avec 6 440 réussites, sans test ignoré. Les listes et les sorties complètes accompagnent le paquet de contrôles. Les scripts suivants s’exécutent depuis la racine du dépôt, après installation des dépendances.

```sh
npm run build
npm run audit:field-assets
node --test --test-isolation=none test/star-*.test.js test/bay-reflection.test.js test/campaign-*.test.js
node scripts/audit-star-rematches.mjs
node scripts/audit-star-practice.mjs
node scripts/audit-star-valley.mjs
node scripts/audit-native-cost-returns.mjs
node scripts/audit-native-cost-countercases.mjs
node scripts/audit-native-draw-horizon.mjs
```

Les essais Python utilisent Playwright. Les audits de navigation acceptent l’URL du serveur local et un dossier de sortie. L’audit d’accueil (`scripts/audit-campaign-hub.py`) contrôle les deux vues des campagnes et 28 sauts de navigation au toucher et au clavier entre 320 et 1 400 px. Certains audits préparent un historique afin de tester directement la fin de campagne. Les victoires complètes sont mesurées séparément par le script de revanches. Le classeur indique les cas et les dénominateurs pour chaque mesure.

## Huit priorités proposées

1. Relever les temps d’image sur un téléphone, une carte dédiée et Safari iOS, puis ajuster les ombres et les reflets à ces mesures.
2. Relier les deux campagnes par une quête aller-retour dont les dialogues et l’état des quais évoluent avec les résultats des deux aventures.
3. Donner une routine quotidienne aux duellistes déjà présents, avec un lieu de repli accessible en cas de pluie et un repère sur le plan.
4. Ajouter des intérieurs visitables au Club et à la gare, avec des transitions caméra continues et une vue d’ensemble sur les quais.
5. Ouvrir des épreuves de construction de Deck à partir de la collection, avec validation de la liste de restrictions avant la rencontre.
6. Enseigner les fenêtres de réponse et les effets simultanés par des exercices jouables directement sur le plateau.
7. Étendre les contrôles de reprise aux effets différés sur plusieurs tours et aux changements de contrôle d’une même copie.
8. Mesurer la difficulté des 108 confrontations avec des tirages aléatoires indépendants et publier les distributions de victoire et de durée.
