/**
 * Instructions for the choosing player. Only identifiers documented by the
 * bundled constant.lua, processor.cpp, operations.cpp and scripts are translated.
 * No prompt text grants permission to act or identifies a hidden card.
 */
const SELECTIONS = new Map([
  [500, 'Choisissez les cartes à Sacrifier.'],
  [501, 'Choisissez les cartes à défausser.'],
  [502, 'Choisissez les cartes à détruire.'],
  [503, 'Choisissez les cartes à bannir.'],
  [504, 'Choisissez les cartes à envoyer au Cimetière.'],
  [505, 'Choisissez les cartes à renvoyer à la main.'],
  [506, 'Choisissez les cartes à ajouter à la main.'],
  [507, 'Choisissez les cartes à remettre dans le Deck.'],
  [508, 'Choisissez le monstre à Invoquer Normalement.'],
  [509, 'Choisissez les monstres à Invoquer Spécialement.'],
  [510, 'Choisissez les cartes à Poser.'],
  [511, 'Choisissez les Matériels Fusion.'],
  [512, 'Choisissez les Matériels Synchro.'],
  [513, 'Choisissez les Matériels Xyz.'],
  [514, 'Choisissez les cartes face recto.'],
  [515, 'Choisissez les cartes face verso.'],
  [516, 'Choisissez les monstres en Position d’Attaque.'],
  [517, 'Choisissez les monstres en Position de Défense.'],
  [518, 'Choisissez la carte pour l’équipement.'],
  [519, 'Choisissez les Matériels Xyz à détacher.'],
  [520, 'Choisissez les cartes dont le contrôle va changer.'],
  [521, 'Choisissez les cartes à utiliser pour remplacer la destruction.'],
  [522, 'Choisissez les monstres en Position d’Attaque face recto.'],
  [523, 'Choisissez les monstres en Position de Défense face recto.'],
  [524, 'Choisissez les monstres en Position d’Attaque face verso.'],
  [525, 'Choisissez les monstres en Position de Défense face verso.'],
  [526, 'Choisissez les cartes à montrer.'],
  [527, 'Choisissez les cartes à placer sur le Terrain.'],
  [528, 'Choisissez les monstres dont la position va changer.'],
  [529, 'Choisissez parmi vos cartes.'],
  [530, 'Choisissez parmi les cartes adverses.'],
  [531, 'Choisissez les monstres à Sacrifier.'],
  [532, 'Choisissez le monstre dont vous détachez des Matériels Xyz.'],
  [533, 'Choisissez les Matériels Lien.'],
  // The core's UniqueDestroy step keeps the selected card on the field.
  [534, 'Choisissez la carte à conserver sur le Terrain.'],
  [549, 'Choisissez la cible de l’attaque.'],
  [550, 'Choisissez un effet.'],
  [551, 'Choisissez les cibles de l’effet.'],
  [552, 'Annoncez pile ou face avant le lancer.'],
  [553, 'Annoncez le résultat du dé.'],
  [554, 'Déclarez un type de carte.'],
  [555, 'Choisissez une option.'],
  [556, 'Choisissez l’effet à résoudre.'],
  [560, 'Faites votre sélection.'],
  [561, 'Choisissez une position de combat.'],
  [562, 'Déclarez un Attribut.'],
  [563, 'Déclarez un Type de monstre.'],
  [564, 'Annoncez un nom de carte.'],
  [565, 'Annoncez un nombre.'],
  [566, 'Choisissez l’effet à activer.'],
  [567, 'Annoncez un Niveau ou un Rang.'],
  [568, 'Choisissez la carte à résoudre.'],
  [569, 'Choisissez une zone.'],
  [570, 'Choisissez les zones à condamner.'],
  [571, 'Choisissez la zone de destination.'],
  [572, 'Choisissez la carte pour les compteurs.'],
  [575, 'Choisissez la carte dont il faut annuler l’effet.'],
  [576, 'Choisissez la carte pour l’effet lié à l’ATK ou la DEF.'],
  [577, 'Choisissez les cartes auxquelles appliquer l’effet.'],
  [578, 'Choisissez les cartes à attacher comme Matériels Xyz.'],
  [579, 'Choisissez les cartes à renvoyer au Cimetière.']
]);

// System IDs may have different meanings depending on the message family.
const QUESTIONS = new Map([
  [0, 'Activer cet effet ?'],
  [30, 'Rejouer l’attaque et choisir de nouveau sa cible ? Sinon, cette attaque prend fin.'],
  [31, 'Effectuer une attaque directe ?'],
  [32, 'Effectuer une seconde Battle Phase ?'],
  [65, 'Choisir les Matériels Fusion à la place de l’adversaire ?'],
  [90, 'Procéder sans Sacrifice ?'],
  [94, 'Appliquer cet effet supplémentaire à l’activation ?'],
  [95, 'Activer cet effet ?'],
  [96, 'Appliquer cet effet de remplacement ?'],
  [97, 'Placer cette carte dans une Zone Magie/Piège à la place ?'],
  [98, 'Utiliser un effet pour remplacer le coût ?'],
  [210, 'Ajouter une deuxième carte de nom différent à la main ?'],
  [218, 'Utiliser cet effet à la place du paiement des LP ?'],
  [219, 'Utiliser cet effet au lieu de détacher les Matériels Xyz ?'],
  [220, 'Utiliser cet effet au lieu de retirer les compteurs ?'],
  [221, 'Activer cet effet déclencheur ?']
]);

const OPTIONS = new Map([
  [33113958 * 2 ** 20 + 3, 'Transférer un Matériel entre deux Monstres Xyz'],
  [1, 'PROCÉDURE NORMALE'], [10, 'RETIRER LES COMPTEURS'], [11, 'PAYER LES LP'],
  [12, 'DÉTACHER LES MATÉRIELS XYZ'], [60, 'FACE'], [61, 'PILE'],
  [70, 'MONSTRE'], [71, 'MAGIE'], [72, 'PIÈGE'], [80, 'BATTLE PHASE'], [81, 'END PHASE'],
  [573, 'AJOUTER À LA MAIN'], [1056, 'FUSION'], [1057, 'RITUEL'], [1063, 'SYNCHRO'],
  [1073, 'XYZ'], [1074, 'PENDULE'], [1152, 'INVOQUER SPÉCIALEMENT'], [1213, 'OUI'], [1214, 'NON']
]);

// These four scripts use SelectOption (1213 / 1214) to ask a public question
// during resolution. Translate just these known Stringids, without turning
// arbitrary numeric hints into card lookups or reading private metadata.
const OPTION_QUESTIONS = new Map([
  [31, QUESTIONS.get(31)], [94, QUESTIONS.get(94)],
  [59344077 * 2 ** 20, 'Défausser une Magie pour annuler cet effet ?'],
  [22047978 * 2 ** 20, 'Révéler un monstre en main pour annuler cet effet ?'],
  [41224658 * 2 ** 20 + 1, 'Révéler un monstre en main pour annuler cet effet ?'],
  [5037726 * 2 ** 20, 'Révéler un Piège en main pour annuler cet effet ?']
]);

// Card-specific HINT_SELECTMSG values are scoped by the actual operation.
// The same string can otherwise be an activation description, an option or
// an unrelated hint. Only the known public instructions are translated.
const PAY_LP = 'Choisissez combien de LP payer.';
const FINAL_LIGHT = 17956906 * 2 ** 20;
const TAKE_MATERIAL = 'Choisissez un Matériel Xyz d’un monstre adverse.';
const AS_TUNER = 'Choisissez le Matériel à traiter comme Syntoniseur.';
const CARD_HINTS = new Map([
  [67196946 * 2 ** 20 + 1, 'Choisissez le monstre dont le Niveau va diminuer.'],
  [10275411 * 2 ** 20, TAKE_MATERIAL],
  [47660516 * 2 ** 20, TAKE_MATERIAL],
  [19310321 * 2 ** 20 + 1, 'Choisissez un Monstre Xyz sans Matériel.'],
  [19310321 * 2 ** 20 + 2, SELECTIONS.get(578)],
  [21915012 * 2 ** 20 + 5, AS_TUNER],
  [9839115 * 2 ** 20 + 1, AS_TUNER],
  [39261576 * 2 ** 20 + 1, 'Choisissez un monstre utilisé comme Matériel Fusion.'],
  [720147 * 2 ** 20, SELECTIONS.get(578)],
  [81816475 * 2 ** 20 + 1, 'Choisissez un Monstre Xyz.'],
  [81816475 * 2 ** 20 + 2, 'Choisissez le Matériel Xyz à transférer.'],
  [59479050 * 2 ** 20 + 1, 'Choisissez le Matériel Xyz à attacher.'],
  [59479050 * 2 ** 20 + 3, 'Choisissez la carte à placer au-dessus du Deck.'],
  [72859417 * 2 ** 20 + 2, 'Choisissez le monstre qui recevra les Matériels Xyz.'],
  [72859417 * 2 ** 20 + 3, 'Choisissez le monstre à attacher comme Matériel Xyz.'],
  [98918572 * 2 ** 20 + 1, 'Choisissez le monstre qui recevra le Matériel Xyz.'],
  [98918572 * 2 ** 20 + 2, 'Choisissez le monstre à attacher comme Matériel Xyz.']
]);
const NUMBER_HINTS = new Map([
  [17078030 * 2 ** 20, 'Choisissez combien de LP payer. Les monstres adverses dont l’ATK ne dépasse pas ce montant ne pourront pas attaquer.'],
  [FINAL_LIGHT, 'Payez 1 000 LP par monstre « Valkyrie » de nom différent à cibler dans votre Cimetière.'],
  [74139959 * 2 ** 20 + 1, 'Choisissez combien de LP payer pour augmenter l’ATK de ce monstre du même montant.'],
  [94599451 * 2 ** 20 + 1, 'Choisissez le nombre de Compteurs Magie à retirer. Le monstre à ajouter à la main devra être de ce Niveau.'],
  [71340250 * 2 ** 20 + 2, 'Choisissez le Niveau du Monstre Fusion « roid ». Bannissez ce nombre de Machines du Cimetière, Mixeroid inclus.'],
  [67196946 * 2 ** 20, PAY_LP],
  [21454943 * 2 ** 20 + 1, PAY_LP],
  [84389640 * 2 ** 20 + 1, PAY_LP]
]);

// Final Light sends the number of targets, then charges 1000 LP for
// each. The displayed amount must never become the native option index.
export function nativeNumberLabel(value, hint) {
  if (numericId(hint) !== FINAL_LIGHT) return String(value);
  const count = BigInt(value);
  return `${count} ${count === 1n ? 'monstre' : 'monstres'} · ${count} 000 LP`;
}

function numericId(value) {
  if (typeof value !== 'bigint' && typeof value !== 'number') return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id >= 0 ? id : null;
}

export function nativeSelectionHint(id, kind) {
  const key = numericId(id);
  if (SELECTIONS.has(key)) return SELECTIONS.get(key);
  if (kind === 'SELECT_CARD') return CARD_HINTS.get(key);
  if (kind === 'ANNOUNCE_NUMBER') return NUMBER_HINTS.get(key);
  if (kind === 'SELECT_OPTION') return OPTION_QUESTIONS.get(key);
  return undefined;
}

export function nativeSystemQuestion(id) {
  return QUESTIONS.get(numericId(id));
}

export function nativeSystemOption(id) {
  return OPTIONS.get(numericId(id));
}
