import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {ProvidersController} from './providers.controller';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/', ProvidersController.list);

// Expose Express API as a single Cloud Function:
export const providersHttp = functions.https.onRequest(app);
