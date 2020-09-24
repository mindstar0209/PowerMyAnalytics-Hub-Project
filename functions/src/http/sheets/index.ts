import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {SheetsController} from './sheets.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';

const app = express();
app.use(cors({origin: true}));
app.use(anyAuthMiddleware); // Add authorization

app.get('/getAll', SheetsController.getAll);
app.get('/getFromTrigger', SheetsController.getFromTrigger);
app.get('/getFromSpreadsheet', SheetsController.getFromSpreadsheet);
app.post('/update', SheetsController.update);
app.post('/delete', SheetsController.delete);

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const sheetsHttp = functions.https.onRequest(app);
