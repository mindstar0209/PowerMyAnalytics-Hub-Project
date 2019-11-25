import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {ConnectorsController} from './connectors.controller';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/list/connectors', ConnectorsController.listConnectors);
app.get('/list/providers', ConnectorsController.listProviders);

// Expose Express API as a single Cloud Function:
export const connectorsHttp = functions.https.onRequest(app);
