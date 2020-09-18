import * as fs from 'fs';
import {AccountsService} from '../services/accounts.service';
import {admin} from '../../firebase';
import {GoogleAnalyticsImportDocument} from '../../../shared/types/import';
import {ConnectorsList, importer} from '../connectors';
import {GoogleAccount} from '../connectors/google/google.oauth';
import {toShortISO} from '../../../shared/utils/date/date';
import {wait} from '../../../shared/utils/wait/wait';
import {subscriptionService, ZohoSubscriptionsService} from '../services/subscriptions/zoho.service';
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
const BING_EXTRA_DIMENSIONS = ['keyword', 'adDestinationUrl'];
const FACEBOOK_EXTRA_DIMENSIONS = ['keyword'];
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

async function getImport(datum: any): Promise<[GoogleAccount, GoogleAnalyticsImportDocument]> {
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


  // console.log(providerAccount);
  // console.log(datum);
  // console.log({gaImport});

  return [googleAccount, gaImport];
}

async function uploadCorrectionFile(googleAccount: GoogleAccount, gaImport: GoogleAnalyticsImportDocument, extraDimensions?: string[]) {
  const token = await importer.provider.getTokenByData(googleAccount);
  googleAccount.token = token;

  const dimensions = Object.assign([], DIMENSIONS) // Create local copy so we can push() onto it.
  const dataSlices: any[] = [];
  dataSlices.push(await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS));
  if (extraDimensions) {
    for (const dim of Object.values(extraDimensions)) {
      dimensions.push(dim)
      dataSlices.push(await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS));
    }
  }

  const viewData = [].concat(...dataSlices).reverse() // reverse so viewData[0] has the full set of dimensions.

  const newData = viewData.filter(datum => datum['ga:source'] !== 'google').map(datum => Object.assign(datum, {
    'ga:impressions': 0,
    'ga:adClicks': 0,
    'ga:adCost': 0,
    'ga:importBehavior': 'OVERWRITE'
  }));

  const title = `PowerMyAnalytics Data Reset File - ${toShortISO(resetRange.start)} - ${toShortISO(resetRange.end)}.csv`;

  if ('id' in gaImport) {
    delete (gaImport as any).id;
  }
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
  const datum = JSON.parse(String(fs.readFileSync('src/tools/ga_migration_tambourine_bing.json')));
  delete datum.ga.credentials;
  delete datum.provider.credentials;

  delete datum['imports_after_2020-05-31'];

  // Verify zoho subscription id
  const subscription = await (subscriptionService as ZohoSubscriptionsService).get(datum.subscription_id);
  console.log(subscription.status);
  if (!ZohoSubscriptionsService.isActive(subscription.status)) {
    throw new Error('Subscription status - ' + subscription.status);
  }

  const [googleAccount, gaImport] = await getImport(datum);

  console.log(gaImport.connector.type)

  const fileUploads: Promise<any>[] = [uploadCorrectionFile(googleAccount, gaImport)];
  if (gaImport.connector.type === 'bing') {
    // Bing requires to override the correction file!
    fileUploads.push(uploadCorrectionFile(googleAccount, gaImport, BING_EXTRA_DIMENSIONS));
  } else if (gaImport.connector.type === 'facebook_ads') {
    fileUploads.push(uploadCorrectionFile(googleAccount, gaImport, FACEBOOK_EXTRA_DIMENSIONS));
  }

  await Promise.all(fileUploads);

  // Steps!
  // -1. validate that uploaded file actually reset data for Steve
  // 0. Make timezone thing work
  // 1. add import to organization if not already added (check check migrationDetails subscriptionId)
  // 2. run import task like below (TODO sync)
  // 3. cancel the subscription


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
