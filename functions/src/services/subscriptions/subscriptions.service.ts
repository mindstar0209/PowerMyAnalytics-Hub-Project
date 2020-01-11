import {admin} from '../../../firebase';
import {OrganizationDocumentBilling, OrganizationDocumentConnection, OrganizationModelBilling} from '../../../../shared/types/organization';

export abstract class SubscriptionsService {
  constructor(protected provider: string) {
  }

  abstract async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling>;

  static isActive(status: string) {
    return ['live', 'trial'].indexOf(status) > -1;
  }

  abstract async update(organization: admin.firestore.DocumentSnapshot, volume: number, addons: { [key: string]: number }): Promise<any>;

  static paymentURL(organization: admin.firestore.DocumentSnapshot) {
    return 'TODO' + 'pay'
  }

  abstract async getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot): Promise<string>;

  updateForOrganization(organization: admin.firestore.DocumentSnapshot) {
    const connections: Map<string, OrganizationDocumentConnection> = organization.get('connections');

    // How much do we need to charge for each used connection?
    const addons: { [key: string]: number } = {};
    connections.forEach(({type, usage}) => {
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
      grouped[groupedName] = Math.max(grouped[groupedName], grouped[connectorKey]);
    });

    const volume = Object.keys(grouped).map(k => grouped[k]).reduce((a, b) => a + b, 0);

    return this.update(organization, volume, {...addons, ...grouped});
  }
}
