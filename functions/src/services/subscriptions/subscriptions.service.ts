import {admin} from '../../../firebase';
import {OrganizationDocumentBilling, OrganizationDocumentConnection, OrganizationModelBilling} from '../../../../shared/types/organization';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {anyAuthMiddleware} from '../../http/middlewares/auth.middleware';
import {organizationMiddlewareNoSubscriptionCheck} from '../../http/middlewares/organization.middleware';
import * as cors from 'cors';

export abstract class SubscriptionsService {
  constructor(protected provider: string) {
  }

  abstract async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling>;

  static isActive(status: string) {
    return ['live', 'trial'].indexOf(status) > -1;
  }

  abstract async update(organization: admin.firestore.DocumentSnapshot, volume: number, addons: { [key: string]: number }): Promise<any>;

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
    const connections: Dictionary<OrganizationDocumentConnection> = organization.get('connections') || {};

    // How much do we need to charge for each used connection?
    const addons: { [key: string]: number } = {};
    Object.entries(connections).forEach(([connectionId, connection]) => {
      const usage = connection.usage || {};
      Object.keys(usage).forEach(connectorKey => {
        const upperKey = connectorKey.toUpperCase();
        if (!(upperKey in addons)) {
          addons[upperKey] = 0;
        }
        addons[upperKey] += Object.keys(usage[connectorKey]).length;
      });
    });

    // Group addons by connector base name
    const grouped: { [key: string]: number } = {};
    Object.keys(addons).forEach(connectorKey => {
      const groupedName = connectorKey.split('_')[0];
      if (!(groupedName in grouped)) {
        grouped[groupedName] = 0;
      }
      grouped[groupedName] = Math.max(grouped[groupedName], addons[connectorKey]);
    });

    const volume = Object.keys(grouped).map(k => grouped[k]).reduce((a, b) => a + b, 0);

    const allAddons = {...addons, ...grouped};
    Object.keys(allAddons).forEach(k => {
      if (allAddons[k] === 0) {
        delete allAddons[k];
      }
    });

    return this.update(organization, volume, allAddons);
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
