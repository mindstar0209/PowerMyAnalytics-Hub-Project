import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import * as dummyConnectorFunctions from '@pma-functions/connectors-dummy';
import * as mailchimpConnectorFunctions from '@pma-functions/connectors-mailchimp';
import * as criteoConnectorFunctions from '@pma-functions/connectors-criteo';
import * as pinterestAdsConnectorFunctions from '@pma-functions/connectors-pinterest';
import * as adrollConnectorFunctions from '@pma-functions/connectors-adroll';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
export * from '@pma-functions/monitoring';

export const connectors = {
  ...dummyConnectorFunctions,
  ...mailchimpConnectorFunctions,
  ...criteoConnectorFunctions,
  ...pinterestAdsConnectorFunctions,
  ...adrollConnectorFunctions,
};
