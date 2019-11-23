import fetch from 'node-fetch';
import {admin} from '../../../firebase';
import {ZohoSubscriptionsServiceConfig, ZohoSubscriptionsServiceConfigModel} from '../../config/zoho';
import {SubscriptionsService} from './subscriptions.service';
import {
  ZohoCustomersResponse,
  ZohoResponse,
  ZohoSubscription, ZohoSubscriptionAddon, ZohoSubscriptionResponse
} from '../../../../shared/interfaces/zoho-subscriptions.interface';
import {OrganizationModelBilling} from '../../../../shared/models/organization.model';
import {OrganizationDocumentBilling} from '../../../../shared/documents/organization.document';


class CodedError extends Error {
  constructor(code: number, message: string) {
    super(`Code: ${code}; Message: ${message}`);
  }
}


export class ZohoSubscriptionsService extends SubscriptionsService {

  constructor(private config: ZohoSubscriptionsServiceConfigModel) {
    super('zoho');
  }

  /**
   * Makes a general request to Zoho Subscriptions
   */
  async request<T = ZohoResponse>(endPoint: string, method = 'GET', body: any = undefined): Promise<T> {
    console.info('Requesting ZOHO', endPoint, method, body);

    const res = await fetch(this.config.api + endPoint, {
      method: method,
      body: JSON.stringify(body),
      headers: {
        'Authorization': 'Zoho-authtoken ' + this.config.authToken,
        'X-com-zoho-subscriptions-organizationid': this.config.organizationId,
        'Content-Type': 'application/json'
      },
    });

    const json: ZohoResponse = await res.json();
    if (json.code !== 0) {
      throw new CodedError(json.code, method + ' ' + endPoint + ' - ' + json.message);
    }
    return res as unknown as T;
  }

  async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling> {
    if (!user.email) {
      throw new Error('Can not create subscription without user having email');
    }

    // Body for creating a subscription
    const body: Partial<ZohoSubscription> = {
      plan: {
        plan_code: this.config.planCode.monthly
      },
      addons: [{
        addon_code: this.config.paymentAddon,
        quantity: 1
      }]
    };

    // Escape the email address as ZOHO can't handle these characters..
    const escapedEmail = user.email.replace(/[\%]/g, '');

    // Check if a user with this email already exists
    const {customers} = await this.request<ZohoCustomersResponse>('customers/?email=' + encodeURIComponent(escapedEmail));
    if (customers.length > 0) {
      body.customer_id = customers[0].customer_id;
    } else {
      body.customer = {
        display_name: user.displayName || 'No Display Name',
        email: escapedEmail
      };
    }

    // Create the subscription
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions', 'POST', body);
    return {
      provider: this.provider,
      customerId: <string>subscription.customer.customer_id,
      subscriptionId: subscription.subscription_id,
      status: subscription.status,
      planType: 'monthly',
      lastBilling: {
        amount: 0,
        date: new Date(subscription.last_billing_at)
      },
      nextBilling: {
        amount: subscription.amount,
        date: new Date(subscription.next_billing_at)
      }
    };
  }

  private async get(subscriptionId: string): Promise<ZohoSubscription> {
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + subscriptionId);
    return subscription;
  }

  async update(organization: admin.firestore.DocumentSnapshot, volume: number, addons: { [key: string]: number }): Promise<any> {
    // Get subscription information
    const billing = <OrganizationDocumentBilling>organization.get('billing');
    const currentSubscription = await this.get(billing.subscriptionId);

    // Can't update Zoho if subscription isn't active
    if (!SubscriptionsService.isActive(currentSubscription.status)) {
      console.log('Skipping as status is', currentSubscription.status);
      return;
    }

    const volumeAddon: ZohoSubscriptionAddon = {addon_code: billing.planType + '_volume', quantity: volume};
    const addonsArray: ZohoSubscriptionAddon[] = Object.keys(addons).map(k => ({
      addon_code: k,
      quantity: addons[k]
    }));

    const updateBody: any = {
      end_of_term: currentSubscription.status !== 'trial',
      plan: {
        plan_code: this.config.planCode[billing.planType],
        trial_days: currentSubscription.trial_remaining_days
      },
      addons: addonsArray.concat([volumeAddon]),
      custom_fields: [{
        label: 'Payment URL',
        value: SubscriptionsService.paymentURL(organization)
      }]
    };

    // Update subscription with new addons
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + billing.subscriptionId, 'PUT', updateBody);
    return subscription;
  }
}

export const subscriptionService: SubscriptionsService = new ZohoSubscriptionsService(ZohoSubscriptionsServiceConfig);
