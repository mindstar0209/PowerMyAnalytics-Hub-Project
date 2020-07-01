import {MicrosoftOAuthProvider} from './bing/bing.oauth';
import {MailChimpConnector} from './mailchimp/mailchimp.connector';
import {BingConnector} from './bing/bing.connector';
import {MailChimpOAuthProvider} from './mailchimp/mailchimp.oauth';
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
import {PinterestConnector} from './pinterest/pinterest.connector';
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
import {Environment, environment} from '../../firebase';
import {CredentialsInputOAuthProvider} from './credentials/credentials.oauth';
import {CampaignMonitorOAuthProvider} from './campaignmonitor/campaignmonitor.oauth';
import {QuoraOAuthProvider} from './quora/quora.oauth';
import {CampaignMonitorConnector} from './campaignmonitor/campaignmonitor.connector';
import {ShopifyConnector} from './shopify/shopify.connector';
import {ShopifyOAuthProvider} from './shopify/shopify.oauth';
import {StripeOAuthProvider} from './stripe/stripe.oauth';
import {QuoraConnector} from './quora/quora.connector';
import {GoogleAdsConnector} from './google/third_party/google.ads.connector';
import {GoogleBigQueryConnector} from './google/third_party/google.bigquery.connector';

export const ProvidersList: ConnectorOAuthProvider[] = [
  new FacebookOAuthProvider(),
  new MicrosoftOAuthProvider(),
  new AmazonMWSOAuthProvider(),
  new LinkedInOAuthProvider(),
  new GoogleOAuthProvider(),
  new AdRollOAuthProvider(),
  new MailChimpOAuthProvider(),
  new TwitterOAuthProvider(),
  new HubSpotOAuthProvider(),
  new CriteoOAuthProvider(),
  new PinterestOAuthProvider(),
  new YahooOAuthProvider(),
  new EbayOAuthProvider(),
  new SnapchatOAuthProvider(),
  new ShopifyOAuthProvider(),
  new PayPalOAuthProvider(),
  new OutbrainOAuthProvider(),
  new WalmartOAuthProvider(),
  new QuickBooksOAuthProvider(),
  new PerfectAudienceOAuthProvider(),
  new ShareASaleOAuthProvider(),
  new CartStackOAuthProvider(),
  new TaboolaOAuthProvider(),
  new CampaignMonitorOAuthProvider(),
  new QuoraOAuthProvider(),
  new StripeOAuthProvider(),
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
  new GoogleMybusinessConnector(),
  new AdRollConnector(),
  new MailChimpConnector(),
  new TwitterConnector(),
  new HubSpotConnector(),
  new CriteoConnector(),
  new PinterestConnector(),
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
  new GoogleAdsConnector(),
  new GoogleBigQueryConnector(),
];

// for staging
if (environment === Environment.staging) {
  ProvidersList.push(new CredentialsInputOAuthProvider());
}

// Set template tester times
ConnectorsList.forEach((c: DataConnector, i) => c.templateTester.setMinutes(i));

export const connectorsFunctions: any = {};

// Add providers authentication functions
ProvidersList.forEach(provider => {
  connectorsFunctions[provider.type] = provider.exports();
});

// Add connectors interface functions
ConnectorsList.forEach(connector => {
  const functions = connector.exports();

  const remainingType = connector.type.split('_').slice(1).join('_');
  if (remainingType === '') {
    connectorsFunctions[connector.provider.type] = Object.assign(connectorsFunctions[connector.provider.type], functions);
  } else {
    const prev = connectorsFunctions[connector.provider.type][remainingType] || {};
    connectorsFunctions[connector.provider.type][remainingType] = {...prev, ...functions};
  }
});

export const importer = new GoogleAnalyticsImporter(ConnectorsList);
export const importerFunctions: any = importer.exports();

const connectorRunners: DataConnector[] = [...ConnectorsList, importer];
export const taskerSQLDatabase = new TaskerSQLDatabase(connectorRunners);

const taskRunners: TaskManager[] = [...connectorRunners, taskerSQLDatabase];
export const tasker = new Tasker(taskRunners);
export const taskerFunctions = tasker.exports();
