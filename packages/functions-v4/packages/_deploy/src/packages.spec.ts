import {promises as fs} from 'fs';

const {exec} = require('child_process');
const util = require('util');
const path = require('path');

const execPromise = util.promisify(exec);

async function listWorkspaces() {
  const {stdout} = await execPromise('cd ../../ && npm ls -ws --json');
  return JSON.parse(stdout);
}

describe('Packages', () => {
  let workspaces: any;
  let packages: any[];

  beforeAll(async () => {
    workspaces = await listWorkspaces();
    packages = [];

    for (const workspace of Object.values(workspaces.dependencies) as any[]) {
      const packagePath = path.join(
        '..',
        '..',
        '..',
        '..',
        'packages',
        'functions-v4',
        workspace.resolved.slice('file:../../'.length)
      );
      const packageJsonPath = path.join(packagePath, 'package.json');

      const data = String(await fs.readFile(packageJsonPath, 'utf8'));
      packages.push({packagePath, json: JSON.parse(data)});
    }
  });

  // If any package targets a non-exact package using ^ or ~ in the package.json, the test will fail
  it('should not have any packages with ^ or ~ in package.json', async () => {
    for (const {json} of packages) {
      for (const type of ['dependencies', 'devDependencies']) {
        if (json[type]) {
          for (const version of Object.values(json[type]) as string[]) {
            expect(version).not.toMatch(/^[\^~]/);
          }
        }
      }
    }
  });

  // Do not allow multiple packages to target the same dependency with different versions
  // (makes sure update-dependencies runs on all packages)
  it('should not have multiple packages targeting the same dependency with different versions', async () => {
    const dependencies: {[key: string]: string} = {};
    for (const {packagePath, json} of packages) {
      for (const type of ['dependencies', 'devDependencies']) {
        if (json[type]) {
          for (const [dependency, version] of Object.entries(json[type]) as [string, string][]) {
            let resolvedVersion = version;
            if (version.startsWith('file:')) {
              // Make sure local dependencies point to the same places
              const relativePath = version.slice('file:'.length);
              resolvedVersion = path.resolve(path.join(packagePath, relativePath));
            }
            if (!dependencies[dependency]) {
              dependencies[dependency] = resolvedVersion;
            }
            if (dependencies[dependency] !== resolvedVersion) {
              console.log(`Multiple packages target the same dependency with different versions: ${dependency}`);
            }
            expect(dependencies[dependency]).toEqual(resolvedVersion);
          }
        }
      }
    }
  });

  // TODO: add a test that if a package is mentioned in package json, it is indeed used in the src
  // TODO: add a test that if a package is used in the src, it is mentioned in the package json
});
