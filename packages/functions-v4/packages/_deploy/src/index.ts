import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import * as dummyConnectorFunctions from '@pma-functions/connectors-dummy';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
export * from '@pma-functions/monitoring';

export const connectors = {
  ...dummyConnectorFunctions,
};
