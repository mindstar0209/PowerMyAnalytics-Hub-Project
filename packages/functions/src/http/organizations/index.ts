import * as cors from 'cors';
import * as express from 'express';
import * as functions from 'firebase-functions';
import {OrganizationsController} from './organizations.controller';
import {OrganizationsHandlers} from './organizations.handlers';
import {errorMiddleware} from '../middlewares/error.middleware';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {subscriptionService} from '../../services';
import {subscriptionsController} from '../subscriptions/subscriptions.controller';

const app = express();

app.use(cors({origin: true, credentials: true})); // Automatically allow cross-origin requests
app.use(anyAuthMiddleware); // Add authorization

app.get('/', OrganizationsController.list);
app.get('/lookup/:group', OrganizationsHandlers.organizationLookup, OrganizationsController.listLookup);
app.post('/:organizationId/invite', OrganizationsHandlers.invite, OrganizationsController.invite);
app.get(
  '/:organizationId/inviteIsGoogle',
  OrganizationsHandlers.inviteIsGoogle,
  OrganizationsController.inviteIsGoogle
);
app.get('/:organizationId/billing', OrganizationsHandlers.manageBilling, OrganizationsController.manageBilling);
app.get(
  '/:organizationId/invoices',
  OrganizationsHandlers.getInvoices,
  subscriptionsController.getInvoicesRequest.bind(subscriptionService)
);
app.get(
  '/:organizationId/invoices/:invoiceId',
  OrganizationsHandlers.getInvoices,
  subscriptionsController.getInvoice.bind(subscriptionService)
);
app.get(
  '/:organizationId/accounts/:provider?',
  OrganizationsHandlers.listAccounts,
  OrganizationsController.listAccounts
);
app.get('/:organizationId/jobs', OrganizationsHandlers.accountJobs, OrganizationsController.accountJobs);
app.get('/:organizationId/scopes', OrganizationsHandlers.accountScopes, OrganizationsController.accountScopes);
app.get(
  '/:organizationId/stats',
  OrganizationsHandlers.organizationStats,
  OrganizationsController.getOrganizationStats
);
app.get(
  '/:organizationId/integration/:integrationType',
  OrganizationsHandlers.manageBilling,
  OrganizationsController.getIntegrationStatus
);
app.get(
  '/:organizationId/transactions',
  OrganizationsHandlers.getInvoices,
  subscriptionsController.getTransactions.bind(subscriptionService)
);
app.get(
  '/:organizationId/transactions/:transactionId/:transactionType',
  OrganizationsHandlers.getInvoices,
  subscriptionsController.getTransaction.bind(subscriptionService)
);

app.get(
  '/:organizationId/zohoActivities',
  OrganizationsHandlers.getZohoActivities,
  subscriptionsController.getZohoActivities.bind(subscriptionService)
);
app.get(
  '/:organizationId/zohoRequests',
  OrganizationsHandlers.getZohoRequests,
  OrganizationsController.getZohoRequests
);

app.post(
  '/:organizationId/update-sql-details',
  OrganizationsHandlers.updateSQLDetails,
  OrganizationsController.updateSQLDetails
);
app.post('/:organizationId/update-usage', OrganizationsHandlers.updateUsage, OrganizationsController.updateUsage);
app.post('/:organizationId/remove-usage', OrganizationsHandlers.removeUsage, OrganizationsController.removeUsage);
app.get(
  '/:organizationId/historic-usage/:date',
  OrganizationsHandlers.historicUsage,
  OrganizationsController.getHistoricUsage
);

app.use(errorMiddleware); // Handle errors

// Expose Express API as a single Cloud Function:
const opts: functions.RuntimeOptions = {
  timeoutSeconds: 120,
  memory: '1GB',
};
export const organizationsHttp = functions.runWith(opts).https.onRequest(app);
