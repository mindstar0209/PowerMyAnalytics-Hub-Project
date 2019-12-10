import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {OrganizationsController} from './organizations.controller';
import {OrganizationsHandlers} from './organizations.handlers';

const app = express();

app.use(cors({origin: true})); // Automatically allow cross-origin requests

app.post('/:organizationId/invite', OrganizationsHandlers.invite, OrganizationsController.invite);
app.get('/', OrganizationsHandlers.list, OrganizationsController.list);
app.get('/:organizationId/accounts/:provider', OrganizationsHandlers.listAccounts, OrganizationsController.listAccounts);

// Expose Express API as a single Cloud Function:
export const organizationsHttp = functions.https.onRequest(app);
