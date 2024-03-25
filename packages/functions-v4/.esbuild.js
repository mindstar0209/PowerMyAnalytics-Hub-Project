const path = require('path');
const builtinModules = require('builtin-modules');
const textReplace = require('esbuild-plugin-text-replace');
const fs = require('fs').promises;
const {existsSync} = require('fs');
const args = new Set(process.argv);

// let makeAllPackagesExternalPlugin = {
//     name: 'make-all-packages-external',
//     setup(build) {
//         let filter = /^[^.\/]|^\.[^.\/]|^\.\.[^\/]/ // Must not start with "/" or "./" or "../"
//         build.onResolve({ filter }, args => ({ path: args.path, external: true }))
//     },
// }

function myPlugin() {
  return {
    name: 'my-plugin',

    setup(build) {
      const options = build.initialOptions;
      options.write = true;

      build.onLoad({filter: /.*.js$/}, async args => {
        let contents = await fs.readFile(args.path);
        if (contents.includes('uuid/v4')) {
          const replaced = String(contents).replace(/require\(["']uuid\/v4["']\)/g, 'require("uuid").v4'); // Fix old uuid dependencies
          contents = Buffer.from(replaced);
        }

        return {
          contents: contents,
          loader: 'js',
        };
      });
    },
  };
}

const entryPoints = [
  path.resolve(__dirname, 'packages/_deploy/src/index.ts'),
  path.resolve(__dirname, 'packages/_deploy/src/playground.ts'),
].filter(f => existsSync(f));

require('esbuild')
  .build({
    entryPoints,
    outdir: 'lib',
    bundle: true,
    sourcemap: true,
    watch: args.has('--watch'),
    logLevel: 'error',
    // minify: true,
    target: 'node18',
    platform: 'node',
    format: 'cjs',
    external: [
      // Builtin node modules
      ...builtinModules,
      /^.*/,
      // Failing packages
      'uuid', // Failing due to missing `crypto`
      'tunnel-ssh',
      'puppeteer', // Requires external download of Chrome. super slow :(
      // Firebase modules
      'firebase-admin',
      'firebase-functions',
      '@firebase/functions',
      'node-fetch', // Uses browser build instead of server :(
      'express', // using 'require_streams'
      'express-async-errors',
      '@slack/web-api', // https://github.com/form-data/form-data/issues/485
      'axios', // Uses browser build instead of server :(
    ],
    define: {
      window: '{}',
    },
    // logOverride: {
    //   'direct-eval': 'off'
    // },
    plugins: [myPlugin()],
  })
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
