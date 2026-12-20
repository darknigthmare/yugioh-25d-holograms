// Static JSON attributes inside a lazy module work with both Node and Vite.
import names from './JapaneseCardNames.json' with { type: 'json' };
export default names;
