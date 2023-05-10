import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {WooCommerceConnector} from './connectors/woocommerce/woocommerce.connector';

export const woocommerce = new WooCommerceConnector(database(), firestore(), auth()).exports();
