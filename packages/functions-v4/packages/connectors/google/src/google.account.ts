import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';

export interface GoogleAccount extends ProviderAccountDocument {
  metadata: any;

  // myBusinessAccounts?: GoogleMyBusinessSubAccount[];
  // adsAccounts?: GoogleAdsSubAccount[];
  // analyticsAccounts?: GoogleAnalyticsViews[];
  // GA4Accounts?: GA4Property[];
  // searchConsoleSites?: string[];
  // youTubeAccounts?: YouTubeChannel[];
  // TODO add events sub accounts

  dontOverrideTZ: boolean;
}
