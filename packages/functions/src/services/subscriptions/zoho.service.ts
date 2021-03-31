import fetch from 'node-fetch';
import {admin, defaultBucket} from '../../firebase';
import {zohoSubscriptionsServiceConfig, ZohoSubscriptionsServiceConfig} from '../../config/zoho';
import {SubscriptionsService} from './subscriptions.service';
import {TransactionType, ZohoCustomer, ZohoCustomerCardsResponse, ZohoCustomerContact, ZohoCustomerContactResponse, ZohoCustomerContactsResponse, ZohoCustomerCreditCard, ZohoCustomerResponse, ZohoCustomersResponse, ZohoCustomerTransaction, ZohoCustomerTransactionsResponse, ZohoHostedPageResponse, ZohoInvoice, ZohoInvoicesResponse, ZohoResponse, ZohoSubscription, ZohoSubscriptionEvent, ZohoSubscriptionResponse} from '../../../../shared/interfaces/zoho-subscriptions.interface';
import {OrganizationBilling, OrganizationBillingDetails, OrganizationDocument, OrganizationDocumentBilling, OrganizationModelBilling} from '../../../../shared/types/organization';
import {BadRequestError, CodedError, ServerError} from '../../utils/errors/errors';
import {OrganizationsService} from '../organizations/organizations.service';
import {Analytics} from '../../utils/ga/ga';
import * as express from 'express';
import {ItemParams, TransactionParams} from 'universal-analytics';
import {EmailsService} from '../emails.service';
import {wait} from '../../../../shared/utils/wait/wait';
import {mysqlDate, toShortISO} from '../../../../shared/utils/date/date';
import {SystemLogsService} from '../system-logs/system-logs.service';

const dunningStatuses = new Set(['unpaid', 'dunning', 'overdue', 'partiallypaid']);

export class ZohoSubscriptionsService extends SubscriptionsService {

  constructor(private config: ZohoSubscriptionsServiceConfig) {
    super('zoho');
  }

  /**
   * Makes a general request to Zoho Subscriptions
   */
  async request<T = ZohoResponse>(endPoint: string, method = 'GET', body: any = undefined, paginate?: string, page = 1, retries = 5): Promise<T> {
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
    // console.log('ZohoResponse:', json);

    if (json.code !== 0) {
      if (json.code === 1000 && retries) { // The requested action could not be completed. Please try again.
        await wait(1000);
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

  async createForUser(user: admin.auth.UserRecord): Promise<OrganizationModelBilling> {
    if (!user.email) {
      throw new Error('Can not create subscription without user having email');
    }

    // Body for creating a subscription
    const body: Partial<ZohoSubscription> = {plan: {plan_code: this.config.defaultPlan}};

    // Escape the email address as ZOHO can't handle these characters..
    const escapedEmail = user.email.replace(/[%]/g, '');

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
    const billing = this.createBilling(subscription, this.config.defaultPlan, {}, [user.uid]) as OrganizationModelBilling;
    billing.lastBilling = {
      amount: 0,
      date: new Date()
    };
    return billing;
  }

  async updateOrganizationDetails(organizationSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const billing: OrganizationModelBilling = organizationSnapshot.get('billing');

    const sanitize = (str: string) => (str || '').replace(/[^a-zA-Z0-9 -]/g, '');

    const details: OrganizationBillingDetails = organizationSnapshot.get('details');
    const address = {
      billing_address: {
        street: sanitize(details.streetAddress),
        city: sanitize(details.city),
        state: sanitize(details.state),
        zip: sanitize(details.zip),
        country: sanitize(details.country)
      }
    };

    // Ensure customer display name for invoices is not empty
    const companyName = sanitize(details.companyName || organizationSnapshot.get('name'));
    const customerDisplayName = sanitize(details.customerDisplayName || '');

    // Update Customer
    await this.request(`customers/${billing.customerId}`, 'PUT', {
      phone: sanitize(details.phoneNumber),
      company_name: companyName,
      display_name: customerDisplayName || companyName,
      // website: details.website,
      ...address,
      custom_fields: [{label: 'VAT #', value: sanitize(details.VAT)}]
    });

    // Update Invoices
    const invoices = await this.getInvoices(billing.subscriptionId);

    console.log('Update invoice billing address for customer:', billing.customerId);
    for (const invoice of invoices) {
      const zohoResponse = await this.request(`invoices/${invoice.invoice_id}/address`, 'PUT', address);
      console.log('Update invoice billing address for customer result:', billing.customerId, zohoResponse);

      // Delete cached PDF
      const filePath = `invoices/${invoice.invoice_id}.pdf`;
      const file = defaultBucket.file(filePath);
      const [exists] = await file.exists();
      if (exists) {
        await file.delete();
      }

      // Delay a few seconds between Zoho requests
      await wait(2000);
    }
  }

  async get(subscriptionId: string, organization: FirebaseFirestore.DocumentSnapshot): Promise<ZohoSubscription> {
    console.log('Get subscription');
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + subscriptionId);

    // Update organization status if different
    if (subscription.status !== organization.get('billing').status) {
      const body = {'billing.status': subscription.status};
      console.log('Updating organization', organization.id, body);
      await OrganizationsService.update(organization.id, body);
    }

    return subscription;
  }

  async list(status = 'SubscriptionStatus.ACTIVE'): Promise<ZohoSubscription[]> {
    const {subscriptions} = await this.request<{ subscriptions: any[] }>('subscriptions?filter_by=' + status, 'GET', undefined, 'subscriptions');
    return subscriptions;
  }

  async getManageUrl(billing: OrganizationDocumentBilling, organizationSnapshot: FirebaseFirestore.DocumentSnapshot, addons: any[]) {
    const billingUrl = SubscriptionsService.billingURL(organizationSnapshot);

    const zohoSubscription = await this.get(billing.subscriptionId, organizationSnapshot);

    try {
      if (zohoSubscription.status === 'live') {
        throw new CodedError(107410, 'Subscription downgrades aren\'t permitted through Hosted pages.');
      }

      const planCode = billing.planCode || this.config.defaultPlan;

      const {hostedpage} = await this.request<ZohoHostedPageResponse>('hostedpages/updatesubscription', 'POST', {
        subscription_id: billing.subscriptionId,
        auto_collect: true,
        plan: {
          plan_code: planCode,
          trial_days: zohoSubscription.trial_remaining_days || 0
        },
        addons: addons,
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

    // const {hostedpage} = await this.request<ZohoHostedPageResponse>('hostedpages/updatecard', 'POST', {
    //   subscription_id: billing.subscriptionId,
    //   auto_collect: true,
    //   redirect_url: billingUrl
    // });
    // return hostedpage.url;
  }

  async update(organization: admin.firestore.DocumentSnapshot, addons: any, forceImmediateUpdate = false): Promise<any> {
    // Get subscription information
    const billing = <OrganizationDocumentBilling>organization.get('billing');
    const currentSubscription = await this.get(billing.subscriptionId, organization);

    // Can't update Zoho if subscription isn't active
    if (!SubscriptionsService.isActive(currentSubscription.status)) {
      console.log('Skipping as status is', currentSubscription.status);
      return;
    }

    const endOfTerm = !forceImmediateUpdate && currentSubscription.status !== 'trial';

    const updateBody: any = {
      end_of_term: endOfTerm,
      plan: {
        plan_code: billing.planCode || this.config.defaultPlan,
        trial_days: currentSubscription.trial_remaining_days || 0
      },
      addons: addons,
      custom_fields: [{
        label: 'Payment URL',
        value: SubscriptionsService.paymentURL(organization)
      }]
    };

    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: organization.id,
      subscriptionId: billing.subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(updateBody)
    });

    let subscription: ZohoSubscription;
    try {
      // Update subscription with new addons
      const subscriptionResponse = await this.request<ZohoSubscriptionResponse>('subscriptions/' + billing.subscriptionId, 'PUT', updateBody);
      subscription = subscriptionResponse.subscription;
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    // Check if there are scheduled changes
    if (updateBody.end_of_term) {
      try {
        const scheduledChanges = await this.getScheduledChanges(subscription.subscription_id);
        subscription.coupon = scheduledChanges.coupon;
        const body = {
          'billing.nextBilling.amount': scheduledChanges.amount,
          'billing.coupon': !scheduledChanges.coupon ? admin.firestore.FieldValue.delete() : {
            code: scheduledChanges.coupon.coupon_code,
            discountAmount: scheduledChanges.coupon.discount_amount
          }
        };
        console.log('Updating organization for scheduled changes', organization.id, body);
        await OrganizationsService.update(organization.id, body);
      } catch (e) {
      }
    }

    return subscription;
  }

  cancelSubscription(subscriptionId: string) {
    return this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/cancel`, 'POST');
  }

  async cancel(req: express.Request, res: express.Response) {
    const subscriptionId = req.organizationSnapshot.get('billing').subscriptionId;
    const {subscription} = await this.cancelSubscription(subscriptionId);
    await this.updateOrganizationBilling(subscription, req.organizationSnapshot);
    res.status(201).send('');
  }

  async pauseToggle(req: express.Request, res: express.Response) {
    const subscriptionId = req.organizationSnapshot.get('billing').subscriptionId;
    const statusNew = (req.organizationSnapshot.get('billing').status === 'paused') ? 'live' : 'paused';

    const response = await this.pauseToggleSubscription(subscriptionId, statusNew);
    console.log('pauseToggleSubscription response:', response);

    await OrganizationsService.update(req.organizationSnapshot.id, {'billing.status': statusNew});
    res.status(201).send('');
  }

  pauseToggleSubscription(subscriptionId: string, statusNew: string) {
    // Pause or resume subscription with effective date of today.  "Pause date cannot be earlier than today!"

    const dateEffective = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/New_York'})); // Use current date in Zoho timezone
    const dateString = toShortISO(dateEffective);

    if (statusNew === 'paused') {
      const payloadPause = {
        pause_at: dateString,
        resume_at: '',
        reason: 'Client request'
      };

      console.log('pauseToggleSubscription request:', payloadPause);
      return this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/pause`, 'POST', payloadPause);
    } else {
      const payloadResume = {
        resume_at: dateString,
        reason: 'Client request'
      };

      console.log('pauseToggleSubscription request:', payloadResume);
      return this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/resume`, 'POST', payloadResume);
    }
  }

  async reactivate(req: express.Request, res: express.Response) {
    const billing = <OrganizationDocumentBilling>req.organizationSnapshot.get('billing');
    const createdAt = req.organizationSnapshot.get('createdAt');

    let updateBody: any = {};
    let statusNew;

    if (billing.lastBilling && billing.lastBilling.date && toShortISO(billing.lastBilling.date.toDate()) === toShortISO(createdAt.toDate())) {
      // Subscription was cancelled during 'trial', so reactivate as 'trial'
      statusNew = 'trial';

      updateBody = {
        end_of_term: false,
        plan: {
          plan_code: billing.planCode,
          trial_days: 3
        }
      };
    } else {
      // Subscription was cancelled when 'live', so reactivate as 'live'
      statusNew = 'live';

      updateBody = {
        end_of_term: false,
        plan: {
          plan_code: billing.planCode,
          trial_days: 0
        }
      };
    }
    
    console.log('Subscription reactivate request:', billing.subscriptionId, updateBody, statusNew);
    const {subscription} = await this.reactivateSubscriptionCancelledImmediately(billing.subscriptionId, updateBody);
    console.log('Subscription reactivate response:', subscription);

    await OrganizationsService.update(req.organizationSnapshot.id, {'billing.status': statusNew});
    res.status(201).send('');
  }

  reactivateSubscriptionCancelledEndOfTerm(subscriptionId: string) {
    // Re-activate a subscription that was cancelled at the end of the term:  `subscriptions/${subscriptionId}/cancel?cancel_at_end=true`
    // NOTE: This is not used currently
    return this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/reactivate`, 'POST');
  }

  reactivateSubscriptionCancelledImmediately(subscriptionId: string, updateBody: any) {
    // Re-activate a subscription that was cancelled immediately, by updating the subscription
    return this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}`, 'PUT', updateBody);
  }

  async removePaymentMethod(req: express.Request, res: express.Response) {
    const customerId = req.organizationSnapshot.get('billing').customerId;
    const result = await this.removeCustomerPaymentMethod(customerId);
    console.log('Customer payment method remove response:', result);

    // Update payment method in firestore

    if (result.code === 0) {
      await OrganizationsService.update(req.organizationSnapshot.id, {'billing.paymentMethod': null});
    }

    res.status(201).send('');
  }

  async removeCustomerPaymentMethod(customerId: string) {
    // Get customer cards
    const cards = await this.getCustomerCreditCards(customerId);

    // Delete first active payment method (card or paypal)
    const card = cards.find(card => card.status === 'active');
    if (card) {
      return await this.deleteCustomerCreditCard(customerId, card.card_id);
    } else {
      return {
        'code': -1,
        'message': 'No active cards'
      };
    }
  }

  async subscriptionEvent(req: express.Request, res: express.Response) {
    const payload = req.body.payload;
    // event_id is not quoted so we have to pattern match to get it before is parsed as an int.
    const eventId = payload.match(/"event_id":(\d+)/)[1];

    const event: ZohoSubscriptionEvent = JSON.parse(payload);
    const subscription: ZohoSubscription = event.data.subscription;

    if (!subscription) {
      throw new ServerError('No subscription for Subscription event');
    }
    const subscriptionId = subscription.subscription_id;
    const organization = await OrganizationsService.getBySubscriptionId(subscriptionId);
    const organizationId = organization.id;

    await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: organizationId,
      subscriptionId: subscription.subscription_id,
      updateType: 'from-zoho-event',
      payload: payload
    });

    // Track in Google Analytics.
    const clientId = organization.get('trackers.ga.initialClientId');
    const previousStatus = (subscription.previous_attribute) ? subscription.previous_attribute.status : undefined;
    const path = '/vp/subscription/' + event.event_type + '/' + subscription.status + ((previousStatus) ? ('/' + previousStatus) : '');
    const extraParams = {cd8: subscriptionId, cd10: eventId};
    await Analytics.pageView(clientId, null, organizationId, {
      path: path,
      title: 'Subscription Event ' + event.event_type
    }, extraParams);
    if (['subscription_renewed', 'subscription_activation', 'subscription_reactivated'].indexOf(event.event_type) >= 0) {
      await Analytics.transaction(clientId, null, organizationId, {
        order: this.getGaTransactionParams(eventId, subscription),
        item: this.getGaItemParams(eventId, subscription)
      });
    }

    res.send('').status(201);
  }

  async webhook(req: express.Request, res: express.Response) {
    console.log('Zoho Webhook', JSON.stringify(req.body));

    const subscription: ZohoSubscription = req.body.subscription;
    if (!subscription) {
      throw new ServerError('No subscription for event');
    }

    const subscriptionId = subscription.subscription_id;
    const organization = await OrganizationsService.getBySubscriptionId(subscriptionId);
    await this.updateOrganizationBilling(subscription, organization);

    res.send('').status(201);
  }

  async paymentMethodChanged(req: express.Request, res: express.Response) {
    console.log('Payment Method Changed', JSON.stringify(req.body));

    if (!('data' in req.body)) {
      throw new Error('no data in payload');
    }

    // Handle updates for all subscriptions associated with the customer
    if (req.body.data.payment_method && req.body.data.payment_method.customer) {
      const eventType = req.body.event_type;
      const eventTypeIsAddOrUpdate = ['payment_method_added','payment_method_updated'].indexOf(eventType) > -1;

      const customerId = req.body.data.payment_method.customer.customer_id;
      const paymentId = req.body.data.payment_method.payment_method_id;
      const paymentType = req.body.data.payment_method.type === 'card' ? 'creditCard' : 'paypal';
      const paymentTypeFriendly = req.body.data.payment_method.type === 'card' ? 'Credit Card' : 'PayPal';

      // Update payment method for all subscriptions associated with the customer
      let updateBody: any = { 'billing.paymentMethod': null };

      if (eventTypeIsAddOrUpdate) {
        updateBody = {
          'billing.paymentMethod': {
            type: paymentType,
            id: paymentId
          }
        };
      }

      // Get customer organizations
      const organizationSnapshots = await OrganizationsService.listForCustomerId(customerId);

      await Promise.all(organizationSnapshots.map(async (orgSnap) => {
        // Update organization paymentMethod
        console.log('Updating organization billing payment method', orgSnap.id, updateBody);
        await OrganizationsService.update(orgSnap.id, updateBody);

        if (eventTypeIsAddOrUpdate) {
          // Notify organization owners via email of the payment change
          const organization = orgSnap.data() as OrganizationDocument;
          const emails = OrganizationsService.getOwnerEmails(organization);

          if (emails.length > 0) {
            const emailSubstitutions = {
              'ORG-ID': orgSnap.id,
              'ORG-NAME': organization.name,
              'PAYMENT-METHOD': paymentTypeFriendly
            };
      
            await EmailsService.sendEmails('hub', 'paymentMethodUpdated', emails, emailSubstitutions);
          }
        }
      }));

      // When a payment method was added/updated then collect unpaid invoices for all subscriptions associated with the customer
      if (eventTypeIsAddOrUpdate) {
        try {
          await this.collectInvoices(customerId, 'paymentMethodChanged');
        } catch (e) {
          console.error(e.message);
        }

        // After collecting unpaid invoices Zoho may not call our webhook with an updated subscription status, so get the status explicitly
        await Promise.all(organizationSnapshots.map(async (orgSnap) => {
          const organization = orgSnap.data() as OrganizationDocument;
          await this.get(organization.billing.subscriptionId, orgSnap);
        }));
      }
    }

    res.send('').status(201);
  }

  async collectInvoicesOnDemand(req: express.Request, res: express.Response) {
    // Collect unpaid invoices on demand
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');
    await this.collectInvoices(billing.customerId, 'onDemand');
    res.status(201).send('');
  }

  async collectInvoices(customerId: string, whenExecuted: string) {
    // Collect 'overdue' invoices for all customer subscriptions with statuses 'unpaid' and 'dunning'
    const {subscriptions} = await this.request<{ subscriptions: ZohoSubscription[] }>('subscriptions?customer_id=' + customerId);

    // Use first active payment method (card or paypal)
    const cards = await this.getCustomerCreditCards(customerId);
    const card = cards.find(card => card.status === 'active');

    if (!card) {
      throw new Error('No active payment method exists for customer ' + customerId);
    }

    return Promise.all(subscriptions.map(async subscription => {
      console.log('Collect invoices for subscription:', whenExecuted, subscription.subscription_id, subscription.status);

      if (dunningStatuses.has(subscription.status)) {
        const invoices = await this.getInvoices(subscription.subscription_id);

        for (const inv of invoices) {
          if (dunningStatuses.has(inv.status)) {
            console.log('Collect invoice for subscription, invoice status:', whenExecuted, subscription.subscription_id, inv.status);

            const body = {card_id: card.card_id};
            await this.request(`invoices/${inv.invoice_id}/collect`, 'POST', body);
          }
        }
      }
    }));
  }

  async getInvoices(subscriptionId: string): Promise<ZohoInvoice[]> {
    const {invoices} = await this.request<ZohoInvoicesResponse>('invoices/?subscription_id=' + subscriptionId, 'GET', undefined, 'invoices');
    return invoices;
  }

  async getInvoicesRequest(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const invoices = await this.getInvoices(billing.subscriptionId);

    // Update last billing amount
    const lastPaidInvoice = invoices.find(invoice => invoice.status === 'paid');
    if (lastPaidInvoice) {
      if (billing.lastBilling.amount !== lastPaidInvoice.total) {
        await OrganizationsService.update(req.organizationSnapshot.id, {'billing.lastBilling.amount': lastPaidInvoice.total});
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

  async getTransactions(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const transactionType: TransactionType = 'All';
    const transactions = await this.getCustomerTransactions(billing.customerId, transactionType);
    res.json(transactions);
  }

  async getCustomerTransactions(customerId: string, transactionType: TransactionType): Promise<ZohoCustomerTransaction[]> {
    const endpoint = 'transactions?customer_id=' + customerId + '&filter_by=TransactionType.' + transactionType.toString() + '&response_option=1';
    console.log('getCustomerTransactions endpoint:', endpoint);

    const {transactions} = await this.request<ZohoCustomerTransactionsResponse>(endpoint, 'GET');
    return transactions;
  }

  async getTransaction(req: express.Request, res: express.Response) {
    const transactionId = req.params.transactionId;
    const transactionType = req.params.transactionType;

    console.log('getTransaction endpoint:', transactionId, transactionType);

    if (!transactionId) {
      throw new BadRequestError('No transactionId for request');
    }

    const filePath = `invoices/${req.params.transactionId}.pdf`;
    const file = defaultBucket.file(filePath);

    // const [exists] = await file.exists(); // TODO perhaps make this more reliable by listening to when an invoice changes
    const exists = false;

    if (!exists) {
      // As the Zoho page can't be embedded, lets save the HTML

      let pdfUrl = '';

      switch (transactionType) {
        case 'invoice':
          pdfUrl = `${this.config.api}invoices/${req.params.transactionId}?accept=pdf`;
          break;
        case 'credit':
          pdfUrl = `${this.config.api}creditnotes/${req.params.transactionId}?accept=pdf`;
          break;
        case 'payment':
          pdfUrl = `${this.config.api}payments/${req.params.transactionId}?accept=pdf`;
          break;
      }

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

  async setSubscriptionContacts(customerId: string, subscriptionId: string, userEmails: string[]) {
    // Update the set of subscription contacts which will receive notifications (including billing notifications)
    // A contact must first be added to the customer. Then the set of subscription contacts to receive notications can be updated using the contact IDs.

    // Get a complete list of existing customer contacts AND subscription contacts because the customer-owner is not one of the customer contacts !!

    const contactsCustomer = await this.getCustomerContacts(customerId);
    const contactsSubscription = await this.getSubscriptionContacts(subscriptionId);

    contactsSubscription.forEach(contact => {
      const contactCustomer = contactsCustomer.find(c => c.email === contact.email);
      if (!contactCustomer) {
        contactsCustomer.push(contact);
      }
    });

    // Get the contact ID for each contact email

    const contactIds: string[] = [];

    for (const email of userEmails) {
      const contactId = await this.getContactId(customerId, contactsCustomer, email);
      if (contactId !== '') {
        contactIds.push(contactId);
      }
    }


    // Now set the subscription contacts

    if (contactIds.length > 0) {
      const subscription = await this.updateSubscriptionContacts(subscriptionId, contactIds);
      console.log('Subscription contacts updated:', subscription);
    }
  }

  async getCustomer(customerId: string): Promise<ZohoCustomer> {
    const {customer} = await this.request<ZohoCustomerResponse>(`customers/${customerId}`);
    return customer;
  }

  async getSubscription(subscriptionId: string): Promise<ZohoSubscription> {
    const {subscription} = await this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}`);
    return subscription;
  }

  async getSubscriptionContacts(subscriptionId: string): Promise<ZohoCustomerContact[]> {
    const {contactpersons} = await this.request<ZohoCustomerContactsResponse>(`subscriptions/${subscriptionId}/editpage/contactpersons`, 'GET');
    return contactpersons;
  }

  async getCustomerContacts(customerId: string): Promise<ZohoCustomerContact[]> {
    const {contactpersons} = await this.request<ZohoCustomerContactsResponse>(`customers/${customerId}/contactpersons`, 'GET');
    return contactpersons;
  }

  async createCustomerContact(customerId: string, email: string): Promise<ZohoCustomerContact> {
    const body = {email: email};
    const {contactperson} = await this.request<ZohoCustomerContactResponse>(`customers/${customerId}/contactpersons`, 'POST', body);
    return contactperson;
  }

  async deleteCustomerContact(customerId: string, contactPersonId: string): Promise<any> {
    const result = await this.request<ZohoCustomerContactResponse>(`customers/${customerId}/contactpersons/${contactPersonId}`, 'DELETE');
    return result;
  }

  // Manage customer contacts and subscription notification contacts

  async updateSubscriptionContacts(subscriptionId: string, contactPersonIds: string[]): Promise<ZohoSubscription> {
    const contacts = contactPersonIds.map(contact => {
      return {contactperson_id: contact};
    });
    const body = {contactpersons: contacts};
    console.log('updateSubscriptionContacts:', body);

    const {subscription} = await this.request<ZohoSubscriptionResponse>(`subscriptions/${subscriptionId}/contactpersons`, 'POST', body);
    return subscription;
  }

  async getCustomerCreditCards(customerId: string): Promise<ZohoCustomerCreditCard[]> {
    const {cards} = await this.request<ZohoCustomerCardsResponse>(`customers/${customerId}/cards`, 'GET');
    return cards;
  }

  async deleteCustomerCreditCard(customerId: string, cardId: string): Promise<any> {
    const result = await this.request(`customers/${customerId}/cards/${cardId}`, 'DELETE');
    return result;
  }

  private getHeaders() {
    return {
      'Authorization': 'Zoho-authtoken ' + this.config.authToken,
      'X-com-zoho-subscriptions-organizationid': this.config.organizationId,
      'Content-Type': 'application/json'
    };
  }

  private createPaymentMethod(subscription: ZohoSubscription): any | null {
    // Credit card
    if (subscription.card && subscription.card.card_id) {
      return {
        type: 'creditCard',
        id: subscription.card.card_id
      };
    }

    // Paypal
    if (subscription.paypal_account && subscription.paypal_account.paypal_id) {
      return {
        type: 'paypal',
        id: subscription.paypal_account.paypal_id
      };
    }

    return null;
  }

  private createBilling(subscription: ZohoSubscription, planCode: string, addons = {}, users: string[]): Omit<OrganizationBilling, 'lastBilling'> {
    const billing: any = {
      provider: this.provider,
      customerId: <string>subscription.customer.customer_id,
      subscriptionId: subscription.subscription_id,
      status: subscription.status,
      planCode: planCode,
      addons: addons,
      paymentMethod: this.createPaymentMethod(subscription), // NOTE: Some subscription-edited event payloads do NOT contain correct payment info
      nextBilling: {
        amount: subscription.amount || 0,
        date: subscription.next_billing_at ? new Date(subscription.next_billing_at) : null
      },
      users: users || []
    };

    // Include coupon when one exists
    if (subscription.coupon) {
      billing.coupon = {
        code: subscription.coupon.coupon_code,
        discountAmount: subscription.coupon.discount_amount
      };
    }

    return billing;
  }

  private async getScheduledChanges(subscriptionId: string): Promise<ZohoSubscription> {
    const {subscription} = await this.request<ZohoSubscriptionResponse>('subscriptions/' + subscriptionId + '/scheduledchanges');
    console.log('Scheduled amount', subscription.amount);
    return subscription;
  }

  private async updateOrganizationBilling(subscription: ZohoSubscription, organizationSnapshot: FirebaseFirestore.DocumentSnapshot) {
    const currentBilling: OrganizationDocumentBilling = organizationSnapshot.get('billing');

    const subscriptionAmount = subscription.amount;

    // Check if there are scheduled changes
    try {
      const scheduledChanges = await this.getScheduledChanges(subscription.subscription_id);
      subscription.amount = scheduledChanges.amount;
      subscription.coupon = scheduledChanges.coupon;
    } catch (e) {
    }

    // Because some subscription-edited event payloads do NOT contain correct payment info, do not update payment method here
    const updateBody = {
      billing: {
        ...this.createBilling(subscription, currentBilling.planCode || this.config.defaultPlan, currentBilling.addons, currentBilling.users),
        paymentMethod: currentBilling.paymentMethod ? currentBilling.paymentMethod : null,
        currentBilling: { // To keep a log of the current billing, before end-of-term updates
          amount: subscriptionAmount,
          date: null
        },
        lastBilling: {
          amount: currentBilling.lastBilling.amount,
          date: subscription.last_billing_at ? new Date(subscription.last_billing_at) : currentBilling.lastBilling.date
        }
      }
    };

    await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: organizationSnapshot.id,
      subscriptionId: subscription.subscription_id,
      updateType: 'from-zoho',
      payload: JSON.stringify(updateBody.billing)
    });


    console.log('Updating organization billing', updateBody);
    return OrganizationsService.update(organizationSnapshot.ref.id, updateBody);
  }

  private getGaTransactionParams(eventId: string, subscription: ZohoSubscription) {
    const transactionParams: TransactionParams = {
      ti: eventId,
      tr: subscription.amount
    };
    return transactionParams;
  }

  private getGaItemParams(eventId: string, subscription: ZohoSubscription) {
    const itemParams: ItemParams = {
      ti: eventId,
      ip: subscription.amount,
      iq: '1',
      ic: subscription.product_id,
      in: subscription.name
    };
    return itemParams;
  }

  private async getContactId(customerId: string, contacts: any[], email: string): Promise<string> {
    // Get the contact ID for the email if it exists, or create a new customer contact

    let contactId = '';
    const contact = contacts.find(f => f.email === email);

    if (contact) {
      contactId = contact.contactperson_id;
    } else {
      const contactNew = await (subscriptionService as ZohoSubscriptionsService).createCustomerContact(customerId, email);
      if (contactNew.contactperson_id) {
        contactId = contactNew.contactperson_id;
      }
    }

    return contactId;
  }
}

export const subscriptionService: ZohoSubscriptionsService = new ZohoSubscriptionsService(zohoSubscriptionsServiceConfig);
