const fs = require('fs');
const PImage = require('pureimage');
const execSync = require('child_process').execSync;

const CODE_DIR = "code/";

// Compile code
execSync("tsc " + fs.readdirSync(CODE_DIR).filter(f => f.endsWith(".ts")).map(f => CODE_DIR + f).join(" ") + " -t ES3");
const jsFiles = fs.readdirSync(CODE_DIR).filter(f => f.endsWith(".js"));
const libSuffix = "_lib.js";
for (let file of jsFiles) {
  if (file.endsWith(libSuffix)) {
    const exports = file.replace(libSuffix, "");
    const content = String(fs.readFileSync(CODE_DIR + file));
    const newContent = `function import${exports}() {\n${content}\n\treturn ${exports};\n}`;
    fs.writeFileSync(CODE_DIR + file, newContent);
  }
}

const DIR = "upload/";

if (!fs.existsSync(DIR)) {
  fs.mkdirSync(DIR);
}

async function createLogo(type, colors) {
  const img = await PImage.decodePNGFromStream(fs.createReadStream("logo.png"));
  const ctx = img.getContext('2d');

  const h = 5;

  if (type.indexOf("instagram") > -1 && false) {
    const bbox = [0, img.height - h, img.width, h];
    const grad = ctx.createLinearGradient(...bbox);
    colors.forEach((color, i) => {
      grad.addColorStop(i / (colors.length - 1), color)
    });
    ctx.fillStyle = grad;
    ctx.fillRect(...bbox);
  } else {
    const w = img.width / colors.length;
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(i * w, img.height - h, w, h);
    });
  }

  return PImage.encodePNGToStream(img, fs.createWriteStream('../src/assets/images/connectors/' + type + '.png'));
}

function fixAppsScriptConfig(file, connector, templateId) {
  let configContent = {
    dataStudio: {
      description: 'Connect your ' + connector.title + ' data. Check the use report template option to create an instant demo dashboard and see the most popular metrics and dimensions for this data source. We are the agency preferred connector and known for our US-based, readily available customer service and phone support.',
      shortDescription: 'Connect your ' + connector.title + ' data with a few clicks.  Agency preferred connector.  Phone support available.',
    }
  };
  if (fs.existsSync(file)) {
    configContent = JSON.parse(fs.readFileSync(file))
  }
  configContent.dataStudio = Object.assign(configContent.dataStudio, {
    name: connector.title,
    logoUrl: 'https://hub.powermyanalytics.com/assets/images/connectors/' + connector.type + '.png',
    company: "Power My Analytics",
    companyUrl: "https://www.powermyanalytics.com",
    addonUrl: "https://hub.powermyanalytics.com/products/data-studio/" + connector.type,
    supportUrl: "https://www.powermyanalytics.com/support/",
    privacyPolicyUrl: "https://www.powermyanalytics.com/privacy/",
    termsOfServiceUrl: "https://www.powermyanalytics.com/terms/",
    authType: ["OAUTH2"],
    sources: [connector.type.toUpperCase()],
    feeType: ["FREE_TRIAL"],
    templates: {
      default: templateId
    }
  });
  configContent.dependencies = {
    libraries: [{
      userSymbol: "OAuth2",
      libraryId: "1B7FSrk5Zi6L1rSxxTDgDEUsPzlukDsi4KGuTMorsTQHhGBzBkMun4iDF",
      version: "24" // TODO check v35 instead, latest
    }]
  };
  configContent.urlFetchWhitelist = [
    "https://us-central1-pma-auth.cloudfunctions.net/",
    "https://us-central1-pma-auth-dev.cloudfunctions.net/",
    "https://us-central1-power-my-analytics.cloudfunctions.net/"
  ];

  fs.writeFileSync(file, JSON.stringify(configContent, null, 2))
}


async function main() {
// 0. List all connectors and apps script ids
  const connectors = require('../functions/lib/functions/src/connectors').ConnectorsList.filter(c => c.type === "facebook_instagram");

  for (let connector of connectors) {
    const CDIR = DIR + connector.type + "/";

    const studioConfig = connector.dataStudioConfig;
    const scriptId = studioConfig.appsScriptId;
    const templateId = studioConfig.templateId;

    console.log(connector.title, `https://script.google.com/a/powermyanalytics.com/d/${scriptId}/edit`);

    const colors = connector.color.iconColors || [connector.color.base];
    await createLogo(connector.type, colors);

    // // 1. Open new directory
    // if (fs.existsSync(CDIR)) {
    //   execSync("rmdir " + CDIR.replace(/\//g, "\\") + " /s /q");
    // }
    // fs.mkdirSync(CDIR);
    //
    // // 2. create .clasp.json
    // fs.writeFileSync(CDIR + ".clasp.json", JSON.stringify({scriptId}));
    //
    // // 3. clasp pull
    // execSync("clasp pull", {cwd: CDIR});
    //
    // // 4. auto generate appsscript.json / modify
    // const configFile = CDIR + "appsscript.json";
    // fixAppsScriptConfig(configFile, connector, templateId);
    //
    // // 5. copy all js files from code directory
    // for (let file of jsFiles) {
    //   fs.copyFileSync(CODE_DIR + file, CDIR + file);
    // }
    //
    // const CodeFile = CDIR + "Code.js";
    // const content = String(fs.readFileSync(CodeFile));
    // const header = 'connector || new DataConnectorIMP("' + connector.dataStudioType + '", "' + connector.provider.type + '")';
    // fs.writeFileSync(CodeFile, content.replace("REPLACE_THIS", header));
    //
    // // 6. clasp push
    // execSync("clasp push -f", {cwd: CDIR});
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
