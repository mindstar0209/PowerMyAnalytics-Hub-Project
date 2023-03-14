import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {WoocommerceConnector} from './connectors/woocommerce/woocommerce.connector';

export const woocommerce = new WoocommerceConnector(database(), firestore(), auth()).exports();
