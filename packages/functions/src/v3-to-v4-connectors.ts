import * as fs from 'fs';
import {ConnectorsList} from './connectors';

async function main(connectorType = 'criteo', connectorName = 'Criteo', providerName = 'Criteo') {
  const connector = ConnectorsList.find(c => c.type === connectorType)!;
  const path = '../../../../functions-v4/packages/connectors/';

  // Create connector directory
  fs.mkdirSync(`${path}${connector.provider.type}/src/connectors/${connector.type}`, {recursive: true});

  // Copy jest and tsconfig files
  fs.copyFileSync(`${path}base/jest.config.js`, `${path}${connector.provider.type}jest.config.js`);
  fs.copyFileSync(`${path}base/tsconfig.json`, `${path}${connector.provider.type}tsconfig.json`);

  // Package
  const packageJson = JSON.parse(String(fs.readFileSync(`${path}mailchimp/package.json`)));
  packageJson.name = '@pma-functions/connectors-' + connector.provider.type;
  delete packageJson.dependencies['mailchimp-api-v3'];
  fs.writeFileSync(`${path}${connector.provider.type}/package.json`, JSON.stringify(packageJson, null, 2));

  // Provider index ts
  const indexFile = `${path}${connector.provider.type}/src/index.ts`;
  let indexTs = fs.existsSync(indexFile)
    ? String(fs.readFileSync(indexFile))
    : "import {auth, database, firestore} from '@pma-functions/core/src/firebase';";
  indexTs += `\nimport {${connectorName}Connector} from './connectors/${connector.type}/${connector.type}.connector';`;
  indexTs += `\n\nexport const ${connector.type} = new ${connectorName}Connector(database(), firestore(), auth()).exports();`;
  fs.writeFileSync(indexFile, indexTs);

  // Provider account
  const accountFile = `${path}${connector.provider.type}/src/${connector.provider.type}.account.ts`;
  if (!fs.existsSync(accountFile)) {
    fs.writeFileSync(
      accountFile,
      `
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface ${providerName}Account extends ProviderAccountDocument {
};`
    );
    console.warn('TODO: Add account fields', accountFile);
  }

  // Provider file
  const providerFile = `${path}${connector.provider.type}/src/${connector.provider.type}/${connector.provider.type}.provider.ts`;
  if (!fs.existsSync(providerFile)) {
    fs.writeFileSync(
      providerFile,
      `
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {${providerName}Auth} from '../auth/${connector.provider.type}.auth';
import {${providerName}Account} from '../${connector.provider.type}.account';

export class ${providerName}Provider extends Provider<${providerName}Account> {
  type = '${connector.provider.type}';

  metadata = new Metadata(this.type, '${connector.provider.title}', new MetadataColor('${connector.provider.color.base}', '${connector.provider.color.text}'));
  auth = new ${providerName}Auth();
};`
    );

    // Provider tests
    fs.writeFileSync(
      `${path}${connector.provider.type}/src/${connector.provider.type}/${connector.provider.type}.provider.spec.ts`,
      `
import {${providerName}Provider} from './${connector.provider.type}.provider';

describe('${providerName} Provider', () => {
  let provider: ${providerName}Provider;

  beforeEach(() => {
    provider = new ${providerName}Provider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});`
    );
  }

  // Connector
  //   const connectorFile = `${path}${connector.provider.type}/src/connectors/${connector.type}/${connector.type}.connector.ts`;
  //   fs.writeFileSync(connectorFile, `
  // import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
  // import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
  // import {DocumentSnapshot} from '@firebase/firestore-types';
  // import {FirebaseAuth} from '@firebase/auth-types';
  // import {FirebaseDatabase} from '@firebase/database-types';
  // import {MailchimpProvider} from '../../provider/mailchimp.provider';
  // import {MailchimpConnectorConfig} from './config/mailchimp.config';
  // import {MailchimpAccount} from '../../mailchimp.account';
  // import {MailchimpLandingPagesReport} from './reports/landing_pages.report';
  // import {MailchimpCampaignsReport} from './reports/campaigns.report';
  // import {MailchimpListsReport} from './reports/lists.report';
  // import {MailchimpUnsubscribesReport} from './reports/unsubscribes.report';
  // import {MailchimpAutomationsReport} from './reports/automations.report';
  // import {MailchimpAutomationEmailsReport} from './reports/automation_emails.report';
  // import {MailchimpListGrowthReport} from './reports/list_growth.report';
  // import {MailchimpCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
  //
  // export class MailchimpConnector extends Connector<MailchimpAccount> {
  //   type = 'mailchimp';
  //
  //   provider = new MailchimpProvider();
  //   metadata = new Metadata(this.type, 'Mailchimp Analytics');
  //
  //   config = new MailchimpConnectorConfig();
  //
  //   customSchema = require('./schema/schema.json');
  //
  //   tasker = null; // TODO
  //   // TODO
  //   tasksIncludeQuery = false;
  //   tasksManagementParallelCounter = 10;
  //
  //   reports = [
  //     new MailchimpCampaignsReport(),
  //     new MailchimpListsReport(),
  //     new MailchimpUnsubscribesReport(),
  //     new MailchimpAutomationsReport(),
  //     new MailchimpAutomationEmailsReport(),
  //     new MailchimpListGrowthReport(),
  //     new MailchimpCampaignsDimensionsReport(),
  //     new MailchimpLandingPagesReport(),
  //   ];
  //
  //   dataStudioConfig = {
  //     appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
  //     deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS¬294a6XgTFGYNbL8ZySurNqojE5IPWHI',
  //     templateId: 'b3903003-304b-4d24-aa3e-8aaa22c17920',
  //   };
  //
  //   constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
  //     super(database, firestore, auth);
  //     this.init();
  //   }
  // }`);
  const connectorSpecFile = `${path}${connector.provider.type}/src/connectors/${connector.type}/${connector.type}.connector.spec.ts`;
  fs.writeFileSync(
    connectorSpecFile,
    `
import {${connectorName}Connector} from './${connector.type}.connector';
import {testConnector} from '@pma-functions/connectors-base/src/connector/connector.extend-spec';
import {setupFirebaseTestEnvironment, TestEnvironmentContext} from '@pma-functions/core/src/firebase.extend-spec';

type TestEnvironment = TestEnvironmentContext & {connector: ${connectorName}Connector};

describe('${connectorName} Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment() as TestEnvironment;

  beforeEach(() => {
    testEnvironment.connector = new ${connectorName}Connector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth
    );
  });

  testConnector(testEnvironment);
});`
  );
  const connectorOnlineSpecFile = `${path}${connector.provider.type}/src/connectors/${connector.type}/${connector.type}.connector.online-spec.ts`;
  fs.writeFileSync(
    connectorOnlineSpecFile,
    `
import {${connectorName}Connector} from './${connector.type}.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('${connectorName} Connector', () => {
  const context: any = {
    connector: new ${connectorName}Connector(database(), firestore(), auth()),
    accountId: '${connector.provider.type}-TODO',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});`
  );
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
