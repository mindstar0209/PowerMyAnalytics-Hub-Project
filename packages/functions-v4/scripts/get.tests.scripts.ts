const {exec} = require('child_process');
const fs = require('fs');
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

async function listWorkspaces() {
  const {stdout} = await execPromise('npm ls -ws --json');
  return JSON.parse(stdout);
}

async function getTestScripts() {
  const workspaces = await listWorkspaces();
  const subArrayLen = Object.keys(workspaces.dependencies).length;
  const testScripts: any[][] = Array.from({length: subArrayLen}, () => []);
  // last one is kept for amazonmws tests
  const numberOfChunks = subArrayLen - 1;
  let wIndex = 0;

  for (const workspace of Object.keys(workspaces.dependencies)) {
    const packageJsonPath = path.join('node_modules', workspace, 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const data = fs.readFileSync(packageJsonPath, 'utf8');
      const packageJson = JSON.parse(data);

      if (packageJson.scripts && packageJson.scripts.test) {
        if (workspace === '@pma-functions/connectors-amazonmws') {
          testScripts[subArrayLen - 1].push({path: workspace, script: packageJson.scripts.test});
        } else {
          const index = wIndex++ % numberOfChunks;
          testScripts[index % numberOfChunks].push({path: workspace, script: packageJson.scripts.test});
        }
      }
    }
  }

  console.log(JSON.stringify(testScripts.filter(arr => arr.length > 0)));
}

getTestScripts().then(() => {});
