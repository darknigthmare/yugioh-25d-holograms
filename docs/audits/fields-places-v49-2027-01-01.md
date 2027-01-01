# V49 · cinq Terrains et deux surfaces authentiques de Battle City

Base : `5d63ee4`, après le [bilan V48](ville-v48-2027-01-01.md). Les cinq Terrains supplémentaires possèdent maintenant une géométrie dédiée issue de leurs JPEG locaux. La couverture globale passe de **339/344 à 344/344**, sans modifier le snapshot historique de 339 cartes ni le catalogue natif de 344 Terrains.

## Sources de la stèle et d’Ocean World

Les deux URL expressément autorisées par l’utilisateur ont été acquises avec succès. Aucun refus automatique n’a été reçu pour cette nouvelle acquisition.

| Surface | Fichier conservé | Source | Dimensions | Octets |
| --- | --- | --- | --- | ---: |
| Stèle du musée | `public/places/battle-city/Tablet-of-Lost-Memories.jpg` | [Yugipedia](https://img.yugipedia.com/0/09/Tablet-of-Lost-Memories.jpg) | 640 × 1 099 | 207 476 |
| Enseigne Ocean World | `public/places/battle-city/Oceanworldsign.png` | [Yugipedia](https://img.yugipedia.com/6/61/Oceanworldsign.png) | 708 × 531 | 666 812 |

Les octets source, les SHA-256 et les URL sont enregistrés dans le [relevé compact](artifacts/fields-places-v49-2027-01-01.json). Aucun dessin, texte ou motif ne recouvre les images. Les UV parcourent toute l’image, sans miroir ni recadrage ; le rapport largeur/hauteur original est conservé. Un matériau blanc sans correction de teinte ni tone mapping présente les couleurs de la source. La perspective provient des surfaces placées dans la scène 3D.

Au musée, l’image entière est montée sur la face de la stèle existante. Il s’agit d’une surface plane authentique, pas d’un relief sculpté inventé. La pierre visible autour et derrière garde son volume adapté. Sur la façade de l’Aquarium, l’enseigne occupe un support latéral à droite de l’entrée vitrée. Son illustration est documentée ; la position et les dimensions du support restent une adaptation de navigation, faute de plan mesuré. Les textures entrent dans le nettoyage existant et sont libérées une seule fois.

## Les cinq géométries

Les identifiants natifs restent distincts des passcodes imprimés. Les palettes et les silhouettes proviennent des illustrations locales déjà archivées en V48. Les références officielles et les correspondances Konami restent celles du [lot précédent](artifacts/supplementary-field-konami-v48.json).

| Carte | Code natif / passcode imprimé | Motifs géométriques propres | Primitives | Appels | Matériaux |
| --- | --- | --- | ---: | ---: | ---: |
| Capsule Monster Chess | `24056179` / `24056179` | Plateau vert quadrillé, bases carrées à quatre marches, pics rocheux asymétriques | 48 | 5 | 4 |
| Reindsurm Carnation | `101403056` / `10177359` | Voûte ouverte de côtes fossiles continues, colonne vertébrale segmentée, lianes, nid de pierres et trois œufs violets à plaques pointues | 93 | 9 | 5 |
| Deep Forest of the Winter Raven | `101403059` / `19954877` | Grand oculus réellement ouvert, dix racines incurvées, volutes latérales, éclats et petites lueurs cyan | 36 | 4 | 4 |
| Salamangreat Shrine | `101403062` / `19832229` | Six colonnes cannelées rouges, cercles rituels blancs et roses, faisceau jaune, flammes découpées avec langues internes jaunes | 112 | 8 | 6 |
| Autumn | `101403071` / `06771402` | Branches sombres horizontales, feuilles d’érable pointues et canopée irrégulière rouge, deux temples à toits relevés, roseaux dorés courbes | 135 | 8 | 4 |

Les cinq silhouettes utilisent leurs propres topologies. Les familles génériques ne remplacent plus ces décors. Le registre conserve aussi les noms et palettes de ces cinq cartes. Les filtres « modélisés » et « reconstruits depuis une source » du catalogue complet trouvent désormais 344 cartes. Le snapshot illustré historique et ses mesures natives restent séparés.

Les créatures peintes, les capsules numérotées, les glyphes et la calligraphie d’Autumn restent dans les JPEG d’origine. La géométrie complète le décor en périphérie ; la composition est déplacée pour dégager le couloir de Duel. Cette adaptation ne certifie pas une reproduction spatiale 1:1 de l’illustration ni les surfaces cachées.

## Vérification

- **55 tests ciblés réussis** : géométries, limites, couloir public, déterminisme, ressources, UV, SHA des deux sources, cadrage de la stèle et intérieurs existants.
- **21 tests supplémentaires réussis** : catalogue de 344 cartes, filtres géométriques, identités OCG et scénarios natifs existants. Ces scénarios ne sont pas présentés comme de nouveaux effets.
- **`npm run audit:field-assets` réussi** : 344 JPEG intacts, 344 géométries dédiées et 344 références inspectées. Les 336 anciens WebP restent distincts et valides.
- **Chromium / SwiftShader** : cinq comparaisons source/géométrie et deux vues des lieux, textures effectivement chargées, zéro erreur de page ou HTTP. Sept PNG restent hors dépôt dans `/workspace/v49-qa/fields/`, leurs empreintes sont enregistrées dans le relevé compact.

Aucune nouvelle compilation complète n’a été lancée dans ce chantier, compte tenu de l’espace disque restant. La validation décrit les modules source et les rendus locaux. GPU physique et Safari ne sont pas mesurés. Aucun contenu musical n’a été ajouté.
