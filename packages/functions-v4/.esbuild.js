const path = require('path');
const builtinModules = require('builtin-modules');

const args = new Set(process.argv);

// let makeAllPackagesExternalPlugin = {
//     name: 'make-all-packages-external',
//     setup(build) {
//         let filter = /^[^.\/]|^\.[^.\/]|^\.\.[^\/]/ // Must not start with "/" or "./" or "../"
//         build.onResolve({ filter }, args => ({ path: args.path, external: true }))
//     },
// }

require('esbuild')
    .build({
        entryPoints: [
            path.resolve(__dirname, 'packages/_deploy/src/index.ts'),
            path.resolve(__dirname, 'packages/_deploy/src/playground.ts'),
        ],
        outdir: 'lib',
        bundle: true,
        sourcemap: "inline",
        watch: args.has('--watch'),
        // minify: true,
        target: 'node16',
        format: 'cjs',
        external: [

            // Builtin node modules
            ...builtinModules,
            /^.*/,
            // Failing packages
            'uuid', // Failing due to missing `crypto`
            'puppeteer', // Requires external download of Chrome. super slow :(
            // Firebase modules
            'firebase-admin',
            'firebase-functions',
            'node-fetch', // Uses browser build instead of server :(
            'express', // using 'require_streams'
            'express-async-errors'
        ]
    })
    .catch(() => process.exit(1));
