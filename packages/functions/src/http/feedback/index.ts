import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {FeedbackController} from './feedback.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

app.use(anyAuthMiddleware); // Add authorization
app.post('/create-ticket', FeedbackController.createTicket);
app.post('/create-survey-response', FeedbackController.createSurveyResponse);
app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const feedbackHttp = functions.https.onRequest(app);
