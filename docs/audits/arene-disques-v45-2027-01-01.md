# Arènes, duellistes et disques V45

## Références réellement consultées

Les quatre références suivantes ont été regardées dans un navigateur en mémoire, sans téléchargement d’asset dans le dépôt. Leurs fichiers ne servent pas de textures au jeu.

| Référence fournie | Éléments observés et repris |
| --- | --- |
| [Arène classique](https://img.yugipedia.com/thumb/3/37/Dueling_Arena_11.png/213px-Dueling_Arena_11.png) | Socle rouge strié surélevé, sol gris quadrillé, quatre grands projecteurs, deux pupitres rouges trapèzes aux extrémités |
| [Arène du Labyrinthe](https://static.wikia.nocookie.net/yugioh/images/d/dc/Labyrinth-Wall-Anime-Diff-Angle.jpg/revision/latest?cb=20090823021118) | Quatre postes aux quatre coins, deux côtés rouges et deux côtés bleus, murs jaune vert du labyrinthe |
| [Prototype à câble](https://p.turbosquid.com/ts-thumb/b1/IzfHtl/h5/z0/png/1702126839/1920x1080/fit_q87/67d73dea9a8a269e381985f9fa46a03f6187b317/z0.jpg) | Disque distinct du boîtier de poignet, câble, cinq positions en croix. Cette image ne montre pas le mécanisme de pliage de Battle City |
| [Disque Battle City](https://p.turbosquid.com/ts-thumb/08/Tmft3H/AO/0/png/1687271127/600x600/fit_q87/8037aeaf7da5e587533794c82e62bcdae16e3c2a/0.jpg) | Lame blanche et argentée en V, cinq zones bleues, triangles rouges, boîtier rouge et blanc |

La lecture de la méthode img2threejs a été effectuée à la révision verrouillée `16a211aee2b0466888be6700e42deb4794ce770b`. Les réparations concernent le code procédural préexistant. Aucun workflow Forge n’est déclaré achevé et aucun générateur externe n’a reçu les références.

## Modifications

Les anciens grands booths circulaires et leurs verrières ont été remplacés par des pupitres trapèzes et quatre projecteurs hauts. Le socle rouge est surélevé à 1,10 m. Le sol de jeu est gris et quadrillé. L’activation allume les repères et les faisceaux.

L’arène double constitue un choix de visite distinct. Les quatre duellistes se tiennent aux quatre coins et regardent le centre. Deux côtés rouges et deux côtés bleus entourent le labyrinthe. Le décor utilise l’identité de la véritable carte Mur du Labyrinthe, `67284908`. Aucune nouvelle carte n’est créée. Le mode en équipe reste une visite et ne lance pas un faux Duel à quatre joueurs avec le moteur à deux joueurs.

Les acteurs placés dans les visites retrouvent leur position, orientation, échelle et visibilité antérieures en sortant. Les opérateurs proches de la caméra sont masqués pour dégager la vue depuis leur poste. Les allées évitent les pupitres, le Terrain et les bordures du labyrinthe.

Dans les Duels natifs, l’échelle des acteurs est désormais l’inverse de la conversion de la scène. Leur taille reste identique à celle de la promenade, au lieu de diminuer à chaque conversion du plateau. Les deux personnes se tiennent derrière les deux extrémités, face à face, avec les pieds au vrai sol. Les podiums latéraux flottants ont été supprimés. Les personnages mesurés atteignent environ 1,92 à 2,02 m avec leurs coiffures, comme les modèles existants dans la ville. Il ne s’agit pas d’une validation des tailles canoniques des personnages de la série.

Le disque Battle City reprend les zones bleues et les marques rouges de la référence. Battle City et Duel Academy utilisent deux groupes de plateaux rigides articulés. Leur passage repos/combat modifie les transformations des segments. Les cartes et la coque ne rétrécissent plus. Les acteurs natifs encore équipés de l’ancien matériel générique reçoivent le disque Battle City.

## Vérification

```bash
node --test --test-isolation=none test/star-duel-arena.test.js test/campaign-cast.test.js test/campaign-court.test.js test/duel-equipment.test.js test/real-duel-camera-presets.test.js
```

Les vérifications portent notamment sur les deux types d’arène, les trajets vers les postes, la restauration des acteurs, les LP publics, sept configurations de scène, la hauteur des personnages, le dégagement des rangées de cartes et quarante et une positions de déploiement parcourues dans les deux sens.

Les mesures des personnages au repos placent les semelles à environ 1 mm au-dessus du sol. Les tests autorisent 6 mm pour les variantes de chaussures. Les positions des duellistes et de leurs accessoires restent à l’extérieur des rangées de cartes. La perspective du plateau et la scène utilisent la même conversion de coordonnées.

Une vérification des lignes de vue masque le corps lorsqu’il se trouve entre la caméra et les rangées de cartes. Les personnages conservent leurs positions physiques. Les vues en plongée et diagonales gardent le personnage lorsqu’il ne coupe aucune de ces lignes. Les cinq caméras sont vérifiées dans trois formats.

Le cadrage inclut aussi le sommet de la tête adverse dans les bornes projetées. La cible et le champ de vision sont recalculés avec la même caméra que les cartes. Cent cinq combinaisons de scène, format et caméra gardent cette tête sous la barre de commandes. Les cinq nouvelles vues ont également été capturées dans une véritable reprise WASM à 1 366 × 824, avec la tête complète visible en vue joueur et console.

Les suites ciblées totalisent 28 tests réussis, auxquels s’ajoutent 27 régressions de rendu, d’ombres, de confidentialité et de présentation du combat. La visite réelle des deux variantes a passé les formats 1 280 × 790 et 390 × 820, y compris les postes, le déplacement, la vue subjective et le retour avec sauvegarde inchangée. Un Duel natif a traversé les cinq caméras, une perte et restauration WebGL, puis une attaque effectivement résolue.

La reprise native en 390 × 820 a également traversé les cinq caméras avec 32 zones et quatre cartes de main accessibles dans chaque vue, soit 160 contrôles de zone. La tête adverse reste visible sous les commandes dans les captures joueur, console et globale inspectées. Les commandes de phase, la perte et restauration WebGL, le ciblage, une vraie attaque et son impact ont passé cette même reprise. Le rapport externe de vérification est conservé dans `/workspace/v45-arena/native-mobile/report-with-hitchecks.json`. Le script suivi `scripts/audit-city-arena.py` parcourt désormais les deux variantes et leurs sept postes et confirme explicitement le changement de variante.

| Module sans personnages, activé | Éco | Standard |
| --- | ---: | ---: |
| Arène classique, appels de rendu | 5 | 5 |
| Arène classique, triangles | 3 348 | 4 692 |
| Arène classique, géométries et instances | 208 812 octets | 325 308 octets |
| Arène double, appels de rendu | 2 | 2 |
| Arène double, triangles | 4 300 | 5 548 |
| Arène double, géométries et instances | 231 708 octets | 346 908 octets |

## Limites de fidélité

Les références ne fournissent pas de dimensions absolues. La vue classique est limitée à 213 × 160 pixels. La hauteur du socle, les dimensions des pupitres et les épaisseurs des projecteurs restent des choix d’intégration dans le Dôme existant. Les détails invisibles n’ont pas été validés.

Les murs du labyrinthe reprennent les couleurs et la structure visibles. Le parcours précis et tous ses raccords ne sont pas garantis identiques à l’image. Les références du disque montrent son apparence mais ne suffisent pas à certifier les axes de son mécanisme de pliage. Le mécanisme est une reconstruction fonctionnelle.

La visite conserve le décor du Dôme de la ville. Les essais utilisent Chromium logiciel sous Linux. Les performances sur téléphone physique et Safari iOS restent à mesurer. Aucune fidélité visuelle globale de 100 % n’est annoncée.

Les cadrages centrés sur le plateau peuvent couper une partie des personnages placés derrière ses extrémités. Les visites des arènes permettent de les observer dans la scène à leur taille réelle.

Les monstres du plateau restent des projections de table dont la hauteur maximale est limitée à 2,97 unités de scène, soit environ 0,63 m dans la rue. Leur agrandissement aux dimensions des hologrammes de l’anime nécessite une présentation immersive distincte et des références de taille. Il ne faut pas interpréter la correction des dimensions humaines comme une validation de la taille canonique de toutes les créatures.
