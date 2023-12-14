import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {errorMiddleware} from '../middlewares/error.middleware';
import {ShareASaleController} from './share-a-sale.controller';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// build multiple CRUD interfaces:
app.locals.lockList = 'test';
app.post('/request-buffer', ShareASaleController.handleRequest);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const shareASaleHttp = functions.https.onRequest(app);
