/**
 * Unlinking - declares packages by relative paths
 * Linking - declares packages by workspace, makes typescript composite
 * */

const fs = require('fs');
const pathLib = require('path');
const {exec} = require('child_process');

const command = process.argv[2] ?? 'unlink';
if (command !== 'link' && command !== 'unlink') {
    throw new Error('Unknown command');
}

function linuxPath(p) {
    let lp = p.replaceAll('\\', '/');
    if (!lp.startsWith('.')) {
        lp = './' + lp;
    }
    return lp;
}

function readPackage(path) {
    const content = String(fs.readFileSync(pathLib.resolve(path, 'package.json')));
    return JSON.parse(content);
}


function link(path, packages) {
    console.log(path);

    // Delete compiled files
    // if (command === 'unlink' && fs.existsSync(path + '/lib')) {
    //   fs.rmSync(path + '/lib', {recursive: true});
    // }

    const _package = readPackage(path);
    const _tsconfig = JSON.parse(String(fs.readFileSync(path + '/tsconfig.json')));

    if (command === 'link') {
        _tsconfig.compilerOptions.composite = true;
        _tsconfig.references = [];
    } else {
        delete _tsconfig.compilerOptions.composite;
        delete _tsconfig.references;
    }

    for (const type of ['dependencies', 'devDependencies']) {
        for (const d of Object.keys(_package[type] || {})) {
            if (d in packages) {
                console.log('--' + d);
                const rel = linuxPath(pathLib.relative(path, packages[d]));
                if (command === 'link') {
                    _package[type][d] = 'workspace:*';
                    _tsconfig.references.push({path: rel});
                } else {
                    _package[type][d] = 'file:' + rel;
                }
            }
        }
    }

    fs.writeFileSync(path + '/tsconfig.json', JSON.stringify(_tsconfig, null, 2));
    fs.writeFileSync(path + '/package.json', JSON.stringify(_package, null, 2) + '\n');
}

console.log(command === 'link' ? 'Linking Dependencies' : 'Unlinking Dependencies');


exec('yarn workspaces list', (error, stdout, stderr) => {
    console.log('--------------------');

    const workspaces = new Set(stdout.split('\n').slice(1, -2).map(l => l.split(' ')[2]));
    workspaces.delete('packages/sheets');
    workspaces.delete('packages/website');
    const globalWorkspaces = [...workspaces].map(w => pathLib.resolve('../../', w));
    const packages = {};
    for (const workspace of globalWorkspaces) {
        const {name} = readPackage(workspace);
        packages[name] = workspace;
    }

    for (const workspace of globalWorkspaces) {
        link(workspace, packages);
    }

    // Create deployment config
    const _tsconfig = {
        'extends': './tsconfig.base.json',
        'compilerOptions': {'paths': {}},
        'include': [
            'src/**/*',
            'src/**/*.json'
        ],
        'exclude': [
            '**/package.json',
            '**/*.spec.ts',
            '**/*.online-spec.ts',
            '**/*.extend-online-spec.ts',
            '**/node_modules'
        ]
    };


    for (const [_package, _path] of Object.entries(packages)) {
        const rel = pathLib.relative('.', _path);
        if (rel !== '' && _package !== '@pma/functions' && !_package.startsWith( '@pma-functions/connectors')) {
            _tsconfig.compilerOptions.paths[_package] = [linuxPath(pathLib.join(rel, 'src/index.ts'))];
            _tsconfig.compilerOptions.paths[_package + '/*'] = [linuxPath(pathLib.join(rel, '*'))];

            _tsconfig.include.push(linuxPath(pathLib.join(rel, '**/*')));
            _tsconfig.include.push(linuxPath(pathLib.join(rel, '**/*.json')));

            _tsconfig.exclude.push(linuxPath(pathLib.join(rel, 'package.json')));
            _tsconfig.exclude.push(linuxPath(pathLib.join(rel, '**/*.spec.ts')));
            _tsconfig.exclude.push(linuxPath(pathLib.join(rel, '**/*.extend-spec.ts')));
        }
    }

    fs.writeFileSync('tsconfig.json', JSON.stringify(_tsconfig, null, 2));

    console.log('--------------------');
});

