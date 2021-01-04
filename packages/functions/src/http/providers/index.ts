import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {ProvidersController} from './providers.controller';
import {errorMiddleware} from '../middlewares/error.middleware';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/', ProvidersController.list);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const providersHttp = functions.https.onRequest(app);
