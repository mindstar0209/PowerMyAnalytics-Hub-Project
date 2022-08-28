import {admin} from './firebase';
import {GoogleAnalyticsImportDocument} from '../../shared/types/import';
import {GoogleAccount} from './connectors/google/google.oauth';
import {toShortISO} from '../../shared/utils/date/date';
import {wait} from '../../shared/utils/wait/wait';
import {GaImportsService} from './services/ga-imports.service';
import {ConnectorsList, importer} from './connectors';
import {accountsService} from './services';
import DocumentReference = admin.firestore.DocumentReference;

// const cutoffDate = new Date('2020-08-22');
//
// const resetRange = {
//   start: cutoffDate,
//   end: new Date()
// };

let resetRange = {
  start: new Date('2020-09-01'),
  end: new Date(),
};

const V3DIMENSIONS = {
  bing: ['date', 'sourceMedium', 'campaign', 'adContent', 'keyword', 'adMatchedQuery', 'adDestinationUrl'],
  facebook_ads: ['date', 'sourceMedium', 'campaign', 'adContent', 'keyword', 'adDestinationUrl'],
};

const DIMENSIONS = ['date', 'source', 'medium', 'campaign', 'adContent'];
/* @ts-ignore */
const EXTRA_DIMENSIONS = {
  bing: ['keyword', 'adDestinationUrl'],
  facebook_ads: ['keyword'],
};
const METRICS = ['impressions', 'adClicks', 'adCost'];

/* @ts-ignore */
async function getAccount(id: string) {
  const accountRef = accountsService.accountRef(id);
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

/* @ts-ignore */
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

/* @ts-ignore */
async function getGAImport(
  datum: any,
  organizationRef: DocumentReference,
  googleAccountRef: DocumentReference,
  providerAccountRef: DocumentReference
): Promise<GoogleAnalyticsImportDocument> {
  const [connectorType, connectorConfig] = getImportConfig(datum);

  return {
    id: '',
    settings: {
      defaultSource: datum.ga.source,
      defaultMedium: datum.ga.medium,
      timeOffset: 660, // TODO
    },
    organization: organizationRef as any,
    account: googleAccountRef as any,
    connector: {
      config: connectorConfig,
      type: connectorType,
      accountId: providerAccountRef.id,
      filter: null,
    },
    ga: {
      accountId: datum.ga.account_id,
      dataSourceId: datum.ga.data_source_id,
      webPropertyId: datum.ga.property_id,
      profileId: '', // This is done in a later step
    },
    updatedAt: admin.firestore.Timestamp.now() as any,
    createdAt: admin.firestore.Timestamp.now() as any,
    migrationDetails: {
      subscriptionId: datum.subscription_id,
    },
  };
}

/* @ts-ignore */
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

/* @ts-ignore */
async function getImport(datum: any): Promise<[GoogleAccount, string, GoogleAnalyticsImportDocument]> {
  const [googleAccountRef, googleAccount, googleOrgId] = await getAccount('google-' + datum.ga.user_id);
  // @ts-ignore
  const [providerAccountRef, providerAccount, providerOrgId] = await getAccount(
    datum.data_source + '-' + datum.provider.user_id
  );

  if (googleOrgId !== providerOrgId) {
    console.log(googleOrgId, providerOrgId);
    throw new Error('Google and provider account does not belong to the same organization');
  }

  const organizationRef = googleAccount.organizations[0];
  const gaImport = await getGAImport(datum, organizationRef, googleAccountRef, providerAccountRef);

  gaImport.ga.profileId = await getProfileId(googleAccount, gaImport);
  delete (gaImport as any).id;

  let importId: string;
  if (!datum.import_id) {
    importId = 'v1-' + datum.subscription_id;

    const importRef = GaImportsService.importRef(importId);
    const dbImport = await importRef.get();
    if (!dbImport.exists) {
      await importRef.set(gaImport);
    }
  } else {
    importId = datum.import_id;
  }

  // console.log(providerAccount);
  // console.log(datum);
  // console.log({gaImport});

  return [googleAccount, importId, gaImport];
}

/* @ts-ignore */
async function uploadCorrectionFileV3(
  v3ImportId: string,
  googleAccount: GoogleAccount,
  gaImport: GoogleAnalyticsImportDocument
) {
  const token = await importer.provider.getTokenByData(googleAccount);
  googleAccount.token = token;

  const dimensions = Object.assign([], V3DIMENSIONS[gaImport.connector.type as 'bing' | 'facebook_ads']); // Create local copy so we can push() onto it.
  const viewData = await importer.getViewData(
    v3ImportId,
    gaImport.ga.profileId,
    resetRange,
    token,
    dimensions,
    METRICS
  );
  const newData = viewData
    .filter(datum => datum['ga:sourceMedium'].substring(0, datum['ga:sourceMedium'].indexOf('/')).trim() !== 'google')
    .map(datum =>
      Object.assign(datum, {
        'ga:source': datum['ga:sourceMedium'].substring(0, datum['ga:sourceMedium'].indexOf('/')).trim(),
        'ga:medium': datum['ga:sourceMedium'].substring(datum['ga:sourceMedium'].indexOf('/') + 1).trim(),
        'ga:referralPath': v3ImportId,
        'ga:impressions': 0,
        'ga:adClicks': 0,
        'ga:adCost': 0,
        'ga:importBehavior': 'OVERWRITE',
      })
    )
    .map(datum => {
      delete datum['ga:sourceMedium'];
      return datum;
    });

  const title = `PowerMyAnalytics Data Reset File - ${toShortISO(resetRange.start)} - ${toShortISO(
    resetRange.end
  )}.csv`;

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

/* @ts-ignore */
async function uploadCorrectionFile(
  googleAccount: GoogleAccount,
  gaImport: GoogleAnalyticsImportDocument,
  extraDimensions?: string[]
) {
  const token = await importer.provider.getTokenByData(googleAccount);
  googleAccount.token = token;

  const dimensions = Object.assign([], DIMENSIONS); // Create local copy so we can push() onto it.
  const dataSlices: any[] = [];
  dataSlices.push(await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS));

  if (extraDimensions) {
    for (const dim of extraDimensions) {
      dimensions.push(dim);
      dataSlices.push(await importer.getViewData(null, gaImport.ga.profileId, resetRange, token, dimensions, METRICS));
    }
  }

  const viewData = []
    .concat(...dataSlices)
    .filter(datum => datum['ga:source'] !== 'google')
    .reverse(); // reverse so viewData[0] has the max set of dimensions of the dataset

  const missingDimensions = [...dimensions, ...METRICS].filter(
    dim => Object.keys(viewData[0]).indexOf('ga:' + dim) < 0
  );
  for (const dim of missingDimensions) {
    viewData.unshift(Object.assign({}, viewData[0], {['ga:' + dim]: ''}));
  }

  const newData = viewData.map(datum =>
    Object.assign(datum, {
      'ga:impressions': 0,
      'ga:adClicks': 0,
      'ga:adCost': 0,
      'ga:importBehavior': 'OVERWRITE',
    })
  );

  const title = `PowerMyAnalytics Data Reset File - ${toShortISO(resetRange.start)} - ${toShortISO(
    resetRange.end
  )}.csv`;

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

// async function runSingleMigration(datum: any) {
//   delete datum.ga.credentials;
//   delete datum.provider.credentials;
//   delete datum['imports_after_2020-05-31'];
//
//   /* @ts-ignore */
//   const subscription = await (subscriptionService as SubscriptionsService).get(datum.subscription_id);
//
//   // Verify zoho subscription id
//   if (!SubscriptionsService.isActive(subscription.status)) {
//     return;
//     //throw new Error('Subscription status - ' + subscription.status);
//   }
//
//   const [googleAccount, importId, gaImport] = await getImport(datum);
//
//   await uploadCorrectionFile(googleAccount, gaImport);
//   await uploadCorrectionFile(googleAccount, gaImport, EXTRA_DIMENSIONS[gaImport.connector.type as 'facebook_ads' | 'bing']);
//
//   // Run import synchronously
//   await importer.runSync(
//     {
//       query: undefined,
//       startedRunning: false,
//       time: 0,
//       tracker: '',
//       'type': 'google_analytics',
//       'subType': 'imports',
//       'collection': 'gaImports',
//       'refId': importId,
//       'dates': {
//         'start': toShortISO(resetRange.start),
//         'end': toShortISO(resetRange.end),
//         'exclusive': false
//       },
//       'priority': false
//     }, 1000);
//
//   await (subscriptionService as SubscriptionsService).cancelSubscription(datum.subscription_id);
// }

/* @ts-ignore */
// async function runMigration() {
//   // const datum = JSON.parse(String(fs.readFileSync('src/tools/ga_migration_buenavista_bing.json')));
//   const data = (JSON.parse(String(fs.readFileSync('src/tools/left_migrations.json'))) as any[]);
//   // .filter(d => d.data_source === 'facebook');
//
//   for (const datum of data) {
//     try {
//       await runSingleMigration(datum);
//     } catch (e) {
//       console.error('SKIPPING MIGRATION', datum.ga.email, e.message);
//     }
//   }
// }

async function main() {
  // await runMigration();
  await runResetFile();
}

export async function runResetFile() {
  const v3ImportId = 'ObjCVU0ctAkllctS1aCz';
  const isV3CostData = false; // Set to true to reset data imported by V3 system.
  resetRange = {
    start: new Date('2020-12-01'),
    end: new Date('2020-12-31'),
  };

  const gaImportSnapshot = await GaImportsService.importRef(v3ImportId).get();
  const googleAccountRef = gaImportSnapshot.get('account');
  const googleAccountSnapshot = await googleAccountRef.get();
  const organizationRef = gaImportSnapshot.get('organization');
  const organizationSnapshot = await organizationRef.get();
  // const gaImport = gaImportSnapshot.data();

  const datum = {
    subscription_id: organizationSnapshot.get('billing.subscriptionId'),
    data_source: gaImportSnapshot.get('connector.type'),
    import_id: v3ImportId,
    provider: {
      user_id: gaImportSnapshot.get('connector.accountId').split('-').pop(),
      account_id: gaImportSnapshot.get('connector.config.account'),
    },
    ga: {
      source: gaImportSnapshot.get('settings.defaultSource'),
      medium: gaImportSnapshot.get('settings.defaultMedium'),
      user_id: googleAccountSnapshot.get('id'),
      account_id: gaImportSnapshot.get('ga.accountId'),
      property_id: gaImportSnapshot.get('ga.webPropertyId'),
      data_source_id: gaImportSnapshot.get('ga.dataSourceId'),
    },
  };

  console.log(datum);
  const [googleAccount, importId, gaImport] = await getImport(datum);
  console.log(googleAccount);
  console.log(importId);
  console.log(gaImport);

  if (isV3CostData) {
    await uploadCorrectionFileV3(v3ImportId, googleAccount, gaImport);
  } else {
    await uploadCorrectionFile(googleAccount, gaImport);
    await uploadCorrectionFile(
      googleAccount,
      gaImport,
      EXTRA_DIMENSIONS[gaImport.connector.type as 'facebook_ads' | 'bing']
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
