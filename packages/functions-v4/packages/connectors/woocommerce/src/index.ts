import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {WooCommerceAuth} from './auth/woocommerce.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {WooCommerceConnector} from './connectors/woocommerce/woocommerce.connector';

const providerAuth = new WooCommerceAuth();

const wooCommerceConnector = new WooCommerceConnector(database(), firestore(), auth());
const wooCommerceConnectorScheduler = new ConnectorScheduler(wooCommerceConnector, database(), firestore(), storage());

export const woocommerce = {
  auth: providerAuth.exports(),

  woocommerce: {
    http: wooCommerceConnector.exports(),
    scheduler: wooCommerceConnectorScheduler.exports(),
  },
};
