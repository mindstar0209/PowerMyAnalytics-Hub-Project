import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {ConnectorsController} from './connectors.controller';
import {errorMiddleware} from '../middlewares/error.middleware';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.get('/', ConnectorsController.list);
app.get('/report-types', ConnectorsController.getReportTypes);
app.get('/connector-metadata', ConnectorsController.getConnectorMetadata);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const connectorsHttp = functions.https.onRequest(app);
