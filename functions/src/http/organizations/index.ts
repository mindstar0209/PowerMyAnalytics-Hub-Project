import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import { authMiddleware } from '../middlewares/auth.middleware';
import { organizationMiddleware } from '../middlewares/organization.middleware';
import { OrganizationsController } from './organizations.controller';
import { RequestValidator } from '../request.validator';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({ origin: true }));

// Add middleware to authenticate requests
app.use(authMiddleware);
app.use(organizationMiddleware);

// build multiple CRUD interfaces:
app.post('/organizations/:organizationId/invite', RequestValidator.invite, OrganizationsController.invite);

// Expose Express API as a single Cloud Function:
export const organizationsHttp = functions.https.onRequest(app);
