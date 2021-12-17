import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {errorMiddleware} from '../middlewares/error.middleware';
import {DestinationsController} from './destinations.controller';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/', DestinationsController.list);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const destinationsHttp = functions.https.onRequest(app);
