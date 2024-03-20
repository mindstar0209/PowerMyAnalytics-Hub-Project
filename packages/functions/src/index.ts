import {onCreateAuth} from './background/auth/auth.on-create';
import {onWriteNotification} from './background/notification/notification.on-write';
import {onWriteOrganization} from './background/organization/organization.on-write';
import {organizationsHttp} from './http/organizations';
import {connectorsHttp} from './http/connectors';
import {providersHttp} from './http/providers';
import {connectorsFunctions, destinationsFunctions, importerFunctions, taskerFunctions} from './connectors';
import {onWriteAccount} from './background/account/account.on-write';
import {thirdPartyHTTP} from './http/3rd-party/auth';
import {accountsHttp} from './http/accounts';
import {cronUpdateAccountUsage} from './background/account/account.cron';
import {cronUpdateOrganization} from './background/organization/organization.cron';
import {feedbackHttp} from './http/feedback';
import {sheetsHttp} from './http/sheets';
import {gaImportsHttp} from './http/ga-imports';
import {CleanupCron} from './background/cleanup';
import {cronBackupFirestore} from './background/maintenance/firestore-backup';
import {cronBilling} from './services/subscriptions/subscriptions.cron';
import {emailsHttp} from './http/emails';
import {subscriptionsController} from './http/subscriptions/subscriptions.controller';
import {cronUpdateGoogleAdsGeotargets} from './background/scheduled/update-google-ads-geotargets';
import {destinationsHttp} from './http/destinations';
import {exportsHttp} from './http/exports';
import {cronCleanupYouTubeData} from './background/scheduled/cleanup-youtube-data';
import {samlHttp} from './http/saml/app';
import {shareASaleHttp} from './http/share-a-sale';
import {affiliatesHttp} from './http/affiliates';

module.exports = {
  auth: {
    onCreate: onCreateAuth,
  },
  organization: {
    onWrite: onWriteOrganization,
    cron: cronUpdateOrganization,
  },
  account: {
    onWrite: onWriteAccount,
    cronUsage: cronUpdateAccountUsage,
  },
  notification: {
    onWrite: onWriteNotification,
  },
  http: {
    affiliates: affiliatesHttp,
    organizations: organizationsHttp,
    accounts: accountsHttp,
    connectors: connectorsHttp,
    destinations: destinationsHttp,
    providers: providersHttp,
    thirdParty: thirdPartyHTTP,
    feedback: feedbackHttp,
    sheets: sheetsHttp,
    gaImports: gaImportsHttp,
    emails: emailsHttp,
    exports: exportsHttp,
    saml: samlHttp,
    shareASale: shareASaleHttp,
  },
  connectors: connectorsFunctions,
  destinations: destinationsFunctions,
  importer: importerFunctions,
  subscriptions: subscriptionsController.exports(),
  tasker: taskerFunctions,
  cron: {
    backupFirestore: cronBackupFirestore,
    billing: cronBilling,
    cleanup: new CleanupCron().exports(),
    updateGoogleAdsGeotargets: cronUpdateGoogleAdsGeotargets,
    cleanupYouTubeData: cronCleanupYouTubeData,
  },
};
