# Techniques de rendu de la ville et des îles

État du 28 décembre 2026. La demande contient 26 entrées et 25 techniques distinctes, la réflexion planaire apparaissant deux fois. Les implémentations sont partagées par les scènes actuelles et leurs futures extensions qui passent par les mêmes fabriques de matériaux et de géométries.

| Technique demandée | Application dans le jeu | Périmètre et limites |
|---|---|---|
| Instanciation procédurale | Architecture, circulation, végétation, foule et équipements répétés | Géométries et matériaux regroupés, quantités adaptées au profil |
| Textures PBR | Pierre, chaussée, métal peint et caoutchouc | Pigment, relief et microrugosité générés avec des coordonnées cohérentes dans le monde |
| Réflexions planaires | Eau et surfaces mouillées proches | Seconde vue réfléchie, limitée par distance, cadrage et qualité |
| Bloom émissif | Enseignes, hologrammes, effets et lumière du soleil | Réglages des scènes et effets, sans ajouter un éclairage par particule |
| Lumière volumétrique | Brume traversée par les rayons en Ultra | Échantillonnage du volume et de la carte d’ombres du soleil |
| Color grading | Récit, Neutre, Ambre et Acier | Réglage commun aux deux campagnes en Ultra et aux photos traitées |
| Diffusion atmosphérique | Ciel et horizon selon soleil et météo | Modèle analytique de diffusion Rayleigh et Mie |
| Nuages volumétriques | Nuages traversés par ray marching dès Standard | Volume de bruit 3D, allégé en Adaptatif, remplacé par le ciel léger en Éco |
| Particules GPU | Jets des attaques, pluie, éclaboussures, pétales et insectes lumineux | Simulation par shaders et lots partagés. Voir le rapport des particules |
| Motion blur | Déplacements en troisième personne en Ultra | Reconstruction par profondeur et caméra précédente. Coupé en photo, aux changements de plan et avec les animations réduites |
| Bruit procédural | Matériaux, eau, pluie, nuages, vent et reliefs | Bruits périodiques et graines stables selon leur usage |
| Normal maps | Microrelief des surfaces PBR | Normales tangentes issues du même relief que les autres cartes |
| Roughness maps | Pierre, asphalte, caoutchouc et émail | Microrugosité cohérente, transitions mouillées et sèches |
| Occlusion ambiante | Cavités des textures, contacts et relief de profondeur | Traitement de profondeur en Ultra et ombres de contact des personnages |
| Ciel HDRI | Radiance HDR procédurale préfiltrée | Environnement partagé des matériaux physiques. Image flottante retenue pour la restauration du contexte |
| Ombres directionnelles douces | Soleil, personnages et architecture | PCF souple, résolution et étendue adaptées. Désactivées en Éco |
| Subsurface scattering | Peau, oreilles et feuillage à contre-jour | Approximation locale de transmission. Le transport complet dans les volumes reste hors périmètre |
| Particules | Effets de cartes, eau, météo et végétation | Émetteurs et durées adaptés aux profils d’attaque existants |
| Fresnel rim light | Peau, chevelure, vêtements, verre et eau | Bord lumineux lié à l’angle de vue et au matériau |
| ACES Filmic tone mapping | Rendus Three.js des campagnes et du plateau réel | Conversion finale des lumières HDR vers l’écran |
| LOD | Personnages, monstres, architecture et végétation | Trois résolutions des voyageurs, sélection par taille à l’écran pour les monstres |
| Météo, jour et nuit | Ville et îles | Heure de récit, heure fixe ou cycle, pluie et transition après l’averse. Préférences locales distinctes des sauvegardes de progression |
| Streaming de carte | Secteurs de la ville et contenus de visite | Chargement proche, éviction et conservation des ressources partagées |
| Chargement à la demande et culling | Scènes, modèles, vues et géométries hors champ | Interprétation retenue pour « Lazy Curling ». Les nouvelles scènes doivent utiliser les mêmes points d’entrée |
| Éclairage indirect « Lumen-like » | Volumes d’irradiance et diffusion en espace écran en Ultra | Les murs et les enseignes hors champ colorent les surfaces proches. Implémentation WebGL propre au projet |

## Réglages accessibles

Dans la ville, ouvrir le Carnet puis **Fluidité et météo**. Les profils Éco, Adaptatif, Standard et Ultra restent disponibles. **Image et mouvement** permet de choisir les nuages, la lumière indirecte, les rayons dans la brume, le flou et les couleurs. L’aide des îles reprend les mêmes réglages d’image.

Le cycle de lumière propose l’heure de récit, une heure fixe et un cycle. Le mode photo peut figer l’instant et changer temporairement la lumière. Une préférence d’image ne modifie ni une réponse au moteur de Duel ni la progression.

## Ajouter un lieu ou un modèle

Les nouveaux voyageurs passent par `createTravellerParts` et `traveller`. Ils héritent du matériau partagé, des trois résolutions et des équipements sélectionnés pour le joueur. Les matériaux physiques héritent de `scene.environment`. Les extensions de ville utilisent les matériaux de `StarArchitecture` et les profils de `CampaignSurfaces`. Le volume d’irradiance se raccorde avec `probes.apply(material)`.

Les nouveaux jets utilisent les lots de `HologramParticles`. Les modèles de cartes visibles doivent conserver leur correspondance avec une illustration locale et les filtres de visibilité publique. Les nouveaux secteurs utilisent le cycle de vie de `CampaignResources` pour libérer leur mémoire et préserver les textures communes.

Une géométrie ajoutée directement à une scène doit encore déclarer son cycle de vie, ses matériaux et son éventuelle stratégie de distance. Cette compatibilité partagée ne rend pas automatiquement un nouveau modèle fidèle à une illustration.

## Vérification

Les contrôles ont été réalisés avec Chromium et WebKit sous Linux et un rendu logiciel. Les comparaisons d’images ont vérifié l’action des nuages, des rayons, de la lumière indirecte, du grading et du flou, ainsi que les retours après perte du contexte WebGL. Les modes à animations réduites et les formats tactiles font partie des essais.

Les mesures de vitesse sur GPU physique et Safari sur appareil Apple restent à réaliser. Le nombre de techniques présentes ne mesure pas la qualité AAA ni la fidélité visuelle 1:1.

Les détails et mesures sont disponibles dans les rapports [streaming](campagne-streaming-v43-2026-12-28.md), [jour et nuit](campagne-jour-nuit-v43-2026-12-28.md), [surfaces](surfaces-v43-2026-12-28.md) et [particules](particules-v43-2026-12-28.md).
