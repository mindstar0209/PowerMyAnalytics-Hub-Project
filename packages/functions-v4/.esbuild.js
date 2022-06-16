const path = require('path');
const builtinModules = require('builtin-modules');

const args = new Set(process.argv);

require('esbuild').build({
    entryPoints: [
        path.resolve(__dirname, 'packages/_deploy/src/index.ts'),
        path.resolve(__dirname, 'packages/_deploy/src/playground.ts')
    ],
    outdir: 'lib',
    bundle: true,
    sourcemap: true,
    watch: args.has('--watch'),
    // minify: true,
    target: 'node14',
    format: 'cjs',
    external: [
        // Builtin node modules
        ...builtinModules,
        /^node:.*/,
        // Failing packages
        'uuid', // Failing due to missing `crypto`
        'puppeteer', // Requires external download of Chrome. super slow :(
        // Firebase modules
        'firebase-admin',
        'firebase-functions'
    ]
}).catch(() => process.exit(1));