// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([expoConfig, { ignores: ['dist/*', '.expo/*'] },
  // One-off generators run with Node by hand: Node's globals exist there, and cheerio (pages.mjs) is installed only when it is run.
  { files: ['scripts/*.mjs'], languageOptions: { globals: { Buffer: 'readonly', process: 'readonly', console: 'readonly' } }, rules: { 'import/no-unresolved': 'off' } },
  { files: ['jest.setup.js'], languageOptions: { globals: { jest: 'readonly' } } }]);
