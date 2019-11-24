import * as functions from 'firebase-functions';
import * as express from 'express';
import * as cors from 'cors';
import { authMiddleware } from '../middlewares/auth.middleware';

const app = express();

// Automatically allow cross-origin requests
app.use(cors({ origin: true }));

// Add middleware to authenticate requests
app.use(authMiddleware);

// build multiple CRUD interfaces:
app.get('/organizations/:organizationId/invites/:userId', (req, res) => res.send({hello: 'world'}));

// Expose Express API as a single Cloud Function:
export const http = functions.https.onRequest(app);
