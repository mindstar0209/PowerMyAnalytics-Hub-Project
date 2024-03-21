///  <reference path="../http/type.d.ts" />

import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {DataConnector} from './base/base.connector';
import {ConnectorsList} from './index';
import {DataConnectorTest} from './connector.spec';

const connectorInstances: Dictionary<DataConnector> = {};
ConnectorsList.forEach(c => (connectorInstances[c.type] = c));

// const stagingConnectors: [string, DataConnector][] = [
//   // ['facebook-1580411788887233', connectorInstances.facebook_ads],
//   ['facebook-1580411788887233', connectorInstances.facebook_pages],
//   ['facebook-1580411788887233', connectorInstances.facebook_instagram],
//   ['bing-94001157', connectorInstances.bing],
//   ['mailchimp-33369841', connectorInstances.mailchimp],
//   ['google-106704500769375433954', connectorInstances.google_mybusiness],
//   ['criteo-38696', connectorInstances.criteo],
//   ['walmart-2e3822c9-84a1-46d8-af42-ec0bbd78b9af', connectorInstances.walmart],
//   ['pinterest-611434224318275624', connectorInstances.pinterest],
//   ['shareasale-66636', connectorInstances.shareasale],
//   ['perfectaudience-rob@oboagency-com', connectorInstances.perfectaudience],
//   //   new AdRollConnector(),
//   ['cartstack-k5FZY15K', connectorInstances.cartstack],
//   ['paypal-orders_api1-greekinternetmarket-com', connectorInstances.paypal],
//   ['twitter-1057843424', connectorInstances.twitter_analytics],
//   ['yahoo-5A52KHMOBMGZAGR3QRPU4MPVQI', connectorInstances.yahoo],
//   //   new QuickBooksConnector(),
//   ['outbrain-morgan-jones@powermyanalytics-com', connectorInstances.outbrain],
//   //   new SnapchatConnector(),
//   ['linkedin-wMONms-B47', connectorInstances.linkedin_companies],
//   ['linkedin-wMONms-B47', connectorInstances.linkedin_ads],
//   //   new EbayConnector(),
//   //   new HubSpotConnector(),
//   ['amazonmws-A21J0N0ZYP0SZ9', connectorInstances.amazonmws],
//   ['taboola-taboolaaccount-fletcherallenhcgmailcom', connectorInstances.taboola]
// ];

const productionConnectors: [string, DataConnector][] = [
  // ['facebook-1501325739971199', connectorInstances.facebook_ads],
  //['facebook-831481303602318', connectorInstances.facebook_pages],
  // ['facebook-1580411788887233', connectorInstances.facebook_instagram],
  // ['bing-94001157', connectorInstances.bing],
  // ['linkedin-GCT-4Fj2RS', connectorInstances.linkedin_companies],
  // ['linkedin-GCT-4Fj2RS', connectorInstances.linkedin_ads],
  // ['google-108261413761964836678', connectorInstances.google_mybusiness],
  // ['adroll-YMIY7O7IXVDJDM3SB6WNM5', connectorInstances.adroll],
  // ['mailchimp-70467269', connectorInstances.mailchimp],
  // ['twitter-1057843424', connectorInstances.twitter_analytics],
  // ['hubspot-20457406', connectorInstances.hubspot],
  // ['criteo-8c9b9dfa35c24103a572d24591ae72f2_EUR', connectorInstances.criteo],
  // ['pinterest-652107358452877733', connectorInstances.pinterest_lifetime],
  // ['pinterest-29343972480521861', connectorInstances.pinterest_ads],
  // ['yahoo-5A52KHMOBMGZAGR3QRPU4MPVQI', connectorInstances.yahoo_gemini],
  // ['ebay-greekinternetmarket', connectorInstances.ebay],
  // ['snapchat-d7648645-61d6-4332-9692-8bd7f44505aa', connectorInstances.snapchat],
  // ['shopify-6502219812', connectorInstances.shopify],
  // ['paypal-orders_api1-greekinternetmarket-com', connectorInstances.paypal],
  // ['outbrain-morgan-jones@powermyanalytics-com', connectorInstances.outbrain],
  // ['walmart-8ed05953-f820-4cbf-b633-7e8b30050a29', connectorInstances.walmart],
  // ['quickbooks-193514843891314', connectorInstances.quickbooks],
  // ['perfectaudience-powermyanalytics@gmail-com', connectorInstances.perfectaudience],
  // ['shareasale-29056', connectorInstances.shareasale],
  // ['cartstack-k5JcXVtK', connectorInstances.cartstack],
  // ['taboola-taboolaaccount-fletcherallenhcgmailcom', connectorInstances.taboola],
  // ['campaignmonitor-chris-araldi@powermyanalytics-com', connectorInstances.campaignmonitor],
  // ['quora-5d53917cdb0a467fa9bdd7a991362a7b', connectorInstances.quora],
  // ['stripe-acct_1EzT2AG7mvJUJNlz', connectorInstances.stripe],
  // ['constantcontact-morgan-jones@powermyanalytics-com', connectorInstances.constantcontact],
  // ['amazonmws-A21J0N0ZYP0SZ9', connectorInstances.amazonmws],
  // ['tiktok-6822982777303794693', connectorInstances.tiktok],
  // ['woocommerce-parts-hartness-com', connectorInstances.woocommerce],
  // ['google-108261413761964836678', connectorInstances.google_ads],
  // ['google-101762309108642442439', connectorInstances.google_analytics],
  // ['google-108261413761964836678', connectorInstances.google_searchconsole],
  // ['google-118360984695431267660', connectorInstances.google_youtube],
  // ['google-101762309108642442439', connectorInstances.google_analytics4],
  // ['sql-5d0a13dbe2a624dffc122b2ef78ee925', connectorInstances.sql],
  // ['amazon-amzn1-account-AHCTG73G2FNJFR46SKGHUGKLSBKQ', connectorInstances.amazon],
  // ['bigcommerce-793jdx792l', connectorInstances.bigcommerce],
  // ['shipstation-66344c20-3f4d-40e7-a0e5-d5cdfc93e013', connectorInstances.shipstation],
  // ['twitterads-1057843424', connectorInstances.twitterads],
  // ['pinterestv5-heathersoersdal', connectorInstances.pinterestv5_analytics],
  // ['linkedinrar-7150201969515626496', connectorInstances.linkedinrar],
];

const connectors = productionConnectors;

describe('Connectors', function () {
  this.timeout(20000);

  connectors.forEach(([accountId, connector]: [string, DataConnector]) => {
    describe(connector.title, () => {
      const tester = new DataConnectorTest(connector, accountId);
      tester.test();
    });
  });
});
