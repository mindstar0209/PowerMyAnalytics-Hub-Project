import {MicrosoftOAuthProvider} from './bing/bing.oauth';
import {BingConnector} from './bing/bing.connector';
import {MailChimpOAuthProvider} from './mailchimp/mailchimp.oauth';
import {MailChimpConnector} from './mailchimp/mailchimp.connector';
import {ConnectorOAuthProvider} from './base/base.oauth';
import {DataConnector} from './base/base.connector';
import {GoogleOAuthProvider} from './google/google.oauth';
import {GoogleMybusinessConnector} from './google/google.mybusiness.connector';
import {GoogleAnalyticsImporter} from './google/google.analytics.imports';
import {CriteoOAuthProvider} from './criteo/criteo.oauth';
import {CriteoConnector} from './criteo/criteo.connector';
import {Tasker, TaskManager} from '../background/tasker/tasker';
import {FacebookOAuthProvider} from './facebook/facebook.oauth';
import {FacebookPagesConnector} from './facebook/facebook_pages.connector';
import {FacebookInstagramConnector} from './facebook/facebook_instagram.connector';
import {FacebookAdsConnector} from './facebook/facebook_ads.connector';
import {WalmartConnector} from './walmart/walmart.connector';
import {WalmartOAuthProvider} from './walmart/walmart.oauth';
import {PinterestOAuthProvider} from './pinterest/pinterest.oauth';
import {ShareASaleOAuthProvider} from './shareasale/shareasale.oauth';
import {ShareASaleConnector} from './shareasale/shareasale.connector';
import {PerfectAudienceOAuthProvider} from './perfectaudience/perfectaudience.oauth';
import {PerfectAudienceConnector} from './perfectaudience/perfectaudience.connector';
import {AdRollOAuthProvider} from './adroll/adroll.oauth';
import {AdRollConnector} from './adroll/adroll.connector';
import {CartStackOAuthProvider} from './cartstack/cartstack.oauth';
import {CartStackConnector} from './cartstack/cartstack.connector';
import {PayPalOAuthProvider} from './paypal/paypal.oauth';
import {PayPalConnector} from './paypal/paypal.connector';
import {TwitterOAuthProvider} from './twitter/twitter.oauth';
import {TwitterConnector} from './twitter/twitter.connector';
import {YahooOAuthProvider} from './yahoo/yahoo.oauth';
import {YahooGeminiConnector} from './yahoo/yahoo.gemini.connector';
import {InstagramAdsConnector} from './facebook/instagram_ads.connector';
import {QuickBooksOAuthProvider} from './quickbooks/quickbooks.oauth';
import {QuickBooksConnector} from './quickbooks/quickbooks.connector';
import {OutbrainOAuthProvider} from './outbrain/outbrain.oauth';
import {OutbrainConnector} from './outbrain/outbrain.connector';
import {TaskerSQLDatabase} from '../background/tasker/tasker-database';
import {SnapchatOAuthProvider} from './snapchat/snapchat.oauth';
import {SnapchatConnector} from './snapchat/snapchat.connector';
import {LinkedInOAuthProvider} from './linkedin/linkedin.oauth';
import {LinkedInCompaniesConnector} from './linkedin/linkedin.companies.connector';
import {LinkedInAdsConnector} from './linkedin/linkedin.ads.connector';
import {EbayOAuthProvider} from './ebay/ebay.oauth';
import {EbayConnector} from './ebay/ebay.connector';
import {HubSpotOAuthProvider} from './hubspot/hubspot.oauth';
import {HubSpotConnector} from './hubspot/hubspot.connector';
import {AmazonMWSOAuthProvider} from './amazonmws/amazonmws.oauth';
import {AmazonMWSConnector} from './amazonmws/amazonmws.connector';
import {TaboolaOAuthProvider} from './taboola/taboola.oauth';
import {TaboolaConnector} from './taboola/taboola.connector';
import {Environment, environment} from '../firebase';
import {CredentialsInputOAuthProvider} from './credentials/credentials.oauth';
import {CampaignMonitorOAuthProvider} from './campaignmonitor/campaignmonitor.oauth';
import {QuoraOAuthProvider} from './quora/quora.oauth';
import {CampaignMonitorConnector} from './campaignmonitor/campaignmonitor.connector';
import {ShopifyConnector} from './shopify/shopify.connector';
import {ShopifyOAuthProvider} from './shopify/shopify.oauth';
import {StripeOAuthProvider} from './stripe/stripe.oauth';
import {QuoraConnector} from './quora/quora.connector';
import {GoogleAdsConnector} from './google/google.ads.connector';
import {GoogleBigQueryConnector} from './google/third_party/google.bigquery.connector';
import {GoogleCampaignManagerConnector} from './google/third_party/google.campaign_manager.connector';
import {GoogleCloudSpannerConnector} from './google/third_party/google.cloud_spanner.connector';
import {GoogleCloudSQLConnector} from './google/third_party/google.cloud_sql.connector';
import {GoogleDisplayAndVideo360Connector} from './google/third_party/google.display_and_video_360.connector';
import {GoogleExtractDataConnector} from './google/third_party/google.extract_data.connector';
import {GoogleFileUploadConnector} from './google/third_party/google.file_upload.connector';
import {GoogleAdManagerConnector} from './google/third_party/google.ad_manager.connector';
import {GoogleCloudStorageConnector} from './google/third_party/google.cloud_storage.connector';
import {GoogleSheetsConnector} from './google/third_party/google.sheets.connector';
import {GoogleStorageConnector} from './google/third_party/google.storage.connector';
import {GoogleStoragePostgreConnector} from './google/third_party/google.storage_postgre.connector';
import {GoogleSearchAds360Connector} from './google/third_party/google.search_ads_360.connector';
import {StripeConnector} from './stripe/stripe.connector';
import {ConstantContactOAuthProvider} from './constantcontact/constantcontact.oauth';
import {ConstantContactConnector} from './constantcontact/constantcontact.connector';
import {TikTokOAuthProvider} from './tiktok/tiktok.oauth';
import {TikTokConnector} from './tiktok/tiktok.connector';
import {WooCommerceOAuthProvider} from './woocommerce/woocommerce.oauth';
import {WooCommerceConnector} from './woocommerce/woocommerce.connector';
import {SQLIntegration} from '../integrations/sql/sql.integration';
import {GoogleAnalyticsConnector} from './google/google.analytics.connector';
import {GoogleSearchConsoleConnector} from './google/google.search_console.connector';
import {GoogleYouTubeConnector} from './google/google.youtube.connector';
import {GA4Connector} from './google/google.analytics_4.connector';
import {PinterestLifetimeConnector} from './pinterest/pinterest_lifetime.connector';
import {PinterestAdsConnector} from './pinterest/pinterest_ads.connector';
import {FTPOAuthProvider} from './ftp/ftp.oauth';
import {DataImporter} from './base/base.importer';
import {FtpDestination} from './ftp/ftp.destination';
import {GoogleBigQueryDestination} from './google/google.bigquery.destination';
import {SQLOAuthProvider} from './sql/sql.oauth';
import {AmazonAdsOAuthProvider} from './amazon/amazon.oauth';
import {SQLConnector} from './sql/sql.connector';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import * as functions from 'firebase-functions';
import {AmazonAdsConnector} from './amazon/amazon.connector';
import {BigCommerceOAuthProvider} from './bigcommerce/bigcommerce.oauth';
import {BigCommerceConnector} from './bigcommerce/bigcommerce.connector';
import {ShipStationOAuthProvider} from './shipstation/shipstation.oauth';
import {ShipStationConnector} from './shipstation/shipstation.connector';
import {PinterestV5OAuthProvider} from './pinterestv5/pinterestv5.oauth';
import {PinterestV5AnalyticsConnector} from './pinterestv5/pinterestv5_analytics.connector';
import {TwitterAdsConnector} from './twitterads/twitterads.connector';
import {TwitterAdsOAuthProvider} from './twitterads/twitterads.oauth';
import {AppleSearchAdsOAuthProvider} from './applesearchads/applesearchads.oauth';
import {AppleSearchAdsConnector} from './applesearchads/applesearchads.connector';
import {MySqlDestination} from './mysql/mysql.destination';
import {TheTradeDeskOAuthProvider} from './thetradedesk/thetradedesk.oauth';
import {TheTradeDeskConnector} from './thetradedesk/thetradedesk.connector';
import {LinkedInRARConnector} from './linkedinrar/linkedinrar.connector';
import {LinkedInRAROAuthProvider} from './linkedinrar/linkedinrar.oauth';

export const ProvidersList: ConnectorOAuthProvider[] = [
  new FacebookOAuthProvider(),
  new GoogleOAuthProvider(),
  new LinkedInOAuthProvider(),
  new TwitterOAuthProvider(),
  new TwitterAdsOAuthProvider(),
  new ShopifyOAuthProvider(),
  new HubSpotOAuthProvider(),
  new MailChimpOAuthProvider(),
  new WooCommerceOAuthProvider(),
  new AmazonMWSOAuthProvider(),
  new MicrosoftOAuthProvider(),
  new PinterestOAuthProvider(),
  new PinterestV5OAuthProvider(),
  new QuickBooksOAuthProvider(),
  new CampaignMonitorOAuthProvider(),
  new StripeOAuthProvider(),
  new EbayOAuthProvider(),
  new TikTokOAuthProvider(),
  new ConstantContactOAuthProvider(),
  new CriteoOAuthProvider(),
  new SnapchatOAuthProvider(),
  new OutbrainOAuthProvider(),
  new WalmartOAuthProvider(),
  new YahooOAuthProvider(),
  new TaboolaOAuthProvider(),
  new AdRollOAuthProvider(),
  new PayPalOAuthProvider(),
  new ShareASaleOAuthProvider(),
  new QuoraOAuthProvider(),
  new PerfectAudienceOAuthProvider(),
  new CartStackOAuthProvider(),
  new FTPOAuthProvider(),
  new SQLOAuthProvider(),
  new AmazonAdsOAuthProvider(),
  new BigCommerceOAuthProvider(),
  new ShipStationOAuthProvider(),
  new AppleSearchAdsOAuthProvider(),
  new TheTradeDeskOAuthProvider(),
  new LinkedInRAROAuthProvider(),
];

export const ConnectorsList: DataConnector[] = [
  new FacebookAdsConnector(),
  new FacebookPagesConnector(),
  new InstagramAdsConnector(),
  new FacebookInstagramConnector(),
  new BingConnector(),
  new AmazonMWSConnector(),
  new LinkedInCompaniesConnector(),
  new LinkedInAdsConnector(),
  new GoogleAdsConnector(),
  new GoogleAnalyticsConnector(),
  new GA4Connector(),
  new GoogleMybusinessConnector(),
  new GoogleSearchConsoleConnector(),
  new GoogleYouTubeConnector(),
  new AdRollConnector(),
  new MailChimpConnector(),
  new TwitterConnector(),
  new TwitterAdsConnector(),
  new HubSpotConnector(),
  new CriteoConnector(),
  new PinterestLifetimeConnector(),
  new PinterestAdsConnector(),
  new YahooGeminiConnector(),
  new EbayConnector(),
  new SnapchatConnector(),
  new ShopifyConnector(),
  new PayPalConnector(),
  new OutbrainConnector(),
  new WalmartConnector(),
  new QuickBooksConnector(),
  new PerfectAudienceConnector(),
  new ShareASaleConnector(),
  new CartStackConnector(),
  new TaboolaConnector(),
  new CampaignMonitorConnector(),
  new QuoraConnector(),
  new StripeConnector(),
  new ConstantContactConnector(),
  new TikTokConnector(),
  new WooCommerceConnector(),
  new SQLConnector(),
  new AmazonAdsConnector(),
  new BigCommerceConnector(),
  new ShipStationConnector(),
  new PinterestV5AnalyticsConnector(),
  new AppleSearchAdsConnector(),
  new TheTradeDeskConnector(),
  new LinkedInRARConnector(),

  // free google connectors
  new GoogleBigQueryConnector(),
  new GoogleCampaignManagerConnector(),
  new GoogleCloudSpannerConnector(),
  new GoogleCloudSQLConnector(),
  new GoogleDisplayAndVideo360Connector(),
  new GoogleExtractDataConnector(),
  new GoogleFileUploadConnector(),
  new GoogleAdManagerConnector(),
  new GoogleCloudStorageConnector(),
  new GoogleSheetsConnector(),
  new GoogleStorageConnector(),
  new GoogleStoragePostgreConnector(),
  new GoogleSearchAds360Connector(),
];

export const DestinationsList: DataImporter[] = [
  new FtpDestination(),
  new GoogleBigQueryDestination(),
  new MySqlDestination(),
];

const staticVPCConnector: functions.RuntimeOptions = {
  vpcConnector: 'pma-static-connector',
  vpcConnectorEgressSettings: 'ALL_TRAFFIC',
};

const providerRuntimeOpts: Dictionary<functions.RuntimeOptions> = {
  sql: staticVPCConnector,
  ftp: staticVPCConnector,
};

// for staging
if (environment === Environment.staging) {
  ProvidersList.push(new CredentialsInputOAuthProvider());
}

// Set template tester times
ConnectorsList.forEach((c: DataConnector, i) => c.templateTester.setMinutes(i));

export const connectorsFunctions: any = {};

// Add providers authentication functions
ProvidersList.forEach(provider => {
  connectorsFunctions[provider.type] = provider.exports(providerRuntimeOpts[provider.type] ?? {});
});

// Add connectors interface functions
ConnectorsList.forEach(connector => {
  const functions = connector.exports(providerRuntimeOpts[connector.provider.type] ?? {});

  const remainingType = connector.type.split('_').slice(1).join('_');
  if (remainingType === '') {
    connectorsFunctions[connector.provider.type] = Object.assign(
      connectorsFunctions[connector.provider.type],
      functions
    );
  } else {
    const prev = connectorsFunctions[connector.provider.type][remainingType] || {};
    connectorsFunctions[connector.provider.type][remainingType] = {...prev, ...functions};
  }
});

export const destinationsFunctions: any = {};
DestinationsList.forEach(destination => {
  destinationsFunctions[destination.type] = destination.exports(providerRuntimeOpts[destination.provider.type] ?? {});
});

export const importer = new GoogleAnalyticsImporter(ConnectorsList);

export const sqlIntegration = new SQLIntegration();

const connectorRunners: DataConnector[] = [...ConnectorsList, importer];
export const taskerSQLDatabase = new TaskerSQLDatabase(connectorRunners);

const taskRunners: TaskManager[] = [
  ...ConnectorsList,
  ...DestinationsList,
  importer,
  taskerSQLDatabase,
  sqlIntegration,
];
export const tasker = new Tasker(taskRunners);
export const taskerFunctions = tasker.exports();

export const importerFunctions: any = importer.gaExports(tasker);

// Attach tasker to the connectors
ConnectorsList.forEach((c: DataConnector, i) => c.attachTasker(tasker));
