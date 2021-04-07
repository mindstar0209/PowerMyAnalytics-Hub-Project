import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {OrganizationsController} from './organizations.controller';
import {OrganizationsHandlers} from './organizations.handlers';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {subscriptionService} from '../../services/subscriptions/zoho.service';

const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization

app.get('/', OrganizationsController.list);
app.post('/:organizationId/invite', OrganizationsHandlers.invite, OrganizationsController.invite);
app.get('/:organizationId/billing', OrganizationsHandlers.manageBilling, OrganizationsController.manageBilling);
app.get('/:organizationId/invoices', OrganizationsHandlers.getInvoices, subscriptionService.getInvoicesRequest.bind(subscriptionService));
app.get('/:organizationId/invoices/:invoiceId', OrganizationsHandlers.getInvoices, subscriptionService.getInvoice.bind(subscriptionService));
app.get('/:organizationId/accounts/:provider', OrganizationsHandlers.listAccounts, OrganizationsController.listAccounts);
app.get('/:organizationId/integration/:integrationType', OrganizationsHandlers.manageBilling, OrganizationsController.getIntegrationStatus);
app.get('/:organizationId/transactions', OrganizationsHandlers.getInvoices, subscriptionService.getTransactions.bind(subscriptionService));
app.get('/:organizationId/transactions/:transactionId/:transactionType', OrganizationsHandlers.getInvoices, subscriptionService.getTransaction.bind(subscriptionService));

app.post('/:organizationId/update-sql-details', OrganizationsHandlers.updateSQLDetails, OrganizationsController.updateSQLDetails);
app.post('/:organizationId/update-usage', OrganizationsHandlers.updateUsage, OrganizationsController.updateUsage);

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
export const organizationsHttp = functions.https.onRequest(app);
