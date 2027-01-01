# Chargement de la ville et rendu par lots en V43

La ville répartit **dix zones** entre trois états. Une zone froide n’a aucun groupe dans la scène. À la première image qui le demande, son constructeur crée un groupe actif. Hors champ, la zone reste disponible brièvement en mémoire. Un retour pendant ce délai réutilise le groupe et ses textures.

| Zone | Déclenchement | Distance Éco | Autres qualités |
| --- | --- | ---: | ---: |
| Hall, rame et voyageurs de la gare | Entrée dans la gare | Sur visite | Sur visite |
| Boutique, rayons et projection | Entrée ou inspection | Sur visite | Sur visite |
| Projections de chaque école, deux zones | Cadrage du plateau hors atelier | 53 m | 83 m |
| Stèle et vitrines du musée, deux zones | Orientation de la vue et ouverture de la porte | 41 m | 41 m |
| Architecture du stade aquatique et eau | Cadrage | 84 m | 126 m |
| Affiches du stade | Cadrage | 69 m | 101 m |
| Animaux et récif | Vue rapprochée | 36 m | 55 m |
| Public du stade | Vue rapprochée hors immersion complète | 36 m | 55 m |

Ces distances utilisent le centre de la zone. L’adaptation réduit le rayon d’activation de 7,5 % par palier hors mode photo. Le moteur conserve les objets susceptibles de se refléter. Les passages derrière une porte, dans un train ou en immersion complète tiennent compte de la portée de la caméra finale.

La réserve des **zones cachées** vaut 7 Mio pendant 8 s en Éco et 24 Mio pendant 24,5 s dans les autres profils. Une zone est libérée si elle dépasse aussi sa marge de distance de 9 ou 17 m. En cas de dépassement du budget, les zones masquées depuis le plus longtemps sortent en premier. Un minuteur unique permet de purger la réserve pendant une pause, même sans autre image. Le budget laisse les premiers plans prioritaires et ne fixe aucune limite globale à la mémoire vidéo.

## Comparatif local du 28 décembre 2026

Deux essais avec le même contenu V43 ont été exécutés sous Chromium, WebGL 2 logiciel SwiftShader à 826 × 462. Le témoin utilise les anciens lots à pleine capacité, les bâtiments sans leur contrôleur de zones et les intérieurs conservés après visite. La version optimisée utilise les lots compacts et les dix zones. Chaque profil parcourt les mêmes 19 vues du Centre, du musée, des écoles, de la gare, de la boutique, de l’aquarium, de la place de l’Horloge et des Jardins. L’état final correspond au retour au Centre avant expiration de la boutique.

| Mesure | Éco témoin | Éco optimisé | Standard témoin | Standard optimisé |
| --- | ---: | ---: | ---: | ---: |
| Géométries distinctes avant la première image | 163 | 149 | 166 | 152 |
| Attributs d’instances au montage, octets | 1 350 652 | 201 228 | 1 744 068 | 254 164 |
| Tampons géométriques au montage, Kio | 8 460 | 6 600 | 12 985 | 10 463 |
| Tampons au retour au Centre, Kio | 12 492 | 9 904 | 18 912 | 14 951 |
| Images au retour, équivalent RGBA en Kio | 36 974 | 32 622 | 136 735 | 119 327 |
| Construction de la scène, médiane en ms | 562 | 303 | 635 | 513 |

Les temps portent sur six constructions après un premier passage, modules déjà importés, hors rendu et décodage asynchrone. La charge du serveur de test partagé varie. Ces temps donnent un ordre de grandeur local. Les Kio sont tronqués. Les tampons incluent les attributs des instances. L’estimation des images additionne une fois les dimensions de chaque source multipliées par quatre, hors cibles du moteur, mipmaps, mémoire des programmes et caches du navigateur.

**38 vues sur 38** conservent les mêmes nombres de triangles et d’appels, sans erreur WebGL. Sur 26 paires de captures JPEG, 23 sont identiques octet pour octet. Dans chacune des trois autres paires en Standard, les différences de pixels décodés tiennent dans un bloc de 8 × 8 pixels. Un contrôle Ultra de la boutique après la visite du musée et le vol confirme la présence des enseignes, des couvertures et de la projection. L’image initiale affiche les noms avant le décodage des produits.

Un essai Node distinct reconstruit 16 148 éléments synthétiques dans 17 lots puis parcourt 400 poses. Les deux variantes soumettent 593 043 instances cumulées. Sur cinq répétitions après amorçage, la médiane des octets marqués à retransmettre passe de 39 997 736 à 35 205 860. L’encodage affine augmente le temps initial de construction de ces seuls lots de 21 à 42 ms. La décision de visibilité médiane passe de 0,83 à 0,52 ms par pose. Ce banc mesure le travail côté JavaScript.

## Ajouter un lieu

Pour le mobilier statique, appeler `add` avant `architecture.finish()`. Les formes sont regroupées par géométrie et matériau. Les cellules de 12 m incluent la taille réelle des travées et les ombres proches. Les lots commencent avec au plus 128 emplacements et grandissent par facteur 1,5 selon la population visible. Le moteur conserve leur capacité maximale pendant la visite. La représentation CPU garde 12 coefficients affines et trois composantes de couleur par instance. Pour un élément qui disparaît sous le plateau d’un Duel, fournir l’indice numérique du terrain via `mark`.

Pour un intérieur ou un objet coûteux, créer une zone au montage puis appeler la fonction renvoyée à chaque image, y compris quand la zone n’est plus visible.

```js
const display=stream.area(city,'vitrine',buildDisplay,{
  center:[x,y,z],radius:4,range:eco?32:48
});

// Après le choix du cadrage et avant stream.finish()
display(doorVisible,camera.position)?.draw(time,night);
```

Le constructeur `buildDisplay(root,jobs)` attache ses objets à `root` et renvoie ses commandes de rendu. Pour une zone accessible uniquement par un mode dédié, omettre les limites géométriques et appeler `display(open)`. La scène prépare les vues fixes avec `stage.ready(point)`. Les téléchargements locaux à attendre passent par `jobs.push(promise)`. Une zone libérée retire ses demandes de la file. Prévoir un premier dessin lisible et annuler le décodage lors de la fermeture via `onExhibitClose`. Les meshs et matériaux encore utilisés par la ville restent en vie. Marquer les autres ressources communes avec `userData.sharedCampaignResource=true` et confier leur libération finale à leur propriétaire.

Le chargement est local aux objets de scène. Les modules JavaScript importés statiquement restent chargés et la première création d’un lieu peut encore prendre du temps. Les rues, fondations, collisions, objectifs et points d’entrée restent disponibles pour le calcul de trajet. `stage.streaming()` donne l’état des zones, la réserve, les montages et les statistiques des lots d’architecture. La lecture de ce rapport parcourt les ressources. La réserver au diagnostic.

```sh
node --test --test-isolation=none test/star-streaming.test.js test/star-rendering.test.js test/campaign-resources.test.js
```
