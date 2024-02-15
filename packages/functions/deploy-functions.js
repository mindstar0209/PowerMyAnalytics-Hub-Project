const functions = require('./lib/functions/src/index');
const { execSync } = require('child_process');

function flatten(obj) {
  const newObj = {};
  Object.keys(obj).forEach(k => {
    if (typeof obj[k] === "function") {
      newObj[k] = obj[k];
    } else {
      const flattenChild = flatten(obj[k]);
      Object.keys(flattenChild).forEach(k2 => {
        newObj[k + "." + k2] = flattenChild[k2];
      });
    }
  });

  return newObj;
}

let functionNames = Object.keys(flatten(functions)).filter(n => n.indexOf('subscription') > -1/* || n.indexOf('organ') > -1(*/);
// let functionNames = Object.keys(flatten(functions)).filter(n => n.indexOf('report') > -1 || n.indexOf('schema') > -1);

functionNames = functionNames.sort((a, b) => a.startsWith('connectors') ? 1 : -1);

console.log(functionNames.length, "Functions in total");

while (functionNames.length > 0) {
  const cmd = "firebase deploy --only=\"" + functionNames.splice(0, 30).map(f => "functions:" + f).join(",") + "\"";
  console.log(cmd);
  // execSync(cmd, {stdio: 'inherit'});
}


process.exit();


