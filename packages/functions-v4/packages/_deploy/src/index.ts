import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import * as dummyConnectorFunctions from '@pma-functions/connectors-dummy';
import * as mailchimpConnectorFunctions from '@pma-functions/connectors-mailchimp';
import * as criteoConnectorFunctions from '@pma-functions/connectors-criteo';
import * as shopifyConnectorFunctions from '@pma-functions/connectors-shopify';
import * as bingConnectorFunctions from '@pma-functions/connectors-microsoft';
import * as shareasaleConnectorFunctions from '@pma-functions/connectors-shareasale';
import * as adrollConnectorFunctions from '@pma-functions/connectors-adroll';
import * as ebayConnectorFunctions from '@pma-functions/connectors-ebay';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
export * from '@pma-functions/monitoring';

export const connectors = {
  ...dummyConnectorFunctions,
  ...mailchimpConnectorFunctions,
  ...criteoConnectorFunctions,
  ...shopifyConnectorFunctions,
  ...bingConnectorFunctions,
  ...shareasaleConnectorFunctions,
  ...adrollConnectorFunctions,
  ...ebayConnectorFunctions,
};
