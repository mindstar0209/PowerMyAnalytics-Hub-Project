import {admin} from '../../../firebase';
import {OrganizationDocumentBilling, OrganizationModelBilling, SubscriptionPlan} from '../../../../shared/types/organization';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddlewareNoSubscriptionCheck} from '../../http/middlewares/organization.middleware';
import * as cors from 'cors';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';

interface PricingInterface {
  plans: SubscriptionPlan[];
  addons: SubscriptionPlan[];
}

export abstract class SubscriptionsService {
  pricing?: PricingInterface;

  constructor(protected provider: string) {
  }

  abstract async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling>;

  static isActive(status: string) {
    return ['live', 'trial'].indexOf(status) > -1;
  }

  async getPricing(): Promise<PricingInterface> {
    if (!this.pricing) {
      const snapshot = await admin.database().ref().child('pricing').once('value');

      if (!snapshot.exists()) {
        throw new Error('Pricing plans don\'t exist');
      }
      this.pricing = snapshot.val();
    }

    return this.pricing as PricingInterface;
  }

  abstract async update(organization: admin.firestore.DocumentSnapshot, addons: any): Promise<any>;

  abstract async webhook(req: express.Request, res: express.Response): Promise<void>;
  abstract async subscriptionEvent(req: express.Request, res: express.Response): Promise<void>;
  abstract async paymentMethodChanged(req: express.Request, res: express.Response): Promise<void>;

  abstract async cancel(req: express.Request, res: express.Response): Promise<void>;
  abstract async pauseToggle(req: express.Request, res: express.Response): Promise<void>;
  abstract async reactivate(req: express.Request, res: express.Response): Promise<void>;
  abstract async removePaymentMethod(req: express.Request, res: express.Response): Promise<void>;

  abstract async getInvoicesRequest(req: express.Request, res: express.Response): Promise<void>;
  abstract async getInvoice(req: express.Request, res: express.Response): Promise<void>;

  abstract async getTransactionsRequest(req: express.Request, res: express.Response): Promise<void>;
  abstract async getTransaction(req: express.Request, res: express.Response): Promise<void>;

  abstract async updateOrganizationDetails(organization: FirebaseFirestore.DocumentSnapshot): Promise<void>;

  static billingURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `https://hub.powermyanalytics.com/organizations/${organization.id}/billing`;
  }

  static paymentURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `${SubscriptionsService.billingURL(organization)}?manage`;
  }

  abstract async getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot, addons: any[]): Promise<string>;

  abstract async setSubscriptionContacts(customerId: string, subscriptionId: string, userEmails: string[]): Promise<void>;
  
  updateForOrganization(organization: FirebaseFirestore.DocumentSnapshot, addons: any[]) {
    return this.update(organization, addons);
  }

  exportWebhook() {
    const app = express();
    app.post('/', this.webhook.bind(this));
    app.post('/event', this.subscriptionEvent.bind(this));
    app.post('/payment-method-updated', this.paymentMethodChanged.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportCancel() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-cancel', 'Zoho Cancel Subscription')); // Track Page View
    app.get('/', this.cancel.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportPauseToggle() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-pause', 'Zoho Pause Toggle Subscription')); // Track Page View
    app.get('/', this.pauseToggle.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportReactivate() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-reactivate', 'Zoho Re-activate Subscription')); // Track Page View
    app.get('/', this.reactivate.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportRemovePaymentMethod() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-pause', 'Zoho Remove Payment Method')); // Track Page View
    app.get('/', this.removePaymentMethod.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exports() {
    return {
      webhook: this.exportWebhook(),
      cancel: this.exportCancel(),
      reactivate: this.exportReactivate(),
      pauseToggle: this.exportPauseToggle(),
      removePaymentMethod: this.exportRemovePaymentMethod()
    };
  }
}
