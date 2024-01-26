import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {AffiliatesController} from './affiliates.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';

const app = express();

app.use(cors({origin: true}));

app.use(anyAuthMiddleware);
app.post('/get-sscid', AffiliatesController.getClickId);
app.post('/new', AffiliatesController.newTransaction);
app.use(errorMiddleware);

export const affiliatesHttp = functions.https.onRequest(app);
