import { defineConfig } from 'vite';
import { cp } from 'node:fs/promises';
import { resolve } from 'node:path';

// Older source assets stay in the checkout for archival tests. Publish only
// the game data, fonts, supplied branding and the reference image collections.
const releasePaths = [
  'native', 'fonts', 'artwork', 'cards', 'environments/field-art', 'sealed/marque-fr.webp',
  'audio/sfx/banish-absorption.wav',
  'places/battle-city',
  'places/runners',
  ...['cards', 'commemorative', 'duel-cards', 'duel-cropped', 'duel-small', 'generators',
    'reference', 'reviewed', 'game-references', 'small', 'README.md'].map(name => 'tokens/' + name)
];

export default defineConfig({
  build: { copyPublicDir: false },
  plugins: [{
    name: 'supplied-assets',
    apply: 'build',
    async writeBundle({dir}) {
      for (const name of releasePaths) {
        await cp(resolve('public', name), resolve(dir, name), { recursive: true });
      }
    }
  }]
});
