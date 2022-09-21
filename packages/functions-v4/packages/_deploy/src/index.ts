import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import * as dummyConnectorFunctions from '@pma-functions/connectors-dummy';
import * as mailchimpConnectorFunctions from '@pma-functions/connectors-mailchimp';
import * as criteoConnectorFunctions from '@pma-functions/connectors-criteo';
import * as pinterest_adsConnectorFunctions from '@pma-functions/connectors-pinterest';
import * as pinterest_adsConnectorFunctions from '@pma-functions/connectors-pinterest';
import * as pinterest_adsConnectorFunctions from '@pma-functions/connectors-pinterest';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
export * from '@pma-functions/monitoring';

export const connectors = {
  ...dummyConnectorFunctions,
  ...mailchimpConnectorFunctions,
  ...criteoConnectorFunctions,
  ...pinterest_adsConnectorFunctions,
  ...pinterest_adsConnectorFunctions,
};
