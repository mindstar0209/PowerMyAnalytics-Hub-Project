const functions = require('./lib/functions/src/index');
const execSync = require('child_process').execSync;

const fs = require('fs');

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
// let functionNames = Object.keys(flatten(functions)).filter(n => n.indexOf('subscription') > -1 || n.indexOf('organ') > -1);
let functionNames = Object.keys(flatten(functions)).filter(n=>n.indexOf('instagram') > -1 && n.indexOf('template') > -1);

functionNames = functionNames.sort((a, b) => a.startsWith('connectors') ? 1 : -1);

console.log(functionNames.length, "Functions in total");

const configFilePath = "../firebase.json";

// Update hosting rewrites
const firebaseJson = JSON.parse(String(fs.readFileSync(configFilePath)));
const rewrites = firebaseJson.hosting.rewrites;

for (const f of functionNames) {
  if (f.includes("connectors") || f.includes("http")) {
    const cf = f.replace(/\./g, '-');

    if (!rewrites.find(r => r.function === cf)) {
      rewrites.unshift({
        source: "/api/" + cf,
        function: cf
      })
    }
  }
}

fs.writeFileSync(configFilePath, JSON.stringify(firebaseJson, null, 2));


while (functionNames.length > 0) {
  const cmd = "firebase deploy -P " + project + " --only=" + functionNames.splice(0, 40).map(f => "functions:" + f).join(",");
  console.log(cmd);
  // execSync('npm run lint', {stdio: 'inherit'});
}


process.exit();
