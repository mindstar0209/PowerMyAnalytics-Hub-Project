/**
 * This function runs the tests in the given encoded testScripts array.
 * The testScripts array is a stringified JSON array of objects.
 * for each workspacePath in the testScripts array, it runs the test script in the node_modules folder.
 *
 * limitation: currently we can't run the tests in parallel since the cleanup process of the tests.
 *
 * To run tests in parallel, the runTestsInParallel function should be used instead of the runTests function.
 * The subArrayLen (packages/functions-v4/scripts/get.tests.scripts.ts) should be adjusted to the number of desired chunks.
 */

const {exec} = require('child_process');
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

async function runTests(testScriptsSting: string[]) {
  const convertedString = Buffer.from(testScriptsSting[0], 'base64').toString('utf-8');
  const testScripts: any[] = JSON.parse(convertedString);
  const testScriptsCmd = 'npm run test';

  for (const workspacePath of testScripts) {
    const nodeModulesPath = path.join('node_modules', workspacePath);
    try {
      const {stdout, stderr} = await execPromise(`cd ${nodeModulesPath} && ${testScriptsCmd}`);
      console.log(nodeModulesPath);
      console.log(stdout);
      console.log(stderr);
    } catch (error) {
      console.log(nodeModulesPath);
      console.log('Error in test script: ');
      console.log(error);
      throw error;
    }
  }
}

async function runTestsInParallel(testScriptsSting: string[]) {
  const convertedString = Buffer.from(testScriptsSting[0], 'base64').toString('utf-8');
  const testScripts: any[] = JSON.parse(convertedString);

  const testPromises = testScripts.map(({path: workspacePath, script}) => {
    const nodeModulesPath = path.join('node_modules', workspacePath);
    return execPromise(`cd ${nodeModulesPath} && ${script}`)
      .then(({stdout, stderr}: any) => {
        console.log(nodeModulesPath);
        console.log(script);
        console.log(stdout);
        console.log(stderr);
      })
      .catch((error: any) => {
        console.log(nodeModulesPath);
        console.log('Error in test script: ', script);
        console.log(error);
        throw error;
      });
  });

  await Promise.all(testPromises);
}

runTests(process.argv.slice(2))
  .then(() => console.log('All tests completed.', new Date().toString()))
  .catch(() => process.exit(1));
