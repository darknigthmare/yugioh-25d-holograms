# Suivre les duels et mesurer la couverture

Dans la préparation de partie, ouvrez **Couverture du jeu · règles, cartes et modèles 3D**. Chaque ligne affiche un nombre vérifié, le total de la catégorie et leur rapport. Le relevé porte sur les fichiers du jeu. Les mises à jour du catalogue peuvent modifier les dénominateurs.

## Relevé du 14 décembre 2026

| Mesure | Réalisé / total | Taux | Périmètre |
| --- | ---: | ---: | --- |
| Liste TCG Advanced | 231 / 231 | 100 % | Lignes de la liste du 21 septembre 2026 dont les limites de copies sont cohérentes avec les passcodes embarqués |
| Terrains en 3D | 339 / 339 | 100 % | Illustration de référence et géométrie dédiée |
| Terrains avec un effet exercé | 339 / 339 | 100 % | Au moins un scénario natif réussi par Terrain |
| Scénarios de Terrain | 406 / 406 | 100 % | Interactions précises du banc d’essai WASM |
| Types avec silhouettes distinctes | 26 / 26 | 100 % | Catalogue libre, avec 25 Types présents en TCG |
| Monstres avec modèle individuel | 34 / 9 374 | 0,36 % | Catalogue libre hors Jetons. Les 9 340 autres utilisent une silhouette partagée |
| Jetons avec modèle | 240 / 240 | 100 % | Codes de Jetons du catalogue de modèles, volumes parfois partagés |
| Jetons avec illustration de référence | 143 / 240 | 59,58 % | Fichiers locaux associés aux profils |
| Avatars avec modèle | 192 / 192 | 100 % | Sélection de personnages intégrée au projet |
| Cartes avec image locale dédiée | 406 / 14 355 | 2,83 % | Chemin d’image de carte résolu vers un fichier précis du projet |
| Nouveaux effets de zone dans les trois vues | 8 / 8 | 100 % | Mêmes huit événements publics en Compacte, Arène et Vue Réelle |
| Motifs sonores de cette version | 32 / 32 | 100 % | Signaux stéréo non muets et différents avec OfflineAudioContext |

Le catalogue TCG contient 13 847 références, dont 13 726 admissibles dans un Deck selon les limites de copies. Ce profil utilise les [données de format](../../src/core/tcg/TcgAdvancedBanlistData.js) arrêtées au 8 octobre 2026. Les dates de parution, la liste de restrictions et le périmètre de la base sont propres à ce relevé. Le Duel libre propose 14 355 références.

**Ce qui reste à mesurer.** L’ensemble des combinaisons de cartes, décisions d’arbitrage et conditions d’activation n’a pas de dénominateur vérifié. Les scénarios natifs contrôlent un sous-ensemble. La projection contrôlée de 339 fonds avec des repères simulés ne mesure pas leur ressemblance avec une illustration. Les chiffres des modèles mesurent la construction en 3D. Ils ne certifient pas une fidélité visuelle intégrale, une animation fidèle sous chaque angle, ni l’existence d’un modèle unique par avatar ou Jeton. Ces catégories se recoupent et ne sont pas additionnées en un pourcentage global.

## Commandes en duel

- La partie centrale de l’en-tête indique le numéro du tour et la phase. La flèche pointe vers le joueur actif. Le nombre de cartes en main est public.
- Les barres de LP ont pour repère 8 000. Au-dessus, elles deviennent vertes et le total numérique reste exact. Les coûts et soins sont distingués des dégâts. Les LP perdus ne descendent jamais sous zéro.
- Ouvrez **LP et lancers** dans le Journal pour retrouver les 24 derniers changements et résultats publics. Les dés et pièces gardent leur ordre. Une relance a sa propre entrée. Les effets qui changent une valeur sans lancer de nouveau le dé ne créent pas un second lancer. Les deux choix de Pierre-Feuille-Ciseaux apparaissent ensemble.
- Dans **Options**, les curseurs **Musique** et **Effets** s’enregistrent séparément. Le bouton **Son** coupe l’ensemble et préserve les niveaux choisis. Si le navigateur refuse le stockage, les réglages durent jusqu’au rechargement.
- En Match, le score évolue dès le résultat. Pendant le Side Deck, le bandeau précise le prochain joueur et l’enjeu de la manche. Il fonctionne aussi sans chronomètre.

## Règles et présentation

Les dégâts létaux et les pertes simultanées conservent les totaux signés du moteur, avec zéro comme minimum affiché. Après un mélange du Deck ou de l’Extra Deck, les identifiants des cartes cachées sont renouvelés. Les cartes Pendule qui restent visibles dans l’Extra Deck conservent leur identité.

L’IA dispose de sept réponses défensives ciblées en fonction de la fenêtre proposée et du Maillon adverse. Elle peut utiliser Floraison de Cendres, Beauté Fantôme, Maître des Crânes, Force de Miroir, Cylindre Magique, Annulation d’Attaque et Kuriboh. Elle choisit de nouveau après une égalité à Pierre-Feuille-Ciseaux. Les choix de coûts sont précisés pour Final Light, Wall of Revealing Light, Cosmic Tree Irmistil, Mixeroid et Mythical Institution.

Le ciblage, sa suppression, l’équipement, l’ajout ou le retrait de compteurs, le bannissement public et les deux formes d’annulation ont des effets visuels distincts. La Vue Réelle crée les effets à partir de positions publiques. La présentation réduite conserve les résultats textuels. Un effet annulé depuis la main ne désigne aucun emplacement privé.

Douze nouvelles silhouettes originales sont partagées par 2 746 entrées du catalogue libre, dont 2 632 admissibles en TCG. Les familles concernées sont Tonnerre, Pyro, Psychique, Illusion, Cyberse, Machine, Zombie, Bête-Guerrier, Dinosaure, Wyrm, Bête Divine et Dieu Créateur. Les modèles individuels restent prioritaires. Les mesures WebGL en rendu logiciel ne préjugent pas des performances sur téléphone physique.

## Reproduire le relevé

Le [script de mesure](../../scripts/audit-duel-progress.mjs) vérifie le [relevé livré au menu](../../src/ui/DuelProgressSnapshot.json). Après une modification du catalogue, utilisez `npm run audit:progress -- --write` puis vérifiez les changements. La commande sans argument ne modifie aucun fichier. Les tests navigateur demandent Python, Playwright et Chromium.

```sh
npm run audit:progress
npm run audit:security
npm run check
node scripts/audit-native-field-projection.mjs > /tmp/duel-projection.json
node --input-type=module -e "import {auditNativeFieldRuntime as run} from './scripts/audit-native-field-runtime.mjs'; console.log((await run()).summary)"
for cas in hud chain cost zones trigger
do
  python3 -B scripts/audit-board-duel-events.py "$cas" --dist dist --output "/tmp/duel-$cas"
done
python3 -B scripts/audit-match-resume.py --dist dist --output /tmp/duel-match
python3 -B scripts/audit-board-direct.py --sweep --dist dist --output /tmp/duel-direct
```

Les [tests des résultats](../../tests/native-public-results.test.mjs), [réponses défensives](../../tests/native-defensive-responses.test.mjs), [sons](../../test/duel-sound-cues.test.js), [effets 3D](../../test/real-duel-board-effects.test.js) et [silhouettes](../../test/hologram-creature-variants.test.js) indiquent les situations couvertes.
