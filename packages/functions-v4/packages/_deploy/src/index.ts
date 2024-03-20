import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';

import * as adrollConnectorsFunctions from '@pma-functions/connectors-adroll';
import * as criteoConnectorsFunctions from '@pma-functions/connectors-criteo';
import * as dummyConnectorsFunctions from '@pma-functions/connectors-dummy';
import * as mailchimpConnectorsFunctions from '@pma-functions/connectors-mailchimp';
import * as microsoftConnectorsFunctions from '@pma-functions/connectors-microsoft';
import * as pinterestConnectorsFunctions from '@pma-functions/connectors-pinterest';
import * as shareasaleConnectorsFunctions from '@pma-functions/connectors-shareasale';
import * as shopifyConnectorsFunctions from '@pma-functions/connectors-shopify';
import * as cartstackConnectorFunctions from '@pma-functions/connectors-cartstack';
import * as ebayConnectorFunctions from '@pma-functions/connectors-ebay';
import * as shipstationConnectorFunctions from '@pma-functions/connectors-shipstation';
import * as bigcommerceConnectorFunctions from '@pma-functions/connectors-bigcommerce';
import * as outbrainConnectorFunctions from '@pma-functions/connectors-outbrain';
import * as woocommerceConnectorFunctions from '@pma-functions/connectors-woocommerce';
import * as tiktokConnectorFunctions from '@pma-functions/connectors-tiktok';
import * as quoraConnectorFunctions from '@pma-functions/connectors-quora';
import * as googleSearchConsoleConnectorFunctions from '@pma-functions/connectors-google';
import * as campaignmonitorConnectorFunctions from '@pma-functions/connectors-campaignmonitor';
import * as taboolaConnectorFunctions from '@pma-functions/connectors-taboola';
import * as amazonmwsConnectorFunctions from '@pma-functions/connectors-amazonmws';
import * as twitterAnalyticsConnectorFunctions from '@pma-functions/connectors-twitter';
import * as amazonConnectorFunctions from '@pma-functions/connectors-amazon';
import * as snapchatConnectorFunctions from '@pma-functions/connectors-snapchat';
import * as applesearchadsConnectorFunctions from '@pma-functions/connectors-applesearchads';
import * as facebookConnectorFunctions from '@pma-functions/connectors-facebook';
import * as hubspotConnectorFunctions from '@pma-functions/connectors-hubspot';
import * as thetradedeskConnectorFunctions from '@pma-functions/connectors-thetradedesk';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
export * from '@pma-functions/monitoring';
export * from '@pma-functions/warehouse';
// export * from '@pma-functions/aggregators';
export * from '@pma-functions/background';

export const connectors = {
  ...adrollConnectorsFunctions,
  ...criteoConnectorsFunctions,
  ...dummyConnectorsFunctions,
  ...mailchimpConnectorsFunctions,
  ...microsoftConnectorsFunctions,
  ...pinterestConnectorsFunctions,
  ...shopifyConnectorsFunctions,
  ...shareasaleConnectorsFunctions,
  ...cartstackConnectorFunctions,
  ...ebayConnectorFunctions,
  ...shipstationConnectorFunctions,
  ...bigcommerceConnectorFunctions,
  ...outbrainConnectorFunctions,
  ...woocommerceConnectorFunctions,
  ...tiktokConnectorFunctions,
  ...quoraConnectorFunctions,
  ...googleSearchConsoleConnectorFunctions,
  ...campaignmonitorConnectorFunctions,
  ...taboolaConnectorFunctions,
  ...amazonmwsConnectorFunctions,
  ...twitterAnalyticsConnectorFunctions,
  ...amazonConnectorFunctions,
  ...snapchatConnectorFunctions,
  ...applesearchadsConnectorFunctions,
  ...facebookConnectorFunctions,
  ...hubspotConnectorFunctions,
  ...thetradedeskConnectorFunctions,
};
