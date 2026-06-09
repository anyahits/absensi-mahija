const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: './global.css',
  // NativeWind builds its Tailwind command and then does `cliCommand.split(" ")`.
  // The default uses an ABSOLUTE path to the CLI; if the project path contains a
  // space (e.g. "Absensi Mahija") that split breaks the path apart and the CLI
  // never runs. A relative path is space-free and resolves from the project root
  // where Metro spawns it.
  cliCommand: 'node node_modules/tailwindcss/lib/cli.js',
});
