// Static JSON attributes inside a lazy module work with both Node and Vite.
import names from './JapaneseCardNames.json' with { type: 'json' };

// KONAMI's Japanese page for CID 21580 retains the Latin title.
// Keep the V22 index intact for its audit and separate community aliases.
export const aliases = { 68811206: ['偉大なる戦士タイラー', 'いだいなるせんしタイラー'] };
export default { ...names, 37301660: ['WINDS OF VICTORY'] };
