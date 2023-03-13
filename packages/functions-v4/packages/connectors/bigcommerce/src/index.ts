import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {BigcommerceConnector} from './connectors/bigcommerce/bigcommerce.connector';

export const bigcommerce = new BigcommerceConnector(database(), firestore(), auth()).exports();
