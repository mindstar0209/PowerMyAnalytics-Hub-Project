import * as fs from 'fs';
import {AccountsService} from '../services/accounts.service';
import {admin} from '../../firebase';
import {GoogleAnalyticsImportDocument} from '../../../shared/types/import';
import {ConnectorsList, importer} from '../connectors';
import {GoogleAccount} from '../connectors/google/google.oauth';
import {toShortISO} from '../../../shared/utils/date/date';
import {wait} from '../../../shared/utils/wait/wait';
import {subscriptionService, ZohoSubscriptionsService} from '../services/subscriptions/zoho.service';
import {GaImportsService} from '../services/ga-imports.service';
import DocumentReference = admin.firestore.DocumentReference;


// const cutoffDate = new Date('2020-08-22');
//
// const resetRange = {
//   start: cutoffDate,
//   end: new Date()
// };

const resetRange = {
  start: new Date('2020-08-01'),
  end: new Date('2020-08-31')
};

const DIMENSIONS = ['date', 'source', 'medium', 'campaign', 'adContent'];
const EXTRA_DIMENSIONS = {
  bing: ['keyword', 'adDestinationUrl'],
  facebook_ads: ['keyword']

}
const METRICS = ['impressions', 'adClicks', 'adCost'];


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

function getImportConfig(datum: any): [string, any] {
  switch (datum.data_source) {
    case 'facebook':
      return ['facebook_ads', {account: datum.provider.account_id}];
    case 'bing':
      return ['bing', {account: datum.provider.account_id}];
    default:
      throw new Error('Unknown provider');
  }
}

async function getGAImport(datum: any, organizationRef: DocumentReference, googleAccountRef: DocumentReference, providerAccountRef: DocumentReference): Promise<GoogleAnalyticsImportDocument> {
  const [connectorType, connectorConfig] = getImportConfig(datum);

  return {
    id: '',
    settings: {
      defaultSource: datum.ga.source,
      defaultMedium: datum.ga.medium,
      timeOffset: 660 // TODO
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
      profileId: '' // This is done in a later step
    },
    updatedAt: admin.firestore.Timestamp.now(),
    createdAt: admin.firestore.Timestamp.now(),
    migrationDetails: {
      subscriptionId: datum.subscription_id,
    }
  };
}

async function getProfileId(googleAccount: GoogleAccount, gaImport: GoogleAnalyticsImportDocument): Promise<string> {
  const token = await importer.provider.getTokenByData(googleAccount);
  const dataSources = await importer.gaDataSources(token, gaImport.ga.accountId, gaImport.ga.webPropertyId);
  const dataSource = dataSources.find(({id}) => id === gaImport.ga.dataSourceId);
  if (!dataSource) {
    throw new Error('Could not find data source on account');
  }
  if (dataSource.profiles.length === 0) {
    throw new Error('Data source does not have a profile attached');
  }
  return dataSource.profiles[0];
}

async function getImport(datum: any): Promise<[GoogleAccount, string, GoogleAnalyticsImportDocument]> {
  const [googleAccountRef, googleAccount, googleOrgId] = await getAccount('google-' + datum.ga.user_id);
  // @ts-ignore
  const [providerAccountRef, providerAccount, providerOrgId] = await getAccount(datum.data_source + '-' + datum.provider.user_id);

  console.log(providerAccountRef.path);

  if (googleOrgId !== providerOrgId) {
    console.log(googleOrgId, providerOrgId)
    throw new Error('Google and provider account does not belong to the same organization');
  }


  const organizationRef = googleAccount.organizations[0];
  const gaImport = await getGAImport(datum, organizationRef, googleAccountRef, providerAccountRef);

  gaImport.ga.profileId = await getProfileId(googleAccount, gaImport);
  delete (gaImport as any).id;

  const importId = 'v1-' + datum.subscription_id;

  const importRef = GaImportsService.importRef(importId);
  const dbImport = await importRef.get();
  if (!dbImport.exists) {
    await importRef.set(gaImport);
  }

  // console.log(providerAccount);
  // console.log(datum);
  // console.log({gaImport});

  return [googleAccount, importId, gaImport];
}

async function uploadCorrectionFile(googleAccount: GoogleAccount, gaImport: GoogleAnalyticsImportDocument, extraDimensions?: string[]) {
  const token = await importer.provider.getTokenByData(googleAccount);
  googleAccount.token = token;

  const dimensions = Object.assign([], DIMENSIONS) // Create local copy so we can push() onto it.
  const dataSlices: any[] = [];
  let tempData = await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS,[]);
  // dataSlices.push(tempData)
  throw new Error('---- Done');

  if (extraDimensions) {
    console.info('in loop extra dims', extraDimensions)
    for (const dim of extraDimensions) {
      dimensions.push(dim)
      console.info('-- before all dims', dimensions)
      tempData = await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS,[]);
      console.info('-- after all dims', dimensions)
      dataSlices.push(tempData)
    }
  }


  const viewData = [].concat(...dataSlices).reverse() // reverse so viewData[0] has the full set of dimensions.
  throw new Error('test')

  const newData = viewData.filter(datum => datum['ga:source'] !== 'google').map(datum => Object.assign(datum, {
    'ga:impressions': 0,
    'ga:adClicks': 0,
    'ga:adCost': 0,
    'ga:importBehavior': 'OVERWRITE'
  }));

  const title = `PowerMyAnalytics Data Reset File - ${toShortISO(resetRange.start)} - ${toShortISO(resetRange.end)}.csv`;

  const upload = await importer.uploadData(ConnectorsList[0], gaImport as any, resetRange, newData, token, title);
  while (true) {
    const status = await importer.asyncReportStatus(googleAccount, resetRange, gaImport as any, upload.id);
    if (!status) {
      await wait(2000);
    } else {
      break;
    }
  }
}

async function main() {
  const datum = JSON.parse(String(fs.readFileSync('src/tools/ga_migration_test_bing.json')));
  delete datum.ga.credentials;
  delete datum.provider.credentials;

  delete datum['imports_after_2020-05-31'];

  // Verify zoho subscription id
  const subscription = await (subscriptionService as ZohoSubscriptionsService).get(datum.subscription_id);
  console.log(subscription.status);
  /*
  // Some live subscriptions might show cancelled in Zoho
  if (!ZohoSubscriptionsService.isActive(subscription.status)) {
    throw new Error('Subscription status - ' + subscription.status);
  }
   */

  const [googleAccount, importId, gaImport] = await getImport(datum);

  console.log(gaImport.connector.type)

  const fileUploads: Promise<any>[] = [
    uploadCorrectionFile(googleAccount, gaImport),
    uploadCorrectionFile(googleAccount, gaImport, EXTRA_DIMENSIONS[gaImport.connector.type as 'facebook_ads' | 'bing'])
  ];
  await Promise.all(fileUploads);

  // Run import synchronously
  await importer.runSync(
    {
      query: undefined,
      startedRunning: false,
      time: 0,
      tracker: '',
      'type': 'google_analytics',
      'subType': 'imports',
      'collection': 'gaImports',
      'refId': importId,
      'dates': {
        'start': toShortISO(resetRange.start),
        'end': toShortISO(resetRange.end),
        'exclusive': false
      },
      'priority': false
    }, 1000)


  // Steps!
  // 0. Make timezone thing work
  // 3. cancel the subscription


}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1)
  });
