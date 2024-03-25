const {exec} = require('child_process');
const fs = require('fs').promises; // Use fs promises for asynchronous operations
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

async function listWorkspace() {
  const {stdout} = await execPromise('npm ls -ws --json');
  return JSON.parse(stdout).dependencies;
}

function recursiveSubPackages(packageName, workspace, processed = new Set()) {
  const subPackages = [];
  if (processed.has(packageName)) {
    return subPackages;
  }
  processed.add(packageName);
  if (packageName.startsWith('@pma')) {
    subPackages.push(packageName);
  }
  if (packageName in workspace) {
    for (const dependency of Object.keys(workspace[packageName].dependencies)) {
      subPackages.push(...recursiveSubPackages(dependency, workspace, processed));
    }
  }
  return Array.from(new Set(subPackages));
}

async function getTestScripts() {
  const workspace = await listWorkspace();

  const templateFile = await fs.readFile(path.join(__dirname, 'github-actions-template.yml'), 'utf8');

  const packagePaths = {'@pma/shared': 'packages/shared'};
  for (const [name, data] of Object.entries(workspace)) {
    packagePaths[name] = 'packages/functions-v4/' + data.resolved.slice('file:../../'.length);
  }

  for (const name of Object.keys(workspace)) {
    const packageSubName = name.split('/')[1];
    const workingDirectory = packagePaths[name];

    for (const test of recursiveSubPackages(name, workspace)) {
      if (!(test in packagePaths)) {
        console.error(`Missing package named: ${test}`);
      }
    }

    const subPackages = recursiveSubPackages(name, workspace);
    const paths = subPackages.map(subPackage => packagePaths[subPackage]);
    const allDependencies = paths.map(p => `      - '${p}/**'`).join('\n');

    const otherPaths = Object.values(packagePaths).filter(p => !paths.includes(p));
    const removeOtherPackages = otherPaths.map(p => `          rm ${p}/package.json`);

    const VARS = {
      PACKAGE_NAME_CLEAN: name.replace('@', ''),
      PACKAGE_NAME: name,
      GITHUB_ACTIONS_FILE_PATH: `.github/workflows/v4-package-${packageSubName}.yml`,
      WORKING_DIRECTORY: workingDirectory,
      EXTRA_STEPS: '',
      ALL_DEPENDENCIES: allDependencies,
      RM_UNRELATED_PACKAGES: removeOtherPackages.join('\n'),
    };

    // Special case: npm install does not recursively install non-workspace local dependencies
    if (subPackages.includes('@pma/shared')) {
      VARS.EXTRA_STEPS += `
      - name: Install @pma/shared dependencies
        working-directory: packages/shared
        run: |
          rm -f package-lock.json
          npm install --legacy-peer-deps
      `;
    }

    if (name === '@pma-functions/templates') {
      VARS.EXTRA_STEPS += `
      - name: Download Chrome for puppeteer
        run: npx puppeteer browsers install chrome
      `;
    }

    let fileContent = templateFile;
    for (const [key, value] of Object.entries(VARS)) {
      fileContent = fileContent.replace(new RegExp(`${key}`, 'g'), value);
    }

    const outputPath = path.join(__dirname, '..', '..', '..', VARS.GITHUB_ACTIONS_FILE_PATH);
    await fs.writeFile(outputPath, fileContent);
  }
}

getTestScripts().then(() => {
});
