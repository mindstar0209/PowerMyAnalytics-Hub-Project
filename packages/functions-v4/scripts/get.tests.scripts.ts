/**
 * The script dynamically generates a list of test scripts to run,
 * dividing them into chunks that are then executed in parallel as part of the CI process (.github/workflow/v4.yml).
 *
 * In this script we get the lists of all the workspaces in the project using the npm ls -ws --json command.
 * Then we calculate the number of chunks by determining the length of the workspaces array (using subArrayLen)
 * and divides the workspaces into subarrays accordingly.
 * Each subarray represents a chunk of tests that can be run in parallel.
 *
 * @pma-functions/connectors-amazonmws is treated uniquely and is placed in the last chunk since its taking long time to run.
 */

const {exec} = require('child_process');
const fs = require('fs').promises; // Use fs promises for asynchronous operations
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
    try {
      await fs.access(packageJsonPath); // Asynchronously check if the file exists
      const data = await fs.readFile(packageJsonPath, 'utf8'); // Asynchronously read file content
      const packageJson = JSON.parse(data);

      if (packageJson.scripts && packageJson.scripts.test) {
        if (workspace === '@pma-functions/connectors-amazonmws' || numberOfChunks === 0) {
          testScripts[subArrayLen - 1].push(workspace);
        } else {
          const index = wIndex++ % numberOfChunks;
          testScripts[index % numberOfChunks].push(workspace);
        }
      }
    } catch (error) {
      // Handle the error if the file does not exist or any other errors
      console.error(`Error processing workspace ${workspace}:`, error);
    }
  }

  console.log(JSON.stringify(testScripts.filter(arr => arr.length > 0)));
}

getTestScripts().then(() => {});
