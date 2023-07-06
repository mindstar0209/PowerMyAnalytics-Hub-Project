import {DocumentSnapshot} from '@firebase/firestore-types';
import {OrganizationDocument} from '@pma/shared/types/organization';

export class SubscriptionsService {
  static isActive(status: string) {
    return ['live', 'trial'].includes(status);
  }

  static billingURL(organization: DocumentSnapshot<OrganizationDocument>): string {
    return `https://hub.powermyanalytics.com/organizations/${organization.id}/billing`;
  }

  static paymentURL(organization: DocumentSnapshot<OrganizationDocument>): string {
    return `${SubscriptionsService.billingURL(organization)}?manage`;
  }
}
