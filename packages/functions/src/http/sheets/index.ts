import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import {SheetsController} from './sheets.controller';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {optionalMiddleware} from '../middlewares/optional.middleware';
import {organizationMiddleware} from '../middlewares/organization.middleware';
import {applicationMiddleware} from '../middlewares/application.middleware';

const app = express();
app.use(cors({origin: true}));
app.use(optionalMiddleware(anyAuthMiddleware));  // Add authorization if exists
app.use(optionalMiddleware(organizationMiddleware));  // Add organization if exists
app.use(optionalMiddleware(applicationMiddleware));  // Add application if exists

app.get('/', SheetsController.list);
app.get('/tracking', SheetsController.organizationTracking);
app.get('/templates', SheetsController.getTemplates);
app.get('/filters', SheetsController.getFilters);
app.post('/filters/update', SheetsController.updateFilter);
app.delete('/filters/delete/:id', SheetsController.deleteFilter);
app.post('/:spreadsheetId/usage', SheetsController.updateUsage);
app.post('/:spreadsheetId/trigger', SheetsController.updateTrigger);

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const sheetsHttp = functions.https.onRequest(app);
