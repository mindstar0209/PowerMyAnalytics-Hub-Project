import {admin} from '../../../firebase';
import {OrganizationDocumentBilling, OrganizationModelBilling, SubscriptionPlan} from '../../../../shared/types/organization';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddlewareNoSubscriptionCheck} from '../../http/middlewares/organization.middleware';
import * as cors from 'cors';

export abstract class SubscriptionsService {
  plans?: SubscriptionPlan[];

  constructor(protected provider: string) {
  }

  abstract async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling>;

  static isActive(status: string) {
    return ['live', 'trial'].indexOf(status) > -1;
  }

  async getPlans(): Promise<SubscriptionPlan[]> {
    if (!this.plans) {
      const snapshot = await admin.database().ref().child('pricing').child('plans').once('value');

      if (!snapshot.exists()) {
        throw new Error('Pricing plans don\'t exist');
      }
      this.plans = snapshot.val();
    }

    return this.plans as SubscriptionPlan[];
  }

  abstract async update(organization: admin.firestore.DocumentSnapshot): Promise<any>;

  abstract async webhook(req: express.Request, res: express.Response): Promise<void>;

  abstract async cancel(req: express.Request, res: express.Response): Promise<void>;

  abstract async getInvoicesRequest(req: express.Request, res: express.Response): Promise<void>;

  abstract async getInvoice(req: express.Request, res: express.Response): Promise<void>;

  abstract async updateOrganizationDetails(organization: FirebaseFirestore.DocumentSnapshot): Promise<void>;

  static billingURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `https://hub.powermyanalytics.com/organizations/${organization.id}/billing`;
  }

  static paymentURL(organization: FirebaseFirestore.DocumentSnapshot): string {
    return `${SubscriptionsService.billingURL(organization)}?manage`;
  }

  abstract async getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot): Promise<string>;

  updateForOrganization(organization: FirebaseFirestore.DocumentSnapshot) {
    return this.update(organization);
  }

  exportWebhook() {
    const app = express();
    app.post('/', this.webhook.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exportCancel() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.get('/', this.cancel.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.https.onRequest(app)
  }

  exports() {
    return {
      webhook: this.exportWebhook(),
      cancel: this.exportCancel(),
    };
  }
}
