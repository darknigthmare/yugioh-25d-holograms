import { STARTER_CARDS } from '../cards.js';
import { valleys } from './StarValley.js';
import { getMission } from './SoloCampaign.js';

// The invitation is a rematch against a visiting opponent from the first
// campaign. Each has a local list of 40 cards. Their Field Spell starts in
// the Deck and follows the ordinary draw, activation and replacement rules.
const magicians=['46986414','70781052','97590747','66602787','15025844','71625222','38033121','41392891','40640057'];
const ocean=['68638985','43793530','81823360','15025844','32452818','41392891','97590747','64428736','48305365'];
const quarry=['81823360','13039848','49791927','48305365','32452818','66602787','64428736','41392891','28279543'];
const plains=['91152256','48305365','05053103','14898066','32452818','49791927','44287299','06368038','64428736'];
const canopy=['54652250','64428736','05053103','32452818','49791927','14898066','40640057','91152256','13039848'];
const peaks=['89631139','74677422','28279543','88819587','97590747','41392891','13039848','15025844','48305365'];
// The host numbers refer to the public opponent roles in the city, so
// the visiting duellist keeps the same name and outfit in both places.
const lineups=[
  [4,magicians,'Yami soutient les Magiciens et les Démons. Avant d’attaquer, vérifiez l’ATK de La Jinn.'],
  [2,ocean,'Un monstre EAU ne gagne pas forcément de points avec Umi. Examinez le Type du Crapaud Slime et celui de Giga Gagagigo.'],
  [9,quarry,'Terre Dévastée renforce le Soldat de Pierre Géant et Mégalobroyeur X. Un monstre posé peut cacher une DEF très élevée.'],
  [0,plains,'Sogen s’applique aux deux camps. Gardez une place libre pour un Guerrier ou une Bête-Guerrier.'],
  [3,canopy,'Sous Forêt, les Bêtes et les Insectes se renforcent. L’Insecte Mangeur d’Hommes peut aussi détruire un monstre en se retournant.'],
  [5,peaks,'Montagne augmente la force des Dragons. Ne laissez pas votre adversaire réunir deux Sacrifices sans réponse.']
];
const catalogue=new Map(STARTER_CARDS.map(c=>[c.id,c]));
function opponent(field,cards){
  const trio=[field,...cards,'44095762','04206964','12580477'];
  return Object.freeze([...trio.flatMap(id=>[id,id,id]),'83764718']);
}
export function invitations(hosts){
  return valleys.map((valley,i)=>{
    const [host,cards,opponentPlan]=lineups[i];
    const role=getMission(hosts[host].id);
    const rival=Object.freeze({
      opponentName:role.opponentName, opponentPlan,opponentExtraDeck:Object.freeze([]),
      opponentDeck:opponent(valley.id,cards)
    });
    return Object.freeze({id:'valley-'+valley.id,index:hosts.length+i,valley,host,
      title:'Arène · '+valley.title,x:valley.x,z:valley.z,stand:valley.stand,opponent:rival,
      brief:'Ton sceau m’a guidé jusqu’ici. Mon Deck contient trois exemplaires de la carte « '+valley.title+' ». À toi de retourner son effet à ton avantage.',
      after:'Le sceau du Terrain brille sur le gant. Une nouvelle victoire figure dans le carnet des Duels de la Vallée.'});
  });
}

export function visitingDeck(v){
  return {mainDeck:v.opponent.opponentDeck.map(id=>({...catalogue.get(id)})),extraDeck:[],sideDeck:[]};
}
