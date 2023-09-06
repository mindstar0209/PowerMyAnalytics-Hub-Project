import * as fs from 'fs';
import {ConnectorsList} from './connectors';
import * as child_process from 'child_process';
import {DataConnector} from './connectors/base/base.connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

class ConnectorGenerator {
  providerType = this.connector.provider.type;
  connectorType = this.connector.type;

  providerTitle = this.connector.provider.title;
  connectorTitle = this.connector.title;

  providerColor = this.connector.provider.color;
  connectorColor = this.connector.color;

  path = '../functions-v4/packages/connectors/';
  providerAllFilesPath = `${this.path}${this.providerType}`;
  providerPath = `${this.path}${this.providerType}/src/`;
  connectorPath = `${this.providerPath}connectors/${this.connector.type}/`;

  secrets: any = {};

  constructor(private connector: DataConnector, private connectorName: string, private providerName: string) {}

  private functionBody(funcString: string, removeClosure = true) {
    let f = funcString.split('\n');
    if (removeClosure) {
      f = f.slice(1, -1);
    }
    return f
      .join('\n')
      .replace(/data_response_1\./g, '')
      .replace(/errors_1\./g, '')
      .replace(/\(0, node_fetch_1\.default\)/g, 'fetch');
  }

  private createConnectorDirectory() {
    fs.mkdirSync(this.connectorPath, {recursive: true});
  }

  private createProviderPackage() {
    const packagePath = `${this.path}${this.providerType}/package.json`;
    if (fs.existsSync(packagePath)) {
      return;
    }

    const packageJson = JSON.parse(String(fs.readFileSync(`${this.path}mailchimp/package.json`)));
    packageJson.name = `@pma-functions/connectors-${this.providerType}`;
    delete packageJson.dependencies['mailchimp-api-v3'];
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));

    // Update deployment package
    const deployPackagePath = '../functions-v4/packages/_deploy/package.json';
    const deployPackageJson = JSON.parse(String(fs.readFileSync(deployPackagePath)));
    deployPackageJson.dependencies[packageJson.name] = `file:../connectors/${this.providerType}`;
    fs.writeFileSync(deployPackagePath, JSON.stringify(deployPackageJson, null, 2));
  }

  generatePackageBoilerplate() {
    this.createConnectorDirectory();

    // Copy jest and tsconfig files
    fs.copyFileSync(`${this.path}base/jest.config.js`, `${this.path}${this.providerType}/jest.config.js`);
    fs.copyFileSync(`${this.path}base/tsconfig.json`, `${this.path}${this.providerType}/tsconfig.json`);

    this.createProviderPackage();
  }

  generatePackageIndex() {
    const isMultipleConnectors = this.connectorType.includes('_');

    const indexFile = `${this.providerPath}index.ts`;
    let indexTs = fs.existsSync(indexFile)
      ? String(fs.readFileSync(indexFile))
      : `import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
      import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
      import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
      import {${this.providerName}Auth} from './auth/${this.providerType}.auth';
      
      const providerAuth = new ${this.providerName}Auth();

      ${
        isMultipleConnectors
          ? `export const ${this.providerType}: Dictionary = {
              auth: providerAuth.exports(),
             };`
          : ``
      }
      `;

    const snakeToLowerCamelCase = this.connectorType.replace(/_./g, match => match[1].toUpperCase());
    const exportLines = `http: ${snakeToLowerCamelCase}Connector.exports(),
              scheduler: ${snakeToLowerCamelCase}ConnectorScheduler.exports(),`;

    if (!indexTs.includes(exportLines)) {
      indexTs += `
      import {${this.connectorName}Connector} from './connectors/${this.connectorType}/${
        this.connectorType
      }.connector'; // TODO move up to imports
      const ${snakeToLowerCamelCase}Connector = new ${this.connectorName}Connector(database(), firestore(), auth());
      const ${snakeToLowerCamelCase}ConnectorScheduler = new ConnectorScheduler(
        ${snakeToLowerCamelCase}Connector,
        database(),
        firestore(),
        storage()
      );
      
      ${
        isMultipleConnectors
          ? `${this.connectorType.replace(/_/g, '.')} = {
             ${exportLines}
           };`
          : `export const ${this.providerType}: Dictionary = {
              auth: providerAuth.exports(),
              
              ${exportLines}
           };`
      }
      `;

      fs.writeFileSync(indexFile, indexTs);
    }

    // Add to deploy import
    const indexPath = '../functions-v4/packages/_deploy/src/index.ts';
    let deployIndex = String(fs.readFileSync(indexPath));

    const functionsName = `${snakeToLowerCamelCase}ConnectorFunctions`;
    if (!deployIndex.includes(functionsName)) {
      const regex1 = /(export const connectors = {)([\s\S]*)(})/gm;
      const subst1 = `$1$2  ...${functionsName},\n$3`;
      deployIndex = deployIndex.replace(regex1, subst1);

      const regex2 = /(import \* as .*ConnectorFunctions from [\s\S]*@pma-functions\/connectors-.*)/gm;
      const subst2 = `$1\nimport * as ${functionsName} from '@pma-functions/connectors-${this.providerType}';`;
      deployIndex = deployIndex.replace(regex2, subst2);

      fs.writeFileSync(indexPath, deployIndex);
    }
  }

  copyTemplateFile(templateFile: string, targetFile: string, existsOk = false, variables: Record<string, string> = {}) {
    if (!existsOk && fs.existsSync(targetFile)) {
      return;
    }
    Object.assign(variables, {
      PROVIDER_NAME: this.providerName,
      PROVIDER_TYPE: this.providerType,
      PROVIDER_TITLE: this.providerTitle,
      CONNECTOR_NAME: this.connectorName,
      CONNECTOR_TYPE: this.connectorType,
      CONNECTOR_TITLE: this.connectorTitle,
    });

    // Create directory
    const dir = targetFile.split('/').slice(0, -1).join('/');
    fs.mkdirSync(dir, {recursive: true});

    let template = String(fs.readFileSync(`${this.path}base/template/${templateFile}`));
    for (const [key, value] of Object.entries(variables)) {
      if (key.startsWith('_') || key.endsWith('_')) {
        throw new Error(`Variable ${key} is not allowed to start or end with an underscore`);
      }

      const escapedValue = value.replace(/\$/g, '$$$$'); // https://stackoverflow.com/questions/38866071/javascript-replace-method-dollar-signs
      template = template.replace(new RegExp(`__${key}__`, 'g'), escapedValue);
    }
    if (template.includes('__')) {
      console.log(template);
      throw new Error(`Template ${templateFile} still contains variables`);
    }

    fs.writeFileSync(targetFile, template);
  }

  generateProviderAccount() {
    const accountFile = `${this.providerPath}${this.providerType}.account.ts`;
    this.copyTemplateFile('account.ts', accountFile);
  }

  generateAPIFile() {
    const requestMethods = [
      ((this.connector as any).request || '').toString(),
      ((this.connector as any).requestSync || '').toString(),
      ((this.connector.provider as any).request || '').toString(),
      ((this.connector.provider as any).requestSync || '').toString(),
    ];
    const REQUEST_METHODS = requestMethods.map(m => this.functionBody(m, false)).join('\n\n');

    const apiFile = `${this.providerPath}api/${this.providerType}.api.ts`;
    this.copyTemplateFile('api/api.ts', apiFile, false, {
      REQUEST_METHODS,
    });

    const apiSpecFile = `${this.providerPath}api/${this.providerType}.api.online-spec.ts`;
    this.copyTemplateFile('api/api.online-spec.ts', apiSpecFile);
  }

  generateAuthFile() {
    const authFile = `${this.providerPath}auth/${this.providerType}.auth.ts`;

    let configText = JSON.stringify(this.connector.provider.config);
    if ('clientSecret' in this.connector.provider.config) {
      const clientSecret = (this.connector.provider.config as any).clientSecret;
      const secretName = `${this.providerType.toUpperCase()}_CLIENT_SECRET`;
      configText = configText.replace(/"clientSecret":".*?"/, `"clientSecret": process.env.${secretName}!`);
      this.secrets[secretName] = clientSecret;
    }

    const authType = this.connector.provider.oAuthType;
    this.copyTemplateFile(`auth/${authType}.ts`, authFile, false, {
      PROVIDER_AUTH_CONFIG: configText,
      PROVIDER_AUTH_ACCOUNT_FUNCTION: this.functionBody(this.connector.provider.account.toString()),
      CREDENTIALS_INFO: JSON.stringify((this.connector.provider as any).credentialsInfo || ''),
    });

    const authSpecFile = `${this.providerPath}auth/${this.providerType}.auth.spec.ts`;
    this.copyTemplateFile('auth/auth.spec.ts', authSpecFile);
  }

  generateProviderFile() {
    const providerFile = `${this.providerPath}provider/${this.providerType}.provider.ts`;
    this.copyTemplateFile('provider/provider.ts', providerFile, false, {
      PROVIDER_COLOR: `new MetadataColor('${this.providerColor.base}', '${this.providerColor.contrast}')`,
    });
    const providerSpecFile = `${this.providerPath}provider/${this.providerType}.provider.spec.ts`;
    this.copyTemplateFile('provider/provider.spec.ts', providerSpecFile);
  }

  generateConnectorConstants() {
    const constantsFile = `${this.providerPath}connectors/${this.connectorType}/constants.ts`;
    if (!fs.existsSync(constantsFile)) {
      fs.writeFileSync(constantsFile, '');
    }
  }

  generateConnectorConfig() {
    const configDir = `${this.providerPath}connectors/${this.connectorType}/config`;
    const mainKeys = [];
    if (this.connector.configMainKey) {
      mainKeys.push(this.connector.configMainKey);
    }
    if (this.connector.configSecondaryKey) {
      mainKeys.push(this.connector.configSecondaryKey);
    }

    const getConfigNameFunction = this.connector.getConfigName.toString().split('\n');
    getConfigNameFunction[0] = `getName(account: ${this.providerName}Account, config: any) {\n// TODO\n`;
    const newGetConfigNameFunction = getConfigNameFunction.join('\n').replace('super.getConfigName', 'super.getName');

    this.copyTemplateFile('config/config.ts', `${configDir}/${this.connectorType}.config.ts`, false, {
      CONFIG_MAIN_KEYS: mainKeys.length > 0 ? `mainKeys = ${JSON.stringify(mainKeys)};` : '',
      CONFIG_FUNCTION: this.functionBody(this.connector.accountConfig.toString()),
      GET_CONFIG_NAME_FUNCTION: newGetConfigNameFunction.includes('Must be null for connectors with no sub accounts')
        ? ''
        : newGetConfigNameFunction,
    });
  }

  copyCustomSchema(schemaDir: string) {
    let schema = '[]';
    const currentSchemaFile = `src/utils/schema-maker/schema/${this.connectorType}.json`;
    if (fs.existsSync(currentSchemaFile)) {
      schema = String(fs.readFileSync(currentSchemaFile));
    }
    fs.writeFileSync(`${schemaDir}/schema.json`, schema);
  }

  generateConnectorSchema() {
    const schemaDir = `${this.providerPath}connectors/${this.connectorType}/schema`;
    fs.mkdirSync(schemaDir, {recursive: true});
    this.copyCustomSchema(schemaDir);

    const currentSchema = this.connector.schema.toString();
    if (currentSchema.includes('super.schema')) {
      this.copyTemplateFile('schema/schema.ts', `${schemaDir}/${this.connectorType}.schema.ts`, false, {
        SCHEMA_CUSTOMIZE_FUNCTION: this.functionBody(currentSchema),
      });
      this.copyTemplateFile('schema/schema.spec.ts', `${schemaDir}/${this.connectorType}.schema.spec.ts`);
    }
  }

  generateConnectorReportSpec(type: string, className: string) {
    this.copyTemplateFile(
      'report/report.spec.ts',
      `${this.providerPath}connectors/${this.connectorType}/reports/${type}.report.spec.ts`,
      false,
      {
        CLASS_NAME: className,
        REPORT_TYPE: type,
      }
    );
  }

  generateConnectorReport(type: string, className: string) {
    const isDateInvariant = this.connector.dateRangeInvariant.has(type);
    const isLifetimeReport = type in this.connector.lifetimeReporting;

    const reportClass = isLifetimeReport
      ? 'LifetimeConnectorReport'
      : isDateInvariant
      ? 'DateInvariantConnectorReport'
      : 'ConnectorReport';

    const reportParams = [
      "dataAvailabilityDescription = ''; // TODO remove if default",
      'dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default',
    ];
    if (isLifetimeReport) {
      const [travelKey, groupKeys, isOnlyLastDay] = this.connector.lifetimeReporting[type];
      reportParams.push(`snapshotDateColumn = '${this.connector.dateColumn}'; // TODO remove if default`);
      reportParams.push(`dateColumns = ['${travelKey}']; // TODO remove if default`);
      reportParams.push(`groupKeys = ${JSON.stringify(groupKeys)};`);
      if (isOnlyLastDay) {
        reportParams.push('isOnlyLastDay = true;');
      }
    } else {
      if (this.connector.dateColumn !== 'date') {
        reportParams.push(`dateColumns = ['${this.connector.dateColumn}'];`);
      }
    }

    if (type in this.connector.dateRangeSensitive) {
      reportParams.push(`\nmaxReportDays = ${this.connector.dateRangeSensitive[type]};`);
    }

    if (this.connector.dateRangeExclusive.has(type)) {
      reportParams.push(`\nisDateRangeExclusive = true;`);
    }

    if (type in this.connector.overrideQueryDays) {
      reportParams.push(`\ndefaultBackfillDays = ${this.connector.overrideQueryDays[type]};`);
    }

    const taskTimes = Object.entries((this.connector as unknown as Dictionary<number>).taskTimes)
      .filter(([key, val]) => val === null || val.has(type))
      .map(([key, val]) => Number(key));
    if (taskTimes.length !== 1 || taskTimes[0] !== 0) {
      reportParams.push(`\ntaskTimes = new Set(${JSON.stringify(taskTimes)});`);
    }

    if (type in this.connector.tablesJoin) {
      const joins = this.connector.tablesJoin[type]!;
      Object.values(joins).forEach((join: any) => {
        delete join.extra;
      });
      reportParams.push(`\njoins = ${JSON.stringify(joins)};`);
    }

    this.copyTemplateFile('report/report.ts', `${this.connectorPath}reports/${type}.report.ts`, false, {
      REPORT_CLASS: reportClass,
      REPORT_TYPE: type,
      REPORT_CLASS_NAME: className,
      REPORT_PARAMS: reportParams.join('\n'),
      REPORT_METHOD: this.functionBody(this.connector.reportData.toString()),
      QUERIES_METHOD: this.functionBody(this.connector.queries.toString()),
    });

    this.generateConnectorReportSpec(type, className);
  }

  generateConnectorReports() {
    const reportsDir = `${this.providerPath}connectors/${this.connectorType}/reports`;
    fs.mkdirSync(reportsDir, {recursive: true});
    const reports: {[key: string]: string} = {};

    const reportTypes = this.connector.tablesPriority;
    for (const reportType of this.connector.reportTypes) {
      if (!reportTypes.includes(reportType)) {
        reportTypes.push(reportType);
      }
    }

    for (const reportType of reportTypes) {
      const upperCamelCase = reportType.replace(/(?:^|[-_])(\w)/g, (_, c) => (c ? c.toUpperCase() : ''));
      const reportName = `${this.connectorName}${upperCamelCase}Report`;
      this.generateConnectorReport(reportType, reportName);
      reports[reportType] = reportName;
    }
    return reports;
  }

  generateConnectorMainFile(reports: {[key: string]: string}) {
    let additionalMetadata = '';
    if (
      this.connectorColor.base !== this.providerColor.base ||
      this.connectorColor.contrast !== this.providerColor.contrast
    ) {
      additionalMetadata += `, new MetadataColor('${this.connectorColor.base}', '${this.connectorColor.contrast}')`;
    }

    const isCustomSchema = this.connector.schema.toString().includes('super.schema');
    const connectorFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.ts`;
    this.copyTemplateFile('connector/connector.ts', connectorFile, false, {
      CONNECTOR_SCHEMA_IMPORT: isCustomSchema
        ? `import {__CONNECTOR_NAME__ConnectorSchema} from './schema/__CONNECTOR_TYPE__.schema';`
        : '',
      CONNECTOR_SCHEMA_CLASS: isCustomSchema ? 'schemaClass = __CONNECTOR_NAME__ConnectorSchema;' : '',
      CONNECTOR_SECRETS:
        Object.keys(this.secrets).length > 0 ? `secrets = ${JSON.stringify(Object.keys(this.secrets))}` : '',
      CONNECTOR_REPORTS_IMPORT: Object.entries(reports)
        .map(([type, name]) => `import {${name}} from './reports/${type}.report';`)
        .join('\n'),
      CONNECTOR_REPORTS: Object.entries(reports)
        .map(([_, name]) => `new ${name}()`)
        .join(',\n'),
      DATA_STUDIO_CONFIG: JSON.stringify(this.connector.dataStudioConfig, null, 2),
      ADDITIONAL_CONNECTOR_METADATA: additionalMetadata,
    });
  }

  generateConnectorTestFiles() {
    const connectorSpecFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.spec.ts`;
    this.copyTemplateFile('connector/connector.spec.ts', connectorSpecFile);

    const connectorOnlineSpecFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.online-spec.ts`;
    this.copyTemplateFile('connector/connector.online-spec.ts', connectorOnlineSpecFile);
  }

  generateConnectorFiles(reports: {[key: string]: string}) {
    this.generateConnectorMainFile(reports);
    this.generateConnectorTestFiles();
  }

  addSecretsToEnvironment() {
    const envPath = '../functions-v4/.env.local';
    let env = String(fs.readFileSync(envPath, 'utf8'));
    for (const [key, val] of Object.entries(this.secrets)) {
      env = env.replace(new RegExp(`^${key}=.+$`, 'm'), '').trim();
      env += `\n${key}=${val}\n`;
    }
    fs.writeFileSync(envPath, env);
  }

  prettifyGeneratedFiles() {
    // console.log('Installing dependencies...');
    // child_process.execSync('pwd', {cwd: '../functions-v4', stdio: 'inherit'});
    // child_process.execSync('npm i', {cwd: '../functions-v4', stdio: 'inherit'});
    console.log('Prettifying generated files...');
    child_process.execSync(`prettier --write ${this.providerPath}`);
  }

  trackGeneratedFiles() {
    // console.log('Installing dependencies...');
    // child_process.execSync('pwd', {cwd: '../functions-v4', stdio: 'inherit'});
    // child_process.execSync('npm i', {cwd: '../functions-v4', stdio: 'inherit'});
    console.log('Tracking generated files...');
    child_process.execSync(`git add ${this.providerAllFilesPath}`);
  }
}

async function main(
  connectorType = 'google_searchconsole',
  connectorName = 'GoogleSearchConsole',
  providerName = 'Google'
) {
  const connector = ConnectorsList.find(c => c.type === connectorType)!;

  const generator = new ConnectorGenerator(connector, connectorName, providerName);

  // Provider related files
  generator.generatePackageBoilerplate();
  generator.generatePackageIndex();
  generator.generateProviderAccount();
  generator.generateAuthFile();
  generator.generateAPIFile();
  generator.generateProviderFile();

  // Connector related files
  generator.generateConnectorConstants();
  generator.generateConnectorConfig();
  generator.generateConnectorSchema();
  const reports = generator.generateConnectorReports();
  generator.generateConnectorFiles(reports);

  generator.addSecretsToEnvironment();

  generator.prettifyGeneratedFiles();
  generator.trackGeneratedFiles();
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
