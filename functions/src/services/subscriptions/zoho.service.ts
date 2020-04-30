import fetch from 'node-fetch';
import {admin, defaultBucket} from '../../../firebase';
import {zohoSubscriptionsServiceConfig, ZohoSubscriptionsServiceConfig} from '../../config/zoho';
import {SubscriptionsService} from './subscriptions.service';
import {ZohoCustomersResponse, ZohoHostedPageResponse, ZohoInvoice, ZohoInvoicesResponse, ZohoResponse, ZohoSubscription, ZohoSubscriptionAddon, ZohoSubscriptionResponse} from '../../../../shared/interfaces/zoho-subscriptions.interface';
import {OrganizationBilling, OrganizationBillingPlanType, OrganizationDocumentBilling, OrganizationModelBilling, OrganizationModelBillingDetails} from '../../../../shared/types/organization';
import {BadRequestError, CodedError, ServerError} from '../../utils/errors/errors';
import {OrganizationsService} from '../organizations/organizations.service';
import * as express from 'express';


const dunningStatuses = new Set(['unpaid', 'dunning', 'overdue', 'partiallypaid']);

// import {analytics} from "firebase";

export class ZohoSubscriptionsService extends SubscriptionsService {

  constructor(private config: ZohoSubscriptionsServiceConfig) {
    super('zoho');
  }

  private getHeaders() {
    return {
      'Authorization': 'Zoho-authtoken ' + this.config.authToken,
      'X-com-zoho-subscriptions-organizationid': this.config.organizationId,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Makes a general request to Zoho Subscriptions
   */
  async request<T = ZohoResponse>(endPoint: string, method = 'GET', body: any = undefined, paginate?: string, page: number = 1, retries: number = 5): Promise<T> {
    console.info('Requesting ZOHO', endPoint, method, body, paginate, page);

    let url = this.config.api + endPoint;
    url += endPoint.indexOf('?') > -1 ? '&' : '?';
    url += 'page=' + page;

    const res = await fetch(url, {
      method: method,
      body: JSON.stringify(body),
      headers: this.getHeaders()
    });

    const json: ZohoResponse = await res.json();
    if (json.code !== 0) {
      if (json.code === 1000 && retries) { // The requested action could not be completed. Please try again.
        return this.request<T>(endPoint, method, body, paginate, page, retries - 1);
      }
      throw new CodedError(json.code, method + ' ' + endPoint + ' - ' + json.message);
    }

    if (paginate) {
      if (json.page_context && json.page_context.has_more_page) {
        const next = await this.request<T>(endPoint, method, body, paginate, page + 1);
        (json as any)[paginate] = (json as any)[paginate].concat((next as any)[paginate]);
      }
    }

    return json as unknown as T;
  }

  private createBilling(subscription: ZohoSubscription, planType: OrganizationBillingPlanType): Omit<OrganizationBilling, 'lastBilling'> {
    return {
      provider: this.provider,
      customerId: <string>subscription.customer.customer_id,
      subscriptionId: subscription.subscription_id,
      status: subscription.status,
      planType: planType,
      nextBilling: {
        amount: subscription.amount || 0,
        date: subscription.next_billing_at ? new Date(subscription.next_billing_at) : null
      }
    };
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
    const billing = this.createBilling(subscription, 'monthly') as OrganizationModelBilling;
    billing.lastBilling = {
      amount: 0,
      date: new Date()
    };
    return billing;
  }

  async updateOrganizationDetails(organizationSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const billing: OrganizationModelBilling = organizationSnapshot.get('billing');

    const details: OrganizationModelBillingDetails = organizationSnapshot.get('details');
    const address = {
      billing_address: {
        street: details.streetAddress,
        city: details.city,
        state: details.state,
        zip: details.zip,
        country: details.country,
      }
    };

    // Update Customer
    await this.request(`customers/${billing.customerId}`, 'PUT', {
      phone: details.phoneNumber,
      company_name: details.companyName || organizationSnapshot.get('name'),
      // website: details.website,
      ...address,
      custom_fields: [
        {label: 'VAT #', value: details.VAT}
      ]
    });

    // Update Invoices
    const invoices = await this.getInvoices(organizationSnapshot);
    await Promise.all(invoices.map(async invoice => {
      await this.request(`invoices/${invoice.invoice_id}/address`, 'PUT', address);

      // Delete cached PDF
      const filePath = `invoices/${invoice.invoice_id}.pdf`;
      const file = defaultBucket.file(filePath);
      const [exists] = await file.exists();
      if (exists) {
        await file.delete();
      }
    }));
  }

  private async getScheduledChangesAmount(subscriptionId: string) {
    try {
      const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + subscriptionId + '/scheduledchanges');
      return subscription.amount;
    } catch (e) {
    }
    return null;
  }

  private async updateOrganizationBilling(subscription: ZohoSubscription, organizationSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const currentBilling: OrganizationDocumentBilling = organizationSnapshot.get('billing');

    if (subscription.end_of_term) {
      const scheduledAmount = await this.getScheduledChangesAmount(subscription.subscription_id);
      if (scheduledAmount) {
        subscription.amount = scheduledAmount;
      }
    }

    const updateBody = {
      billing: {
        ...this.createBilling(subscription, currentBilling.planType),
        lastBilling: {
          amount: currentBilling.lastBilling.amount,
          date: subscription.last_billing_at ? new Date(subscription.last_billing_at) : currentBilling.lastBilling.date
        }
      }
    };

    console.log('Updating organization billing', updateBody);

    return OrganizationsService.update(organizationSnapshot.ref.id, updateBody);
  }

  private async get(subscriptionId: string, organizationSnapshot?: FirebaseFirestore.DocumentSnapshot): Promise<ZohoSubscription> {
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + subscriptionId);

    if (organizationSnapshot) {
      await this.updateOrganizationBilling(subscription, organizationSnapshot);
    }

    return subscription;
  }

  async getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const zohoSubscription = await this.get(billing.subscriptionId, organizationSnapshot);
    const billingUrl = SubscriptionsService.billingURL(organizationSnapshot);

    try {
      if (zohoSubscription.status === 'live') {
        throw new CodedError(107410, 'Subscription downgrades aren\'t permitted through Hosted pages.')
      }

      const {hostedpage} = await this.request<ZohoHostedPageResponse>('hostedpages/updatesubscription', 'POST', {
        subscription_id: billing.subscriptionId,
        auto_collect: true,
        plan: {
          plan_code: this.config.planCode[billing.planType],
          trial_days: zohoSubscription.trial_remaining_days || 0
        },
        addons: zohoSubscription.addons.map(a => ({addon_code: a.addon_code, quantity: a.quantity})),
        redirect_url: billingUrl
      });
      return hostedpage.url;
    } catch (e) {
      if (e.code === 26005 ||
        e.code === 107410) { // Subscription downgrades aren't permitted through Hosted pages.
        const {hostedpage} = await this.request<ZohoHostedPageResponse>('hostedpages/updatecard', 'POST', {
          subscription_id: billing.subscriptionId,
          auto_collect: true,
          redirect_url: billingUrl
        });
        return hostedpage.url;
      }

      throw e;
    }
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

    const volumeAddon: ZohoSubscriptionAddon = {
      addon_code: (billing.planType + '_volume').toUpperCase(),
      quantity: Math.max(volume, 1)
    };
    console.log({volumeAddon});

    const addonsArray: ZohoSubscriptionAddon[] = Object.keys(addons).map(k => ({
      addon_code: k,
      quantity: addons[k]
    }));
    console.log({addonsArray});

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

  async cancel(req: express.Request, res: express.Response) {
    const subscriptionId = req.organizationSnapshot.get('billing').subscriptionId;
    const {subscription} = await this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/cancel`, 'POST');
    await this.updateOrganizationBilling(subscription, req.organizationSnapshot);
    res.status(201).send('');
  }

  async webhook(req: express.Request, res: express.Response) {
    console.log('Zoho Webhook', JSON.stringify(req.body));

    const subscription: ZohoSubscription = req.body.subscription;
    if (!subscription) {
      throw new ServerError('No subscription for event')
    }

    const subscriptionId = subscription.subscription_id;
    const organization = await OrganizationsService.getBySubscriptionId(subscriptionId);
    await this.updateOrganizationBilling(subscription, organization);

    // Collect invoices of dunning users when adding a credit card
    if (dunningStatuses.has(subscription.status) && subscription.card) {
      const invoices = await this.getInvoices(organization);
      await Promise.all(invoices.map(async inv => {
        if (dunningStatuses.has(inv.status)) {
          console.log('Collecting ibusiness_management voice', inv);
          await this.request(`/invoices/${inv.invoice_id}/collect`, 'POST');
        }
      }));
    }


    // Send to Analytics.
    // const eventParams = {
    //   'zoho_subscription_id': subscriptionId,
    //   'zoho_plan_code': (subscription.plan.plan_code) ? subscription.plan.plan_code : 'undefined',
    //   'hub_organization_id': (organization.id) ? organization.id : 'undefined',
    //   'zoho_customer_id': (subscription.customer.customer_id) ? subscription.customer.customer_id : 'undefined',
    //   'zoho_subscription_status': (subscription.status) ? subscription.status : 'undefined',
    //   'zoho_subscription_amount': (subscription.amount) ? subscription.amount : '0',
    // };
    // analytics().logEvent('[Zoho] Update Subscription', eventParams);

    res.send('').status(201);
  }

  async getInvoices(organizationSnapshot: admin.firestore.DocumentSnapshot): Promise<ZohoInvoice[]> {
    const billing: OrganizationDocumentBilling = organizationSnapshot.get('billing');

    const {invoices} = await this.request<ZohoInvoicesResponse>('invoices/?subscription_id=' + billing.subscriptionId, 'GET', undefined, 'invoices');
    return invoices;
  }

  async getInvoicesRequest(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const invoices = await this.getInvoices(req.organizationSnapshot);

    // Update last billing amount
    const lastPaidInvoice = invoices.find(invoice => invoice.status === 'paid');
    if (lastPaidInvoice) {
      if (billing.lastBilling.amount !== lastPaidInvoice.total) {
        await OrganizationsService.update(req.organizationSnapshot.id, {'billing.lastBilling.amount': lastPaidInvoice.total})
      }
    }

    res.json(invoices);

  }

  async getInvoice(req: express.Request, res: express.Response) {
    const invoiceId = req.params.invoiceId;
    if (!invoiceId) {
      throw new BadRequestError('No invoiceId for request');
    }

    const filePath = `invoices/${req.params.invoiceId}.pdf`;
    const file = defaultBucket.file(filePath);

    // const [exists] = await file.exists(); // TODO perhaps make this more reliable by listening to when an invoice changes
    const exists = false;

    if (!exists) {
      // As the Zoho page can't be embedded, lets save the HTML
      const pdfUrl = `${this.config.api}invoices/${req.params.invoiceId}?accept=pdf`;

      const proxy = await fetch(pdfUrl, {
        headers: {
          ...this.getHeaders(),
          Accept: 'application/pdf'
        }
      });
      await file.save(await proxy.buffer(), {contentType: 'application/pdf'});
    }

    res.json({path: filePath});
  }
}

export const subscriptionService: SubscriptionsService = new ZohoSubscriptionsService(zohoSubscriptionsServiceConfig);
