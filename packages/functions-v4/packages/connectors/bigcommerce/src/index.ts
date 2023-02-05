import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {BigCommerceConnector} from './connectors/bigcommerce/bigcommerce.connector';

export const bigcommerce = new BigCommerceConnector(database(), firestore(), auth()).exports();
