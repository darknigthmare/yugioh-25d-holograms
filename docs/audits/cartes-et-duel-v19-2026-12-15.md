# V19 · Retrouver les cartes et leurs éditions

Version locale du 15 décembre 2026 à partir de la V18 `cb6a0ae`. Le jeu conserve les 14 356 identifiants de son catalogue et les scripts existants. La correspondance avec une édition n’ajoute aucun exemplaire autorisé au Deck. Le catalogue TCG date du 8 octobre 2026. Ses limites suivent la liste du 21 septembre 2026.

## Retrouver une carte

Dans **Bibliothèque**, essayer **DUAD-FR059**, **00000483**, **CID 21470** ou **Téléportation Parallèle**. Ces quatre recherches mènent à la [même fiche officielle](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=21470&request_locale=fr). Les galeries de Monstres et de Magies et Pièges ainsi que l’éditeur de Deck acceptent ces modes de recherche. Le mode TCG garde ses propres restrictions.

Les images disponibles apparaissent en tête de la Bibliothèque. Choisir **Images manquantes** pour consulter les autres fiches. Le lien de référence ouvre le site dans un autre onglet et demande une connexion. La recherche par nom, numéro ou édition fonctionne hors ligne. Sélectionner une référence d’édition ne garantit pas que l’image locale représente ce tirage précis.

Les images de substitution sur les faces sont désactivées par défaut. Sans image, la carte indique son numéro ou son identifiant interne, son nom et ses informations de jeu. Pour afficher les anciens portraits et emblèmes, cocher **Afficher les portraits 3D et emblèmes de remplacement**. Les modèles restent accessibles en galerie. Aucun de ces rendus ne compte dans les images fournies.

## Bilan du catalogue

| Mesure | Couverture | Part |
| --- | ---: | ---: |
| Entrées avec lien vers une fiche de référence | 14 356 / 14 356 | 100 % |
| Dont entrées avec identifiant KONAMI confirmé | 14 350 / 14 356 | 99,96 % |
| Noms français répertoriés | 14 006 / 14 356 | 97,56 % |
| Numéros imprimés répertoriés | 14 349 / 14 356 | 99,95 % |
| Au moins une référence d’édition | 14 223 / 14 356 | 99,07 % |
| Au moins une référence dans le sous-ensemble TCG | 13 848 / 13 848 | 100 % |
| Faces complètes d’origine | 406 / 14 356 | 2,83 % |
| Faces complètes ou illustrations recadrées | 497 / 14 356 | 3,46 % |
| Faces ou illustrations dans le sous-ensemble TCG | 482 / 13 848 | 3,48 % |

Les 91 recadrages sont déjà présents en V18. La V19 n’ajoute aucune illustration. Il reste 13 859 entrées sans image locale. Les imports personnels restent dans le profil du navigateur et ne figurent pas dans ces totaux. Un fichier importé peut porter le numéro imprimé ou l’identifiant du moteur. Le logiciel vérifie le numéro et le décodage. La reconnaissance du contenu, de la langue ou de la variante du dessin reste manuelle.

Le jeu recense 73 552 associations à 73 464 références d’édition distinctes. Les chiffres mesurent les associations trouvées dans les sources consultées. Ils ne mesurent ni l’intégralité des tirages publiés ni la fidélité visuelle des modèles. Les deux entrées du Magicien Sombre partagent le CID 4041 et les deux entrées de Polymérisation le CID 4837. Les 14 350 entrées reliées à KONAMI couvrent donc 14 348 CID distincts. Les 13 848 entrées du catalogue TCG incluent les cartes interdites. 13 727 peuvent être ajoutées à un Deck selon la liste intégrée.

## Sources et vérifications

Le relevé [card-identities-v19.json](artifacts/card-identities-v19.json) conserve les adresses et empreintes des sources, les désaccords, les rapprochements complémentaires et les pages contrôlées. L’ordre des trois CID candidats est [YAML Yugi](https://dawnbrandbots.github.io/yaml-yugi/cards.json), [YGOPRODeck](https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes) puis [YGOJSON](https://raw.githubusercontent.com/iconmaster5326/YGOJSON/v1/aggregate/cards.json). Les noms ont été recoupés avec les index [français](https://db.ygoresources.com/data/idx/card/name/fr) et [anglais](https://db.ygoresources.com/data/idx/card/name/en) de YGOResources et ses fiches par CID.

- Pour 13 699 entrées, les trois sources donnent le même CID. Pour 521, deux le donnent. Pour quatre, une seule fournit le CID retenu. Ces quatre fiches ont été consultées chez KONAMI.
- Trois désaccords ont demandé un contrôle du nom, du type et de la référence d’édition. Acropole Académique des Arts Ésotériques Artmage porte DUAD-FR054 et le CID 21465. Théoréalisation porte DUAD-FR055 et le CID 21466. Royaume Ryu-Ge - Vents de Wyrm porte CRBR-FR039 et le CID 20600.
- Pour 126 autres entrées, les rapprochements par nom, type, sous-type, édition et statistiques des 83 Monstres ont permis de retrouver le CID. Parmi elles, 125 disposent d’un numéro imprimé supplémentaire vérifié sans collision. Par exemple, 77699839 renvoie à 131313131. Le moteur conserve l’identifiant interne et le statut hors TCG. Le Soldat du Lustre Noir Normal du CID 19092 conserve un numéro imprimé vide.
- Les six entrées sans CID confirmé ont un lien communautaire explicite. [Tyler the Great Warrior](https://ygoprodeck.com/card/5779) et [Decoy](https://ygoprodeck.com/card/15148) figurent sur YGOPRODeck. [Diabellstar, the Seeker of Sinful Spoils](https://yugipedia.com/index.php?curid=1226094), [Buster Blader, the Breaker of Limits](https://yugipedia.com/index.php?curid=1231435), [Wicked Canon](https://yugipedia.com/index.php?curid=1223665) et [Hope for the Future](https://yugipedia.com/index.php?curid=1223667) proviennent de Yugipedia. Les traductions provisoires peuvent différer de celles du jeu.
- La structure de tous les liens a été testée hors ligne. Neuf pages officielles et les six pages communautaires ont fait l’objet d’un contrôle HTTP avec lecture du titre. Leur disponibilité peut évoluer.

Le fichier `src/ui/CardIdentity.json` associe à chaque identifiant du jeu un tableau ordonné de six champs, le CID, le nom français, le nom anglais, le numéro à huit chiffres, les éditions et la langue de consultation. Les champs inconnus restent vides. Les valeurs sont figées dans cette version. Pour vérifier le catalogue local et refaire l’export dans un nouveau dossier, exécuter les commandes suivantes à la racine du dépôt.

```sh
node --test --test-isolation=none test/card-identity.test.js test/artwork-inventory.test.js
node scripts/export-artwork-inventory.mjs --output ./inventaire-v19
```

## Duels

- Les choix de position autorisés par le moteur prennent la forme de cartes orientées. Utiliser le doigt ou les flèches et Entrée. La zone choisie reçoit un aperçu lorsqu’elle a été désignée juste avant. Le choix en liste reste disponible.
- L’IA gère mieux les réponses en main, les coûts des Contre-Pièges, l’effet d’annulation de Baronne de Fleur et les bonus de combat. Elle peut renoncer à une attaque lors d’une nouvelle sélection de cible. Elle raisonne sur les informations publiques disponibles à cette étape. Les réponses aux activations ne couvrent pas encore toutes les Invocations hors Chaîne.
- Le journal relie les cibles confirmées à leur Maillon, distingue les coûts et les variations de LP, suit les cinq étapes de la Damage Step et attend le déplacement de la carte pour annoncer une destruction.
- La reprise d’un troisième Duel préserve les changements du Side Deck adverse et le résultat du dé après une égalité. Les échanges sont comparés au Deck de départ du Match.

## Contrôles de cette version

Les 4 959 tests Node ont réussi en quatre groupes et un complément de cinq tests sur le combat. L’initialisation native des 13 848 entrées TCG a réussi. Le chargement de chaque carte ne valide pas tous ses effets. Les 339 Terrains ont chacun au moins trois séquences distinctes vérifiées. Les 622 scénarios supplémentaires du relevé passent. L’audit des ressources et `npm audit` ont réussi.

La Bibliothèque, les deux galeries, les images en Duel, les fins de tour et une Invocation Xyz ont été testées à 320, 390 et 1 440 pixels. Le scénario Xyz détache un Matériel et applique 800 points de dommages. Les tests de journal comprennent huit scénarios du moteur et six traces rejouées aux trois largeurs. Les six parcours de Match incluent deux préparations du Duel 3 à partir de sauvegardes construites par le contrôleur. Les contrôles par composant ont été faits au fil des compilations de la V19.

## Priorités suivantes

1. Vérifier les éditions et les illustrations utilisables du Main, de l’Extra et du Side Deck des joueurs. Conserver la provenance, la langue et le cadrage par variante.
2. Surveiller les six CID manquants, les 133 entrées sans référence d’édition et les 350 noms français non confirmés. Garder les anciennes traductions en recherche.
3. Mettre à jour la liste TCG et vérifier son impact sur les Decks enregistrés. Étendre les scénarios d’annulation d’Invocation hors Chaîne et de sélection de cible après modification du terrain.
4. Tester des Matchs complets jusqu’au dernier Duel sur mobile et enrichir les interactions encore proposées en liste. Vérifier séparément la pose et les volumes des modèles disposant d’une référence locale.
