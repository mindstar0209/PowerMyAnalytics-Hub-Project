import * as fs from 'fs';
import {AccountsService} from '../services/accounts.service';
import {admin} from '../../firebase';
import DocumentReference = admin.firestore.DocumentReference;

async function getAccount(id: string) {
  const accountRef = AccountsService.accountRef(id);
  const accountSnapshot = await accountRef.get();
  if (!accountSnapshot.exists) {
    throw new Error('Account not Found - ' + id);
  }
  const account: any = accountSnapshot.data();

  const organizationRef = account.organizations[0];
  if (!organizationRef) {
    throw new Error('Google Account not matched to organization');
  }

  return [accountRef, account, organizationRef.id];
}

function getImportConfig(datum: any) {
  switch (datum.data_source) {
    case 'facebook':
      return ['facebook_ads', {account: datum.provider.account_id}];
    default:
      throw new Error('Unknown provider');
  }
}

async function getGAImport(datum: any, organizationRef: DocumentReference, googleAccountRef: DocumentReference, providerAccountRef: DocumentReference) {
  const [connectorType, connectorConfig] = getImportConfig(datum);

  return {
    settings: {
      defaultSource: datum.ga.source,
      defaultMedium: 'cpc', // TODO
      timeOffset: 660
    },
    organization: organizationRef,
    account: googleAccountRef,
    connector: {
      config: connectorConfig,
      type: connectorType,
      accountId: providerAccountRef.id
    },
    ga: {
      accountId: datum.ga.account_id,
      dataSourceId: datum.ga.data_source_id,
      webPropertyId: datum.ga.property_id,
      profileId: '97897338' // TODO
    },
    updatedAt: new Date(),
    createdAt: new Date(),
    migrationDetails: {
      subscriptionId: datum.subscription_id,
    }
  };
}

async function processDatum(datum: any) {
  const [googleAccountRef, googleAccount, googleOrgId] = await getAccount('google-' + datum.ga.user_id);
  const [providerAccountRef, providerAccount, providerOrgId] = await getAccount(datum.data_source + '-' + datum.provider.user_id);

  if (googleOrgId !== providerOrgId) {
    throw new Error('Google and provider account does not belong to the same organization');
  }


  const organizationRef = googleAccount.organizations[0];
  const gaImport = await getGAImport(datum, organizationRef, googleAccountRef, providerAccountRef);


  console.log(providerAccount)
  console.log(datum);
  console.log({gaImport});
}

async function main() {
  const datum = JSON.parse(String(fs.readFileSync('src/tools/ga_migration_example.json')));
  delete datum.ga.credentials;

  delete datum['imports_after_2020-05-31'];

  datum.provider.credentials = JSON.parse(datum.provider.credentials);

  await processDatum(datum)

  // await importer.run(
  //   {
  //     'collection': 'gaImports',
  //     'dates': {
  //       'start': '2020-06-14',
  //       'end': '2020-06-14',
  //       'exclusive': false
  //     },
  //     'priority': false,
  //     // "refId" : "qpiEFXbvZuVEYUMoPSkF",
  //     'refId': 'YtOX4rwidK31PHbGU2Ts',
  //     // "refId" : "H8OOUxp3SFBMdYMZExnT",
  //     // "refId" : "XlgAQW7V6QV8hlaOIkDv", // GIM - Amit's
  //     // "refId" : "7viqZtmY1ZsTSQiSijrV", // GIM - Steve's
  //     'subType': 'imports',
  //     'taskId': '0cey-google_analytics-imports-99914b932bd37a50b983c5e7c90ae93b-e27ec9428b76a53776ed67de3630943a',
  //     'time': 1588272252422,
  //     'tracker': 'google_analytics/imports/5d0dd5aa-be04-4830-8236-4993c50bfbc7',
  //     'type': 'google_analytics',
  //     'waitTime': 1000
  //   }
  // )
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
