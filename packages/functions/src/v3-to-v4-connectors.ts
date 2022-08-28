import * as fs from 'fs';
import {ConnectorsList} from './connectors';
import * as child_process from 'child_process';
import {DataConnector} from './connectors/base/base.connector';

class ConnectorGenerator {
  providerType = this.connector.provider.type;
  connectorType = this.connector.type;

  providerTitle = this.connector.provider.title;
  connectorTitle = this.connector.title;

  providerColor = this.connector.provider.color;
  connectorColor = this.connector.color;

  path = '../functions-v4/packages/connectors/';
  providerPath = `${this.path}${this.providerType}/src/`;
  connectorPath = `${this.providerPath}connectors/${this.connector.type}/`;

  constructor(private connector: DataConnector, private connectorName: string, private providerName: string) {}

  private createConnectorDirectory() {
    fs.mkdirSync(this.connectorPath, {recursive: true});
  }

  private createProviderPackage() {
    const packagePath = `${this.path}${this.providerType}/package.json`;
    if (fs.existsSync(packagePath)) {
      return;
    }

    const packageJson = JSON.parse(String(fs.readFileSync(`${this.path}mailchimp/package.json`)));
    packageJson.name = '@pma-functions/connectors-' + this.providerType;
    delete packageJson.dependencies['mailchimp-api-v3'];
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
  }

  generatePackageBoilerplate() {
    this.createConnectorDirectory();

    // Copy jest and tsconfig files
    fs.copyFileSync(`${this.path}base/jest.config.js`, `${this.path}${this.providerType}/jest.config.js`);
    fs.copyFileSync(`${this.path}base/tsconfig.json`, `${this.path}${this.providerType}/tsconfig.json`);

    this.createProviderPackage();
  }

  generatePackageIndex() {
    const indexFile = `${this.providerPath}index.ts`;
    let indexTs = fs.existsSync(indexFile)
      ? String(fs.readFileSync(indexFile))
      : "import {auth, database, firestore} from '@pma-functions/core/src/firebase';";
    if (!indexTs.includes(`export const ${this.providerType} = `)) {
      indexTs += `\nimport {${this.connectorName}Connector} from './connectors/${this.connectorType}/${this.connectorType}.connector';`;
      indexTs += `\n\nexport const ${this.connectorType} = new ${this.connectorName}Connector(database(), firestore(), auth()).exports();`;
      fs.writeFileSync(indexFile, indexTs);
    }
  }

  generateProviderAccount() {
    const accountFile = `${this.providerPath}${this.providerType}.account.ts`;
    if (!fs.existsSync(accountFile)) {
      fs.writeFileSync(
        accountFile,
        `
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface ${this.providerName}Account extends ProviderAccountDocument {
};`
      );
      console.warn('TODO: Add account fields', accountFile);
    }
  }

  generateProviderFile() {
    fs.mkdirSync(`${this.providerPath}provider`, {recursive: true});
    const providerFile = `${this.providerPath}provider/${this.providerType}.provider.ts`;
    if (fs.existsSync(providerFile)) {
      return;
    }
    fs.writeFileSync(
      providerFile,
      `
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {${this.providerName}Auth} from '../auth/${this.providerType}.auth';
import {${this.providerName}Account} from '../${this.providerType}.account';

export class ${this.providerName}Provider extends Provider<${this.providerName}Account> {
  type = '${this.providerType}';

  metadata = new Metadata(this.type, '${this.providerTitle}', new MetadataColor('${this.providerColor.base}', '${this.providerColor.contrast}'));
  auth = new ${this.providerName}Auth();
};`
    );

    // Provider tests
    fs.writeFileSync(
      `${this.providerPath}provider/${this.providerName}.provider.spec.ts`,
      `
import {${this.providerName}Provider} from './${this.providerType}.provider';

describe('${this.providerName} Provider', () => {
  let provider: ${this.providerName}Provider;

  beforeEach(() => {
    provider = new ${this.providerName}Provider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});`
    );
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

    fs.mkdirSync(configDir, {recursive: true});
    fs.writeFileSync(
      `${configDir}/${this.connectorType}.config.ts`,
      `
import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {${this.providerName}Account} from '../../../${this.providerType}.account';

export class ${this.connectorName}ConnectorConfig extends ConnectorConfig {
  ${mainKeys.length > 0 ? `mainKeys = ${JSON.stringify(mainKeys)};` : ''}
  ${this.connector.isCurrencySupported ? 'isCurrencySupported = true;' : ''}

  async config(account: ${this.providerName}Account) {
    // TODO: Add config
    /*
    ${this.connector.accountConfig.toString()}
    */
    return super.config(account);
  }

  ${
    newGetConfigNameFunction.includes('Must be null for connectors with no sub accounts')
      ? ''
      : newGetConfigNameFunction
  } 
}`
    );
  }

  generateConnectorSchema() {
    const schemaDir = `${this.providerPath}connectors/${this.connectorType}/schema`;
    fs.mkdirSync(schemaDir, {recursive: true});
    let schema = '{}';
    const currentSchemaFile = `src/utils/schema-maker/schema/${this.connectorType}.json`;
    if (fs.existsSync(currentSchemaFile)) {
      schema = String(fs.readFileSync(currentSchemaFile));
    }
    fs.writeFileSync(`${schemaDir}/schema.json`, schema);
  }

  generateConnectorReportSpec(type: string, className: string) {
    fs.writeFileSync(
      `${this.providerPath}connectors/${this.connectorType}/reports/${type}.report.spec.ts`,
      `
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {${this.providerName}Account} from '../../../${this.providerType}.account';
import {${this.connectorName}Connector} from '../${this.connectorType}.connector';
import {${className}, ${className}Config} from './${type}.report';

const moment = require('moment-timezone');

describe('${className}', () => {
  let report: ${className};
  let account: ${this.providerName}Account;
  let dateRange: DateRange;
  let config: ${className}Config;
  let data: any[];

  beforeEach(() => {
    report = new ${className}();
    account = {id: '123456'} as unknown as ${this.providerName}Account;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: '${type}'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // TODO: setup a mock response, spyOn the request or API method
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new ${this.connectorName}Connector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new ${className}(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});`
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

    const reportParams = [];
    if (isLifetimeReport) {
      const [travelKey, groupKeys, isOnlyLastDay] = this.connector.lifetimeReporting[type];
      reportParams.push(`snapshotDateColumn = '${this.connector.dateColumn}';`);
      reportParams.push(`dateColumns = ['${travelKey}'];`);
      reportParams.push(`groupKeys = ${JSON.stringify(groupKeys)};`);
      if (isOnlyLastDay) {
        reportParams.push('isOnlyLastDay = true;');
      }
    }

    if (type in this.connector.tablesJoin) {
      const joins = this.connector.tablesJoin[type]!;
      delete joins.extra;
      reportParams.push(`\njoins = ${JSON.stringify(joins)};`);
    }

    fs.writeFileSync(
      `${this.connectorPath}reports/${type}.report.ts`,
      `
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {${reportClass}} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {${this.providerName}Account} from '../../../${this.providerType}.account';

export type ${className}Config = ReportDataConfig;

export class ${className} extends ${reportClass}<${this.providerName}Account, ${className}Config> {
  type = '${type}';

  ${reportParams.join('\n  ')}

  async report(account: ${this.providerName}Account, dateRange: DateRange, config: ${className}Config) {
   // TODO
   return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: ${this.providerName}Account) {
    // TODO
    return [];
  }
}`
    );
    this.generateConnectorReportSpec(type, className);
  }

  generateConnectorReports() {
    const reportsDir = `${this.providerPath}connectors/${this.connectorType}/reports`;
    fs.mkdirSync(reportsDir, {recursive: true});
    const reports: {[key: string]: string} = {};
    for (const reportType of this.connector.reportTypes) {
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

    const connectorFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.ts`;
    fs.writeFileSync(
      connectorFile,
      `
import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {${this.providerName}Provider} from '../../provider/${this.providerType}.provider';
import {${this.connectorName}ConnectorConfig} from './config/${this.connectorType}.config';
import {${this.providerName}Account} from '../../${this.providerType}.account';
${Object.entries(reports)
  .map(([type, name]) => `import {${name}} from './reports/${type}.report';`)
  .join('\n')}

export class ${this.connectorName}Connector extends Connector<${this.providerName}Account> {
  type = '${this.connectorType}';

  provider = new ${this.providerName}Provider();
  metadata = new Metadata(this.type, '${this.connectorTitle}'${additionalMetadata});

  config = new ${this.connectorName}ConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    ${Object.entries(reports)
      .map(([_, name]) => `new ${name}()`)
      .join(',\n')}
  ];

  dataStudioConfig = ${JSON.stringify(this.connector.dataStudioConfig, null, 2)};

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}`
    );
  }

  generateConnectorTestFiles() {
    const connectorSpecFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.spec.ts`;
    fs.writeFileSync(
      connectorSpecFile,
      `
import {${this.connectorName}Connector} from './${this.connectorType}.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: ${this.connectorName}Connector};

describe('${this.connectorName} Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new ${this.connectorName}Connector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth
    );
  });

  testConnector(testEnvironment);
});`
    );
    const connectorOnlineSpecFile = `${this.providerPath}connectors/${this.connectorType}/${this.connectorType}.connector.online-spec.ts`;
    fs.writeFileSync(
      connectorOnlineSpecFile,
      `
import {${this.connectorName}Connector} from './${this.connectorType}.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('${this.connectorName} Connector', () => {
  const context: any = {
    connector: new ${this.connectorName}Connector(database(), firestore(), auth()),
    accountId: '${this.providerType}-', // TODO
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});`
    );
    console.warn('TODO: Add testing account', connectorOnlineSpecFile);
  }

  generateConnectorFiles(reports: {[key: string]: string}) {
    this.generateConnectorMainFile(reports);
    this.generateConnectorTestFiles();
  }

  pretifyGeneratedFiles() {
    child_process.execSync(`prettier --write ${this.providerPath}`);
  }
}

async function main(connectorType = 'criteo', connectorName = 'Criteo', providerName = 'Criteo') {
  const connector = ConnectorsList.find(c => c.type === connectorType)!;

  const generator = new ConnectorGenerator(connector, connectorName, providerName);

  // Provider related files
  generator.generatePackageBoilerplate();
  generator.generatePackageIndex();
  generator.generateProviderAccount();
  generator.generateProviderFile();

  // Connector related files
  generator.generateConnectorConfig();
  generator.generateConnectorSchema();
  const reports = generator.generateConnectorReports();
  generator.generateConnectorFiles(reports);

  generator.pretifyGeneratedFiles();
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
