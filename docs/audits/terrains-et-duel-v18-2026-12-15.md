# V18 · Illustrations, combat et Match

Version locale du 15 décembre 2026 à partir de la V17 `d2b1269`. Le moteur s’appuie sur le catalogue du 8 octobre 2026 et sur les limites TCG Advanced en vigueur dans le relevé du 21 septembre 2026. Vérifier la liste officielle avant de se servir du jeu pour préparer un tournoi.

## Où trouver les images

Choisir **Bibliothèque** dans le menu. Le filtre **Images disponibles** rassemble les fichiers inclus et les imports du profil. **Avec variantes** donne accès à 47 illustrations alternatives sur 18 cartes. Le sélecteur d’illustration change uniquement l’aperçu. **Mon Deck** couvre le Main, l’Extra et le Side Deck personnalisés, en regroupant les exemplaires. L’ajout au Deck respecte les contrôles TCG existants.

| Périmètre | V17 | V18 | Part V18 | Sans illustration incluse |
| --- | ---: | ---: | ---: | ---: |
| Catalogue de cartes | 406 | 497 / 14 356 | 3,46 % | 13 859 |
| Faces complètes | 406 | 406 / 14 356 | 2,83 % | 13 950 |
| Catalogue TCG, cartes interdites comprises | 396 | 482 / 13 848 | 3,48 % | 13 366 |
| Monstres | 51 | 104 / 9 375 | 1,11 % | 9 271 |
| Magies | 351 | 374 / 2 894 | 12,92 % | 2 520 |
| Pièges | 4 | 19 / 2 087 | 0,91 % | 2 068 |
| Jetons de Duel, catalogue distinct | 143 | 143 / 240 | 59,58 % | 97 |

Le gain de 91 images représente 0,63 point du catalogue et 22,41 % de cartes illustrées en plus. Le total inclut 406 faces complètes et 91 illustrations recadrées sur cadre de substitution. Des 96 images de cartes génératrices de Jetons dans le projet, 87 n’avaient pas de face complète. Les quatre images supplémentaires proviennent des références locales de Multiply, Ojama Duo, Ojama Trio et Stray Lambs. Numéros, noms, types et empreintes des fichiers ont été rapprochés des inventaires fournis. La vérification a aussi porté sur 67 arbres Git et 34 archives ZIP du projet. Le clone partiel ne contient pas toutes les anciennes captures.

Les modèles, portraits et emblèmes de substitution restent distincts des illustrations de carte. Il existe une représentation visuelle pour chacune des 14 356 entrées. Les 9 375 modèles individuels incluent des interprétations dont les proportions, la pose ou les détails diffèrent du dessin. Les 104 comparaisons de Monstres disponibles dans la Galerie 3D comprennent 51 cadrages prédéfinis et 53 manuels. La carte Cyberse Gadget montre notamment un écart visible.

## Images personnelles

- Ouvrir **Importer des images sur cet appareil**, choisir des fichiers ou un dossier. Les noms comme `483.jpg` et `00000483.jpg` désignent la même carte. Pour les 130 entrées natives à neuf chiffres, conserver le numéro entier.
- Les fichiers JPEG, PNG et WebP doivent être lisibles et mesurer entre 128 et 6 000 pixels de côté, au plus 16 millions de pixels et 12 Mio. Le mode automatique distingue les faces des illustrations par leurs proportions. Une sélection manuelle permet de corriger les cas ambigus.
- Le numéro détermine le rattachement. Le jeu ne vérifie pas le contenu du dessin. Un numéro inconnu ne crée jamais de carte. Les fichiers déjà disponibles sont conservés. Une erreur de quota laisse les ajouts déjà enregistrés en place.
- Les fichiers personnels restent dans IndexedDB sur ce navigateur, pour cette adresse et ce port. Ils ne sont ni transférés au serveur ni inclus dans les Decks ou les sauvegardes de Match. Conserver les originaux séparément. La suppression des données du site ou un changement de profil peut les rendre indisponibles.
- **Exporter les manquantes** produit un CSV du catalogue entier en tenant compte des imports. **Rechercher chez Konami** ouvre la recherche officielle en anglais par nom dans un nouvel onglet et demande une connexion. Cette consultation ne met pas d’image en cache dans la bibliothèque du jeu.

## Gameplay

- Sélectionner un attaquant puis parcourir les cibles au doigt ou au clavier. Le bandeau compare les informations publiques et permet d’annuler ou de confirmer. Une carte masquée conserve sa position et sa zone visibles sans révéler ses caractéristiques.
- En TCG Advanced, le journal filtrable conserve jusqu’à 64 entrées par Duel. Il distingue la déclaration, les changements de cible, les annulations et le calcul des dommages confirmé. Il suit aussi l’ordre de résolution de la Chaîne.
- L’IA reconnaît les deux positions natives des Magies et Pièges posés. Les tests incluent Force de Miroir, Cylindre Magique, Annulation d’Attaque, Infinie Éphémère et Typhon d’Espace Mystique. Le ciblage au Cimetière tient compte de la Chaîne pour D.D. Crow et Appelé par la Tombe. Le moteur valide les coûts et les cibles.
- Entre les Duels d’un Match, les deux tailles du Side Deck sont affichées. Les échanges peuvent être annulés ou le Deck du premier Duel restauré. Le bilan individuel des changements reste privé à la reprise.

## Vérifications

Le relevé V18 comprend 4 919 tests Node en quatre groupes, sans échec, et 13 848 initialisations TCG sur 13 848 dans le moteur WebAssembly, chaque fois dans un nouveau contexte. L’initialisation vérifie le chargement des scripts. Elle ne démontre pas l’exécution correcte de toutes les branches d’effet.

Les 1 028 scénarios natifs de Terrain ont réussi. Une séquence est identique dans deux scénarios de Dream Mirror. Après dédoublement, les 339 Terrains ont chacun au moins trois séquences distinctes. Les contrôles de ressources valident 339 illustrations de référence, 336 fonds WebP et trois fonds JPEG.

Les parcours Chromium couvrent notamment les trois largeurs 1 440, 390 et 320 pixels. Le contrôle de bibliothèque utilise une image d’essai temporaire dans un profil isolé. Le compteur passe à 498, retrouve l’import après rechargement puis revient à 497 après retrait. Le contrôle de duel vérifie cinq images incluses en main, une Invocation Normale et le masquage d’un Piège posé. Les neuf fins de tour couvrent TCG Advanced, Duel libre et Bac à sable. Le troisième Duel du Match a été contrôlé par les gestionnaires réels sur une interface simulée.

Les contrôles reproductibles incluent `npm run build`, `npm run audit:field-assets`, `node scripts/audit-duel-progress.mjs`, `node scripts/export-artwork-inventory.mjs --output inventaire-v18` et les scripts Playwright `audit-artwork-library.py`, `audit-artwork-duel.py`, `audit-gallery-artwork.py`, `audit-board-direct.py --aim`, `audit-board-discard.py` et `audit-match-resume.py` dans le dossier `scripts`. Donner à chaque script navigateur un dossier de sortie distinct avec `--output`.

## Suite proposée

1. **Illustrations** — Prioriser les 13 248 entrées autorisées en Deck TCG encore sans image incluse à partir de sources autorisées. Afficher la progression par Deck et comparer les fichiers proposés avant remplacement.
2. **Règles** — Mettre à jour la liste des interdictions avec sa date d’effet. Étendre les duels de référence aux coûts simultanés, aux changements de cible, à la Damage Step et aux effets qui modifient une Chaîne.
3. **Parties sur le plateau** — Transférer les derniers choix en liste vers les piles ou zones concernées et vérifier les interactions au clavier et sur écran étroit.
4. **Match et IA** — Vérifier dans le navigateur la reprise complète après deux Duels, les échéances et les échanges du troisième Duel. Ajouter des scénarios où l’IA doit conserver sa réponse.
5. **3D** — Contrôler d’abord les 104 couples image et modèle disponibles. Documenter pose, proportions, accessoires et sujets secondaires. Traiter séparément les 97 Jetons encore illustrés par un rendu.
6. **Terrains et effets** — Vérifier le cadrage des 339 Terrains en mouvement, la lisibilité des cartes et les effets simultanés en mode de mouvement réduit. Enrichir les sons et les impacts à partir des événements confirmés.
7. **Collection** — Ajouter des comparaisons de rareté à plusieurs angles, un historique des ouvertures et une sauvegarde exportable de la collection locale.
