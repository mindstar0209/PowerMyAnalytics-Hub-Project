const {exec} = require('child_process');
const path = require('path');
const util = require('util');

const execPromise = util.promisify(exec);

async function runTests(testScriptsSting: string[]) {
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
