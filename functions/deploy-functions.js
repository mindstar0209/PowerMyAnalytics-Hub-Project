const functions = require('./lib/functions/src/index');
const execSync = require('child_process').execSync;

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

// const project = process.env.GCLOUD_PROJECT === "power-my-analytics" ? "production": "default";
const project = "production";
let functionNames = Object.keys(flatten(functions)).filter(n => n.indexOf('connectors.facebook.instagram.report') > -1);

functionNames = functionNames.sort((a, b) => a.startsWith('connectors') ? 1: -1);

console.log(functionNames.length, "Functions in total");


while (functionNames.length > 0) {
  const cmd = "firebase deploy -P " + project + " --only=" + functionNames.splice(0, 40).map(f => "functions:" + f).join(",");
  console.log(cmd);
  // execSync('npm run lint', {stdio: 'inherit'});
}


process.exit();
