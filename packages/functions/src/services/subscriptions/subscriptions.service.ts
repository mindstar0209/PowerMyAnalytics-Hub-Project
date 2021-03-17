import {admin} from '../../firebase';
import {OrganizationDocumentBilling, OrganizationModelBilling} from '../../../../shared/types/organization';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddlewareNoSubscriptionCheck} from '../../http/middlewares/organization.middleware';
import * as cors from 'cors';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {PricingInterface} from '../../../../shared/interfaces/zoho-subscriptions.interface';

export abstract class SubscriptionsService {
  pricing?: PricingInterface;

  constructor(protected provider: string) {
  }

  static isActive(status: string) {
    return ['live', 'trial'].indexOf(status) > -1;
  }

  static billingURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `https://hub.powermyanalytics.com/organizations/${organization.id}/billing`;
  }

  static paymentURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `${SubscriptionsService.billingURL(organization)}?manage`;
  }

  abstract createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling>;

  async getPricing(): Promise<PricingInterface> {
    if (!this.pricing) {
      // console.log('Getting pricing from database');
      const snapshot = await admin.database().ref().child('pricing').once('value');

      if (!snapshot.exists()) {
        throw new Error('Pricing plans don\'t exist');
      }
      this.pricing = snapshot.val();
    }

    return this.pricing as PricingInterface;
  }

  abstract update(organization: admin.firestore.DocumentSnapshot, addons: any): Promise<any>;

  abstract webhook(req: express.Request, res: express.Response): Promise<void>;

  abstract subscriptionEvent(req: express.Request, res: express.Response): Promise<void>;

  abstract paymentMethodChanged(req: express.Request, res: express.Response): Promise<void>;

  abstract cancel(req: express.Request, res: express.Response): Promise<void>;

  abstract pauseToggle(req: express.Request, res: express.Response): Promise<void>;

  abstract reactivate(req: express.Request, res: express.Response): Promise<void>;

  abstract removePaymentMethod(req: express.Request, res: express.Response): Promise<void>;

  abstract collectInvoicesOnDemand(req: express.Request, res: express.Response): Promise<void>;

  abstract getInvoicesRequest(req: express.Request, res: express.Response): Promise<void>;

  abstract getInvoice(req: express.Request, res: express.Response): Promise<void>;

  abstract getTransactions(req: express.Request, res: express.Response): Promise<void>;

  abstract getTransaction(req: express.Request, res: express.Response): Promise<void>;

  abstract updateOrganizationDetails(organization: FirebaseFirestore.DocumentSnapshot): Promise<void>;

  abstract getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot, addons: any[]): Promise<string>;

  abstract setSubscriptionContacts(customerId: string, subscriptionId: string, userEmails: string[]): Promise<void>;

  updateForOrganization(organization: FirebaseFirestore.DocumentSnapshot, addons: any[]) {
    return this.update(organization, addons);
  }

  exportWebhook() {
    const app = express();
    app.post('/', this.webhook.bind(this));
    app.post('/event', this.subscriptionEvent.bind(this));
    app.post('/payment-method-updated', this.paymentMethodChanged.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportCancel() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-cancel', 'Zoho Cancel Subscription')); // Track Page View
    app.get('/', this.cancel.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportPauseToggle() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-pause', 'Zoho Pause Toggle Subscription')); // Track Page View
    app.get('/', this.pauseToggle.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportReactivate() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-reactivate', 'Zoho Re-activate Subscription')); // Track Page View
    app.get('/', this.reactivate.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportRemovePaymentMethod() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-pause', 'Zoho Remove Payment Method')); // Track Page View
    app.get('/', this.removePaymentMethod.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exportCollectInvoices() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-collect-invoices', 'Zoho Collect Invoices On Demand')); // Track Page View
    app.get('/', this.collectInvoicesOnDemand.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app);
  }

  exports() {
    return {
      webhook: this.exportWebhook(),
      cancel: this.exportCancel(),
      reactivate: this.exportReactivate(),
      pauseToggle: this.exportPauseToggle(),
      removePaymentMethod: this.exportRemovePaymentMethod(),
      collectInvoices: this.exportCollectInvoices()
    };
  }
}
