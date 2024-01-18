import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {FeedbackController} from './feedback.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';

const app = express();

app.use(cors({origin: true}));

app.use(anyAuthMiddleware);
app.post('/create-ticket', FeedbackController.createTicket);
app.post('/create-survey-response', FeedbackController.createSurveyResponse);
app.use(errorMiddleware);

export const feedbackHttp = functions.https.onRequest(app);
