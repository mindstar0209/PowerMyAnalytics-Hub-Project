import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {EmailsController} from './emails.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {optionalMiddleware} from '../middlewares/optional.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';

const app = express();
app.use(cors({origin: true}));
app.use(optionalMiddleware(anyAuthMiddleware));  // Add authorization if exists

app.post('/test', EmailsController.testEmail);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const emailsHttp = functions.https.onRequest(app);
