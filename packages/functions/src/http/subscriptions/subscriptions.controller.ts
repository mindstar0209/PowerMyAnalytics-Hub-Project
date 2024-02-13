import {defaultBucket} from '../../firebase';
import {OrganizationDocument, OrganizationDocumentBilling} from '../../../../shared/types/organization';
import {errorMiddleware} from '../middlewares/error.middleware';
import * as functions from 'firebase-functions';
import * as express from 'express';
import {anyAuthMiddleware} from '../middlewares/auth.middleware';
import {organizationMiddlewareNoSubscriptionCheck} from '../middlewares/organization.middleware';
import * as cors from 'cors';
import {pageViewMiddleware} from '../middlewares/pageview.middleware';
import {
  TransactionType,
  ZohoPayment,
  ZohoSubscription,
  ZohoSubscriptionEvent,
} from '../../../../shared/interfaces/zoho-subscriptions.interface';
import {BadRequestError, ServerError} from '../../utils/errors/errors';
import {emailsService, organizationsService, subscriptionService, notificationsService} from '../../services';
import {SystemLogsService} from '../../services/system-logs/system-logs.service';
import {mysqlDate, toShortISO} from '../../../../shared/utils/date/date';
import {Analytics} from '../../utils/ga/ga';
import {File} from '@google-cloud/storage';

export class SubscriptionsController {
  async webhook(req: express.Request, res: express.Response) {
    console.log('Zoho Webhook', JSON.stringify(req.body));

    const subscription: ZohoSubscription = req.body.subscription;
    if (!subscription) {
      throw new ServerError('No subscription for event');
    }

    const subscriptionId = subscription.subscription_id;
    const organization = await organizationsService.getBySubscriptionId(subscriptionId);
    await subscriptionService.updateOrganizationBilling(subscription, organization);

    res.send('').status(201);
  }

  async subscriptionEvent(req: express.Request, res: express.Response) {
    // Handle subscription and payment events
    const payload = req.body.payload;
    const event: ZohoSubscriptionEvent = JSON.parse(payload);
    let subscriptionId;
    let organizationId;

    if (['payment_declined', 'payment_thankyou', 'payment_refunded'].indexOf(event.event_type) >= 0) {
      // Payment events
      if (!event.data.payment) {
        throw new ServerError('No payment for Payment event');
      }

      const payment: ZohoPayment = event.data.payment;

      // Get subscription info from first invoice
      if (payment.invoices && payment.invoices.length > 0) {
        const invoice = payment.invoices[0];

        if (invoice.subscription_ids && invoice.subscription_ids.length > 0) {
          subscriptionId = invoice.subscription_ids[0];
          const organization = await organizationsService.getBySubscriptionId(subscriptionId);
          organizationId = organization.id;

          // Send notification to hub owners for event 'payment_declined' with understandable message
          if (event.event_type === 'payment_declined') {
            const org = organization.data() as OrganizationDocument;
            const emails = organizationsService.getOwnerEmails(org);

            const emailSubstitutions = {
              'ORG-ID': organizationId,
              'ORG-NAME': org.name,
              'PAYMENT-DATE': toShortISO(new Date()),
              'PAYMENT-MESSAGE': subscriptionService.getMessagePaymentDeclined(
                payment.autotransaction.gateway_error_code
              ),
            };

            const hubNotification = await emailsService.sendEmails(
              'hub',
              'paymentDeclined',
              emails,
              emailSubstitutions
            );
            if (hubNotification !== '') {
              await notificationsService.notifyGeneric(
                organizationsService.organizationRef(organizationId),
                hubNotification
              );
            }
          } else if (event.event_type === 'payment_thankyou') {
            await organizationsService.updateLastPaymentDate(organizationId, new Date());
          }
        }
      }
    } else {
      // Subscription events
      if (!event.data.subscription) {
        throw new ServerError('No subscription for Subscription event');
      }

      const subscription: ZohoSubscription = event.data.subscription;

      // Get subscription info
      subscriptionId = subscription.subscription_id;
      const organization = await organizationsService.getBySubscriptionId(subscriptionId);
      organizationId = organization.id;

      // event_id is not quoted so we have to pattern match to get it before is parsed as an int
      const eventId = payload.match(/"event_id":(\d+)/)[1];

      // Track in Google Analytics
      const clientId = organization.get('trackers.ga.initialClientId');
      const previousStatus = subscription.previous_attribute ? subscription.previous_attribute.status : undefined;
      const path =
        '/vp/subscription/' +
        event.event_type +
        '/' +
        subscription.status +
        (previousStatus ? '/' + previousStatus : '');
      const extraParams = {cd8: subscriptionId, cd10: eventId};
      await Analytics.pageView(
        clientId,
        null,
        organizationId,
        {
          path: path,
          title: 'Subscription Event ' + event.event_type,
        },
        extraParams
      );
      if (
        ['subscription_renewed', 'subscription_activation', 'subscription_reactivated'].indexOf(event.event_type) >= 0
      ) {
        /*
        getGaTransactionParams(eventId: string, subscription: ZohoSubscription) {
    const transactionParams: TransactionParams = {
      ti: eventId,
      tr: subscription.amount,
    };
    return transactionParams;
  }

  getGaItemParams(eventId: string, subscription: ZohoSubscription) {
    const itemParams: ItemParams = {
      ti: eventId,
      ip: subscription.amount,
      iq: '1',
      ic: subscription.product_id,
      in: subscription.name,
    };
    return itemParams;
  }
        */

        await Analytics.purchase(clientId, organizationId, {
          transaction_id: `${eventId}`,
          value: subscription.amount,
          currency: 'USD',
          items: [
            {
              item_id: subscription.product_id,
              item_name: subscription.name,
              item_brand: 'PMA',
              price: subscription.amount,
              quantity: 1,
            },
          ],
        });
        // await Analytics.transaction(clientId, null, organizationId, {
        //   order: subscriptionService.getGaTransactionParams(eventId, subscription),
        //   item: subscriptionService.getGaItemParams(eventId, subscription),
        // });
      }
    }

    // Log event
    await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: organizationId,
      subscriptionId: subscriptionId,
      updateType: 'from-zoho-event',
      payload: payload,
    });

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
      const eventTypeIsAddOrUpdate = ['payment_method_added', 'payment_method_updated'].indexOf(eventType) > -1;

      const customerId = req.body.data.payment_method.customer.customer_id;
      const paymentId = req.body.data.payment_method.payment_method_id;
      const paymentType = req.body.data.payment_method.type === 'card' ? 'creditCard' : 'paypal';
      const paymentTypeFriendly = req.body.data.payment_method.type === 'card' ? 'Credit Card' : 'PayPal';

      // Update payment method for all subscriptions associated with the customer
      let updateBody: any = {'billing.paymentMethod': null};

      if (eventTypeIsAddOrUpdate) {
        updateBody = {
          'billing.paymentMethod': {
            type: paymentType,
            id: paymentId,
          },
          'billing.paymentMethodWarnDate': null,
        };
      }

      // Get customer organizations
      const organizationSnapshots = await organizationsService.listForCustomerId(customerId);
      const organizationsUpdated: any[] = [];

      await Promise.all(
        organizationSnapshots.map(async orgSnap => {
          // Update organization paymentMethod
          console.log('Updating organization billing payment method', orgSnap.id, updateBody);
          await organizationsService.update(orgSnap.id, updateBody);

          if (eventTypeIsAddOrUpdate) {
            // Notify organization owners via email of the payment change
            const organization = orgSnap.data() as OrganizationDocument;
            organizationsUpdated.push({
              organizationId: orgSnap.id,
              subscriptionId: organization.billing.subscriptionId,
            });

            const emails = organizationsService.getOwnerEmails(organization);
            if (emails.length > 0) {
              const emailSubstitutions = {
                'ORG-ID': orgSnap.id,
                'ORG-NAME': organization.name || 'Unnamed',
                'PAYMENT-METHOD': paymentTypeFriendly,
              };

              await emailsService.sendEmails('hub', 'paymentMethodUpdated', emails, emailSubstitutions);
            }
          }
        })
      );

      // When a payment method was added/updated then collect unpaid invoices for all subscriptions associated with the customer
      if (eventTypeIsAddOrUpdate) {
        // Log Zoho interaction
        const payload = {
          pmaContext: {
            action: 'Collect unpaid invoices',
            source: 'Automated - Payment method was added/edited',
          },
        };
        const log = await SystemLogsService.log('zoho', {
          date: mysqlDate(new Date()),
          organizationId: organizationsUpdated.map(o => o.organizationId).join(','), // All organizations for the customer
          subscriptionId: organizationsUpdated.map(o => o.subscriptionId).join(','),
          updateType: 'to-zoho',
          payload: JSON.stringify(payload),
        });

        try {
          await subscriptionService.collectInvoices(customerId, 'paymentMethodChanged');
        } catch (e) {
          await log.update({error: e.message});
          throw e;
        }

        // After collecting unpaid invoices Zoho may not call our webhook with an updated subscription status, so get the status explicitly
        await Promise.all(
          organizationSnapshots.map(async orgSnap => {
            const organization = orgSnap.data() as OrganizationDocument;
            await subscriptionService.get(organization.billing.subscriptionId, orgSnap);
          })
        );
      }

      // Log Zoho payment event
      await Promise.all(
        organizationSnapshots.map(async orgSnap => {
          const organization = orgSnap.data() as OrganizationDocument;

          await SystemLogsService.log('zoho', {
            date: mysqlDate(new Date()),
            organizationId: orgSnap.id,
            subscriptionId: organization.billing.subscriptionId,
            updateType: 'from-zoho-payment',
            payload: JSON.stringify(req.body),
          });
        })
      );
    }

    res.send('').status(201);
  }

  async collectInvoicesOnDemand(req: express.Request, res: express.Response) {
    // Collect unpaid invoices on demand
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    // Log Zoho interaction
    const payload = {
      pmaContext: {
        action: 'Collect unpaid invoices',
        source: 'User',
      },
    };
    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: req.organizationSnapshot.id,
      subscriptionId: billing.subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(payload),
    });

    try {
      await subscriptionService.collectInvoices(billing.customerId, 'onDemand');
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    res.status(201).send('');
  }

  async extendTrialForPlan(req: express.Request, res: express.Response) {
    await subscriptionService.extendTrialForPlan(req.organizationSnapshot, req.query.planCode as string);
    res.status(201).send('');
  }

  async cancel(req: express.Request, res: express.Response) {
    const subscriptionId = req.organizationSnapshot.get('billing').subscriptionId;

    // Log Zoho interaction
    const payload = {
      pmaContext: {
        action: 'Cancel subscription',
        source: 'User',
      },
    };
    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: req.organizationSnapshot.id,
      subscriptionId: subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(payload),
    });

    try {
      const {subscription} = await subscriptionService.cancelSubscription(subscriptionId);
      await subscriptionService.updateOrganizationBilling(subscription, req.organizationSnapshot);
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    res.status(201).send('');
  }

  async pauseToggle(req: express.Request, res: express.Response) {
    const subscriptionId = req.organizationSnapshot.get('billing').subscriptionId;
    const statusNew = req.organizationSnapshot.get('billing').status === 'paused' ? 'live' : 'paused';

    // Log Zoho interaction
    const payload = {
      pmaContext: {
        action: 'Pause/unpause subscription: ' + statusNew,
        source: 'User',
      },
    };
    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: req.organizationSnapshot.id,
      subscriptionId: subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(payload),
    });

    try {
      await subscriptionService.pauseToggleSubscription(subscriptionId, statusNew);
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    await organizationsService.update(req.organizationSnapshot.id, {'billing.status': statusNew});
    res.status(201).send('');
  }

  async reactivate(req: express.Request, res: express.Response) {
    const billing = <OrganizationDocumentBilling>req.organizationSnapshot.get('billing');
    const createdAt = req.organizationSnapshot.get('createdAt');

    let updateBody: any = {};
    let statusNew;

    if (
      billing.lastBilling &&
      billing.lastBilling.date &&
      toShortISO(billing.lastBilling.date.toDate()) === toShortISO(createdAt.toDate())
    ) {
      // Subscription was cancelled during 'trial', so reactivate as 'trial'
      statusNew = 'trial';

      updateBody = {
        end_of_term: false,
        plan: {
          plan_code: billing.planCode,
          trial_days: 1,
        },
      };
    } else {
      // Subscription was cancelled when 'live', so reactivate as 'live'
      statusNew = 'live';

      // If the subscription was 'cancelled_from_dunning' then the payment method is not valid and reactivation will fail, so reactivate in offline mode (autoCollect = false)
      // When the customer updates the payment information, the subscription will automatically be put back to online mode.
      let autoCollect = true;
      if (billing.status === 'cancelled_from_dunning') {
        autoCollect = false;
      }

      updateBody = {
        end_of_term: false,
        auto_collect: autoCollect,
        plan: {
          plan_code: billing.planCode,
          trial_days: 0,
        },
      };
    }

    // Log Zoho interaction
    const pmaContext = {
      pmaContext: {
        action: 'Re-activate cancelled subscription',
        source: 'User',
        status: statusNew,
      },
    };
    const payload = {...pmaContext, ...updateBody};
    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: req.organizationSnapshot.id,
      subscriptionId: billing.subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(payload),
    });

    try {
      await subscriptionService.reactivateSubscriptionCancelledImmediately(billing.subscriptionId, updateBody);
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    await organizationsService.update(req.organizationSnapshot.id, {'billing.status': statusNew});
    res.status(201).send('');
  }

  async removePaymentMethod(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    // Log Zoho interaction
    const payload = {
      pmaContext: {
        action: 'Remove payment method',
        source: 'User',
      },
    };
    const log = await SystemLogsService.log('zoho', {
      date: mysqlDate(new Date()),
      organizationId: req.organizationSnapshot.id,
      subscriptionId: billing.subscriptionId,
      updateType: 'to-zoho',
      payload: JSON.stringify(payload),
    });

    try {
      const result = await subscriptionService.removeCustomerPaymentMethod(billing.customerId);
      if (result.code === 0) {
        await organizationsService.update(req.organizationSnapshot.id, {'billing.paymentMethod': null});
      }
    } catch (e) {
      await log.update({error: e.message});
      throw e;
    }

    res.status(201).send('');
  }

  async getInvoicesRequest(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const invoices = await subscriptionService.getInvoices(billing.subscriptionId);

    // Update last billing amount
    const lastPaidInvoice = invoices.find(invoice => invoice.status === 'paid');
    if (lastPaidInvoice) {
      if (billing.lastBilling.amount !== lastPaidInvoice.total) {
        await organizationsService.update(req.organizationSnapshot.id, {
          'billing.lastBilling.amount': lastPaidInvoice.total,
        });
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
    const file = defaultBucket.file(filePath) as unknown as File;

    // const [exists] = await file.exists(); // TODO perhaps make this more reliable by listening to when an invoice changes
    const exists = false;

    if (!exists) {
      await subscriptionService.saveTransactionPDF(req.params.invoiceId, 'invoice', file);
    }

    res.json({path: filePath});
  }

  async getTransactions(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const transactionType: TransactionType = 'All';
    const transactions = await subscriptionService.getCustomerTransactions(billing.customerId, transactionType);
    res.json(transactions);
  }

  async getTransaction(req: express.Request, res: express.Response) {
    const transactionId = req.params.transactionId;
    const transactionType = req.params.transactionType;

    console.log('getTransaction endpoint:', transactionId, transactionType);

    if (!transactionId) {
      throw new BadRequestError('No transactionId for request');
    }

    const filePath = `invoices/${req.params.transactionId}.pdf`;
    const file = defaultBucket.file(filePath) as unknown as File;

    // const [exists] = await file.exists(); // TODO perhaps make this more reliable by listening to when an invoice changes
    const exists = false;

    if (!exists) {
      await subscriptionService.saveTransactionPDF(transactionId, transactionType, file);
    }

    res.json({path: filePath});
  }

  async getZohoActivities(req: express.Request, res: express.Response) {
    const billing: OrganizationDocumentBilling = req.organizationSnapshot.get('billing');

    const activities = await subscriptionService.getSubscriptionActivities(billing.subscriptionId);
    res.json(activities);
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

  exportExtendTrial() {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    app.use(anyAuthMiddleware);
    app.use(organizationMiddlewareNoSubscriptionCheck);
    app.use(pageViewMiddleware('', 'zoho-extend-trial', 'Zoho Extend Trial For Plan')); // Track Page View
    app.get('/', this.extendTrialForPlan.bind(this));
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
      collectInvoices: this.exportCollectInvoices(),
      extendTrial: this.exportExtendTrial(),
    };
  }
}

export const subscriptionsController = new SubscriptionsController();
