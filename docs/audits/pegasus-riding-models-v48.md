# V48 — modèles Pegasus et vedettes Riding

Base de comparaison : `bf00051`. Lot consacré aux silhouettes, volumes, accessoires, matériaux et poses 3D. Aucune carte, illustration ou règle jouable nouvelle n'est inventée.

## Couverture bornée

| Contrôle | Réalisé / périmètre | Pourcentage |
| --- | ---: | ---: |
| Monstres Pegasus du lot avec anatomie dédiée et JPEG local | 16 / 16 | 100 % |
| Vedettes Riding supplémentaires du lot | 2 / 2 | 100 % |
| Modèles du lot avec géométrie non dégénérée, normales unitaires et empreinte contrôlée, en Attaque et Défense | 18 / 18 | 100 % |
| Modèles du lot avec poses GPU finies, ombres conservées et LOD sans remplacement des buffers | 18 / 18 | 100 % |
| Monstres du pool Riding ayant un profil 3D explicitement relié à leur illustration locale | 4 / 26 | 15,38 % |
| Modèles du lot dont la fidélité spatiale 1:1 est certifiée | 0 / 18 | 0 % |

Le dernier dénominateur est volontairement distinct : une seule illustration ne documente pas le dos, les articulations cachées ou une échelle physique. Un modèle individuel et des tests géométriques ne certifient pas une reproduction AAA ni une fidélité 1:1.

## Géométries livrées

| Carte réelle | Passcode | Éléments individualisés |
| --- | --- | --- |
| Blue-Eyes Toon Dragon | 53183600 | Cou recourbé, grand crâne, sourcils métalliques, mâchoire, dents, griffes, ailes et plaques ventrales |
| Toon Mermaid | 65458948 | Coquille festonnée avec yeux, sirène, cheveux, queue à écailles, arc courbe, corde et flèche |
| Toon Summoned Skull | 91842653 | Crâne, cornes recourbées, côtes, ailes, mains à grandes lames et dents |
| Manga Ryu-Ran | 38369349 | Dragon sortant de l'œuf, coquille cassée, casquette, museau, cornes, bras et ailes |
| Relinquished | 64631466 | Piédestal conique, grande bouche circulaire, œil unique, bras à faucilles, tracés et éventails supérieurs |
| Thousand-Eyes Restrict | 63519819 | Variante organique pourpre/brune, nombreux yeux intégrés, visage sommital et couronne |
| Thousand-Eyes Idol | 27125110 | Corps vert multiyeux, cape bleue, membres rayés, gants et bottes violets |
| Dark-Eyes Illusionist | 38247752 | Œil unique, corne haute rayée, cape verte, col, mains ouvertes et motifs oculaires du torse |
| Toon Alligator | 59383041 | Sourire denté, yeux surélevés, position assise, ventre segmenté, hache tenue et queue courbée |
| Red Archery Girl | 65570596 | Sirène adulte dans sa coquille, cheveux verts, écailles, arc, corde et flèche |
| Dragon Piper | 55763552 | Corps en pot, turban, œil, moustache, bras tubulaires, mains blanches et flûte |
| Killer Needle | 88979991 | Six pattes articulées, abdomen rayé, yeux composés, ailes veinées et long aiguillon |
| Parrot Dragon | 62762898 | Bec crochu, crête orange, ailes vertes, ventre segmenté et griffes bleues |
| Dark Rabbit | 99261403 | Longues oreilles, grandes mains, langue, jambes pliées, gilet et poignard au fourreau |
| Illusionist Faceless Mage | 28546905 | Trois têtes : centrale sans yeux, femme au nœud à gauche et profil blond à droite ; robe, tentures et mains |
| Ryu-Ran | 02964201 | Œuf tacheté, fissure en zigzag, yeux lumineux, ailes et griffes sortant de la coquille |
| Junk Warrior | 60800381 | Armure pourpre/or, pistons exposés, lunettes roses, gantelets creux, doigts articulés, patins et écharpe |
| Red Dragon Archfiend | 70902743 | Corps noir/pourpre, armure rouge, cornes de bélier annelées, corne centrale, ailes courbes et queue en boucle |

Les passcodes restent ceux du catalogue. `02964201` est normalisé en `2964201` à la résolution. Stardust Dragon et Junk Synchron conservent leurs modèles antérieurs.

La seconde passe recale les quatre Toon sur les poses visibles : tête du Dragon tournée à gauche, pattes repliées en vol, main proche du Crâne levée, tête de Manga Ryu-Ran de trois quarts et doigts de Mermaid autour de l'arc. La coquille de Mermaid est élargie et ses deux yeux retrouvent des positions asymétriques. Les cadrages de la Galerie ont été essayés dans la vraie interface en 1280 et 390 px : rotation, recentrage, bascule de référence et export du relevé. Ces caméras restent des comparaisons de travail, pas des certificats de correspondance exacte.

La mâchoire peut maintenant recevoir un pivot et un axe 3D optionnels via `profile.jawFrame`. Les deux Toon concernés conservent ainsi leur axe de flexion après la rotation de la tête. Les anciens modèles gardent l'axe X ; les passes couleur et ombre partagent les mêmes uniformes.

## Sources et matériaux

Les JPEG existants restent inchangés : `public/cards/cropped`, `public/cards/reference` et `public/cards/small`. Leur provenance est conservée dans `PegasusCardReferenceArt.js`, `RidingCardReferenceArt.js` et les manifestes d'acquisition V47/V48. L'audit enregistre leur SHA-256 et leurs dimensions ; il ne télécharge aucun nouvel asset.

Les objets utilisent des volumes complets, des surfaces courbes, des plaques extrudées et des détails géométriques. Les matériaux emploient l'albédo par couleur de sommet, la métallicité et la rugosité PBR. Aucune illustration n'est plaquée sur un panneau pour simuler un modèle. Aucune carte cachée n'est consultée. Aucune acquisition de moto refusée précédemment n'est reprise.

## Vérification

- `test/pegasus-monster-models.test.js` et `test/riding-monster-models.test.js` contrôlent les identités, accessoires et compositions, les triangles, normales, limites du Terrain, poses, libération GPU et LOD.
- Les 18 modèles sont vérifiés en Attaque et Défense : 36 constructions. Quatre familles d'action sont échantillonnées sur cinq instants : 720 mises à jour finies.
- En Duel sans cercle de projection : 3–4 lots de matériau, 6 856–73 180 triangles avant réduction des détails. Le LOD descend à 2 372–17 696 triangles selon la carte, sans nouveau buffer de sommets.
- Le LOD réduit de 54,75 à 76,93 % les triangles des 18 modèles. Les attributs de six classiques antérieurs, dont Blue-Eyes, Red-Eyes, Dark Magician, Stardust et Junk Synchron, conservent exactement leurs empreintes SHA-256 ; le nouveau shader de mâchoire garde son axe X par défaut.
- Le test historique `hologram-wildlife.test.js` conserve les 9 337 identités et leurs empreintes distinctes. Les limites de 10 000 triangles et 1,5 Mo restent inchangées pour les 9 319 motifs non remplacés. Les 18 remplacements ont leurs contrôles dédiés et un plafond explicite de 80 000 triangles / 10 Mo.
- `scripts/audit-pegasus-models.py` rend les véritables modules avant/après, sous Chromium/SwiftShader, avec les mêmes lumières et caméras. Il compare face, trois quarts et attaque, contrôle le rendu Défense et la libération des ressources. Les captures n'inventent aucun résultat de Duel.

La planche et les mesures persistantes sont dans `artifacts/model-wave-v48/`. Les comparatifs détaillés de travail restent dans `/workspace/v48-qa/model-wave-final/`.

## Suite utile

Le pool Riding conserve 22 monstres sans profil de projection documenté par leur JPEG. Priorités visuelles : Road Warrior, Nitro Warrior, Turbo Warrior, Debris Dragon, Quickdraw Synchron, Quillbolt Hedgehog, Dark Resonator et Exploder Dragonwing ; puis les 14 autres monstres du pool.

Pour augmenter la fidélité des 18 modèles livrés : références latérales et arrière fiables, poses asymétriques recalées sur chaque illustration, topologie sculptée des visages/mains et validation humaine des silhouettes. Les animations restent celles du rig GPU du jeu : elles ne constituent pas une capture du mouvement de l'anime.
