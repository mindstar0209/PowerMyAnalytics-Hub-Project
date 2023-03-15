import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {WoocommerceConnector} from './connectors/woocommerce/woocommerce.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {WoocommerceAuth} from './auth/woocommerce.auth';

const providerAuth = new WoocommerceAuth();

const woocommerceConnector = new WoocommerceConnector(database(), firestore(), auth()).exports();
const woocommerceConnectorScheduler = new ConnectorScheduler(woocommerceConnector, database(), firestore(), storage());

export const woocommerce = {
  auth: providerAuth.exports(),

  woocommerce: {
    http: woocommerceConnector.exports(),
    scheduler: woocommerceConnectorScheduler.exports(),
  },
};
