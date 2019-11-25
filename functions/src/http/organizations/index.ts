import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import { authMiddleware } from '../middlewares/auth.middleware';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsValidations } from './organizations.validator';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({origin: true}));

// Add middleware to authenticate requests
app.use(authMiddleware);

// build multiple CRUD interfaces:
app.post('/:organizationId/invite', OrganizationsValidations.invite, OrganizationsController.invite);

// Expose Express API as a single Cloud Function:
export const organizationsHttp = functions.https.onRequest(app);
