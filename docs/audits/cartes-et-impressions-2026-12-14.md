# Cartes, impressions et modèles individuels · V7

## Choisir une impression

Depuis **Ouvrir les packs**, la commande **Logo et tirages** se trouve à côté du son. Chaque produit contient des proxies de cartes connues du moteur. Les noms des séries, leur composition et leurs probabilités sont propres au jeu. Un code comme AST1 désigne une série du jeu. Un code comme GFP2-EN175 sous un proxy désigne une référence d’impression répertoriée pour ce numéro et cette rareté. La photo peut montrer une autre illustration, langue ou édition.

- **Raretés répertoriées** est activé par défaut. Le jeu détermine la rareté et choisit une carte disponible dont une impression porte cette rareté. Il réserve en premier les trois cartes dorées de Série Gold et les révèle en dernier. Les listes des 11 Decks gardent les mêmes cartes dans chaque section et les mêmes quantités par rareté. La carte de tête peut changer pour afficher une Ultra Rare répertoriée.
- **Finitions libres** reproduit les tirages V6, y compris les références de vitrine, cartes promotionnelles et anciens reçus. Une variante sans association répertoriée porte la mention **Finition libre**. Ce réglage ne crée aucune identité de carte.
- Dans **Collection**, cherchez un numéro, un nom, un code ou une extension. La fiche permet de déplier les références et de lire le texte du moteur. Pour une finition libre, elle présente les autres impressions connues de la carte. Seul un exemplaire possédé permet de porter la finition en duel.
- Dans **Raretés**, choisissez une finition et un exemple documenté. Le mode **Comparer sur la même carte** garde le numéro choisi pendant les changements de finition. Ces aperçus n’ajoutent rien à la collection.

Les trois promotions fixes modifiées dans le mode par défaut sont celles de Chambre Royale (Dragon Blanc aux Yeux Bleus en Premium Gold), Abysse (Typhon d’Espace Mystique et Livre de la Lune en Platine) et Lune Scellée (Black Luster Soldier – Envoy of the Beginning, Dragon Poussière d’Étoile et Numéro 39 en Collector’s Rare). Les 24 fenêtres gardent leurs monstres et le jour 24 conserve sa Secrète Quart de Siècle.

## Contrôles mesurables

| Périmètre | Résultat | Couverture |
| --- | ---: | ---: |
| Produits du jeu validés en mode standard | 50 / 50 | 100 % |
| Cartes des produits avec numéro TCG admissible, texte et référence | 394 / 394 | 100 % |
| Associations carte-rareté observées en mode standard | 1 057 / 1 057 répertoriées | 100 % |
| Finitions avec exemple répertorié | 20 / 20 | 100 % |
| Masques de titre et de relief testés | 394 / 394 de chaque | 100 % |
| Tirages standard avec référence, graine 7 | 134 900 / 134 900 | 100 % |
| Tirages libres avec référence, même graine | 118 445 / 134 900 | 87,80 % |
| Monstres des produits avec modèle individuel | 51 / 51 | 100 % |
| Monstres du catalogue libre avec modèle individuel | 385 / 9 374 | 4,11 % |

Le comparatif comporte 100 ouvertures de chaque produit dans chaque mode. Un second parcours explore les tirages rares. Les 3 579 combinaisons accessibles dans les deux modes réunis comprennent 2 522 finitions libres. Les 2 156 références d’impression regroupent les codes distincts par numéro et rareté. Plusieurs codes peuvent désigner des éditions de la même carte avec la même rareté.

## Provenance et limites

Les identités, caractéristiques et textes viennent du catalogue local. Le format TCG suit la liste Advanced du 21 septembre 2026 et les métadonnées du 8 octobre 2026. Le moteur recense 14 355 identités jouables en mode libre, 13 847 entrées TCG consultables et 13 726 autorisées dans un Deck TCG. Les vérifications couvrent aussi 388 variantes, les 272 emplacements prédéfinis et les 986 emplacements du parcours solo. Les 243 identifiants techniques de Jetons sont exclus des entrées de Deck.

En Sandbox, un résultat distant peut suggérer un numéro. Le jeu reconstruit la carte localement et place les monstres d’Extra Deck dans leur section. Un identifiant inconnu dans un Deck empêche le lancement tant qu’il reste à corriger. La reprise de Match vérifie les deux camps. L’album vérifie les associations possibles, les quantités et les emplacements du dernier reçu. Le stockage local conserve des totaux et un reçu, ce qui limite la vérification de l’historique.

Le [générateur](../../scripts/generate-print-references.mjs) utilise cinq relevés YGOPRODeck du dépôt et [un complément de 25 cartes](artifacts/sealed-prints-2026-12-14.json). Les rapprochements utilisent le numéro et le nom. Les données imprécises ou les finitions composites non représentées sont ignorées. Quatre références anglaises ont été vérifiées le 14 décembre 2026 dans la base Konami.

| Carte | Référence | Rareté |
| --- | --- | --- |
| [R.B. Funk Dock](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=21638&request_locale=en) | DUAD-EN095 | Super Rare |
| [Dragunity Divine Wind](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=22200&request_locale=en) | BLGG-EN015 | Ultra Rare |
| [Fairy Tale Prologue: Journey's Dawn](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=21064&request_locale=en) | BLMM-EN036 | Ultra Rare |
| [Extra Net](https://www.db.yugioh-card.com/yugiohdb/card_search.action?ope=2&cid=11586&request_locale=en) | SECE-EN066 | Commune |

Le logo français a été adapté par détourage assisté à partir de la photo du sachet **Le Labyrinthe des Machines** fournie par le joueur. Ce fichier est une adaptation graphique. Une image PNG, JPEG ou WebP de 5 Mo maximum peut le remplacer localement. Le bouton de réinitialisation rétablit l’image française.

Les reflets réagissent à l’inclinaison. Les masques suivent le titre, les contours du dessin, les marqueurs Lien, les étoiles et les échelles Pendule. Le rendu sur écran ne permet pas de certifier l’identité optique avec le carton, le gaufrage ou l’hologramme physique. Les 233 modèles supplémentaires sont des volumes stylisés. Les contrôles portent sur leur présence, la distinction des géométries et le rendu en attaque et en défense.

## Reproduire les vérifications

```sh
node scripts/generate-print-references.mjs
node scripts/audit-sealed-draws.mjs
npm run audit:progress
npm run check
python3 -B scripts/audit-sealed.py --dist dist --width 390 --all-products
python3 -B scripts/audit-collection-preview.py --dist dist
```

Les tests navigateur utilisent Playwright et Chromium. Pour actualiser les données après une modification des sources, passez `--write` au générateur et actualisez la version des références dans `PrintReferences.js` afin de distinguer les reçus.
