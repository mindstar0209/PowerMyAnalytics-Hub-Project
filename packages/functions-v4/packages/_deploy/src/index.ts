import {firestore} from '@pma-functions/core/src/firebase';
import {servicesInitFirebase} from '@pma-functions/core/src/services';

servicesInitFirebase(firestore());

export * from '@pma-functions/templates';
import * as dummyConnectorFunctions from '@pma-functions/connectors-dummy';

export const connectors = {
  ...dummyConnectorFunctions,
};
