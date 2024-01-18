import * as functions from 'firebase-functions';
import {Organization, OrganizationDocument} from '../../../../shared/types/organization';
import {calculateBilling} from '../../../../shared/utils/billing/billing';
import {dayTime, mysqlDate, toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {SystemLogsService} from '../system-logs/system-logs.service';
import {wait} from '../../../../shared/utils/wait/wait';
import {emailsService, notificationsService, organizationsService, subscriptionService} from '../index';
import {uniq} from 'lodash';
import {UsersService} from '../users.service';
import * as json2csv from 'json2csv';
import {getOrganizationLastUsedDate} from '../../../../shared/utils/usage/usage';

export async function billingCron() {
  const organizations = await organizationsService.listActive();

  // Handle prorating for yearly 'live' subscriptions with monthly updates
  console.log('handleProrating ...', new Date().toISOString());
  await handleProrating(organizations);

  // Handle billing cost mismatches
  console.log('handleBillingMismatch ...', new Date().toISOString());
  await handleBillingMismatch(organizations);

  // Handle billing cost warnings
  console.log('handleBillingWarning ...', new Date().toISOString());
  await handleBillingWarning(organizations);

  // Handle subscriptions without a payment method
  console.log('handleSubscriptionsWithoutPayment ...', new Date().toISOString());
  await handleSubscriptionsWithoutPayment(organizations);

  console.log('handlePaymentMismatch ...', new Date().toISOString());
  await handlePaymentMismatch(organizations);
}

async function handlePaymentMismatch(organizations: FirebaseFirestore.QueryDocumentSnapshot[]): Promise<void> {
  try {
    const orgs = organizations
      .filter(
        o =>
          o.data().billing.status !== 'trial' &&
          o.data().billing.lastBilling?.date.toDate().getTime() >
            o.data().lastPaymentDate?.toDate().getTime() + 1000 * 60 * 60 * 24 * 1
      )
      .map(o => ({
        'Hubs Name': o.data().name,
        'Org ID': o.id,
        'Last Payment Date': o.data().lastPaymentDate.toDate().toString(),
        'Last Billing Date': o.data().billing.lastBilling.date.toDate().toString(),
        Status: o.data().billing.status,
        'Last used date':
          Object.keys(o.data().usage).length > 0 &&
          getOrganizationLastUsedDate(o.data() as Organization) > o.data().billing.lastBilling.date.toDate()
            ? getOrganizationLastUsedDate(o.data() as Organization)
            : 'no usage',
        'Over Month Passed Since Last Paid':
          o.data().lastPaymentDate.toDate().getTime() + 1000 * 60 * 60 * 24 * 30 <
          o.data().billing.lastBilling.date.toDate().getTime(),
      }));

    let isDataPresentInOrgsWithUsageCSV,
      isDataPresentInOrgsWithoutUsageCSV = false;
    const orgsWithUsageCSV = json2csv.parse(
      orgs.filter(o => o['Last used date'] !== 'no usage'),
      {
        fields: [
          'Hubs Name',
          'Org ID',
          'Last Payment Date',
          'Last Billing Date',
          'Status',
          'Last used date',
          'Over Month Passed Since Last Paid',
        ],
      }
    );

    const orgsWithoutUsageCsv = json2csv.parse(
      orgs.filter(o => o['Last used date'] === 'no usage'),
      {fields: ['Hubs Name', 'Org ID', 'Last Payment Date', 'Last Billing Date', 'Status', 'Last used date']}
    );

    if (orgs.length > 0) {
      console.log('handlePaymentMismatch for: ', organizations.length, 'organizations');
      // update the data present flags
      isDataPresentInOrgsWithUsageCSV = orgs.some(o => o['Last used date'] !== 'no usage');
      isDataPresentInOrgsWithoutUsageCSV = orgs.some(o => o['Last used date'] === 'no usage');

      await emailsService.send(
        'morgan.jones@powermyanalytics.com',
        `ACTION REQUIRED - Payment Mismatch ${new Date().toISOString()} `,
        `These are the payment mismatch reports for the last 24 hours.\n
      Are there organizations in the one of the reports? \n
        "Organizations with usage" report = ${isDataPresentInOrgsWithUsageCSV}.\n
        "Organizations with no usage" report = ${isDataPresentInOrgsWithoutUsageCSV}. \n\n
      Regards,\n 
      PMA's Dev Team`,
        [
          {type: 'text/csv', file: orgsWithUsageCSV, name: 'Organizations with usage'},
          {type: 'text/csv', file: orgsWithoutUsageCsv, name: 'Organizations with no usage'},
        ]
      );
      console.log(
        'These are the organizations with payment mismatch: ' +
          orgs.map(o => o['Org ID']).join(', ') +
          '. Email sent to Morgan.'
      );
    }
  } catch (e) {
    console.log('handlePaymentMismatch error: ', e);
  }
}

async function handleBillingMismatch(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  try {
    // Compare Zoho billing to PMA billing
    const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];
    const logEntries: any[] = [];

    // Get pricing so its cached
    const pricing = await subscriptionService.getPricing();

    await Promise.all(
      organizations.map(async orgSnapshot => {
        const organization = orgSnapshot.data() as OrganizationDocument;

        try {
          const billing = calculateBilling(organization as any as Organization, pricing);
          const billingTotalCost = Number(billing.totalCost.toFixed(2));

          if (organization.billing.nextBilling.amount !== billingTotalCost) {
            const addons = await organizationsService.getZohoAddons(organization.billing);

            console.log(
              'Billing incorrect:',
              orgSnapshot.id,
              organization.billing.status,
              organization.billing.planCode,
              organization.billing.nextBilling.amount,
              billingTotalCost
            );
            toUpdate.push([orgSnapshot, addons]);

            // Log to SQL
            const addonsInfo = addons
              .map(a => (a.quantity == 0 ? '' : a.addon_code + '=' + a.quantity.toString()))
              .join(',');
            logEntries.push({
              date: mysqlDate(new Date()),
              organizationId: orgSnapshot.id,
              planCode: organization.billing.planCode,
              addons: addonsInfo,
              couponCode: organization.billing.coupon ? organization.billing.coupon.code : null,
              couponAmount: organization.billing.coupon ? organization.billing.coupon.discountAmount : null,
              totalCostZoho: organization.billing.nextBilling.amount,
              totalCostPma: billingTotalCost,
            });
          }
        } catch (e) {
          console.error('Billing exception', e);
        }
      })
    );

    await SystemLogsService.log('billing', logEntries);

    // Update Zoho
    console.log('Subscription addon updates to make (billing mismatch):', toUpdate.length);
    await updateAddonsZoho(toUpdate, false, 'Automated - Billing mismatch');
  } catch (e) {
    console.error('handleBillingMismatch error: ', e.message);
  }
}

export async function handleProrating(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Handle prorating for yearly 'live' subscriptions by making monthly updates to addons
  const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];

  await Promise.all(
    organizations.map(async orgSnapshot => {
      const organization = orgSnapshot.data() as OrganizationDocument;

      // Only handle yearly 'live' subscriptions
      const isYearly =
        organization.billing.planCode !== undefined && organization.billing.planCode.indexOf('YRLY') > -1;
      if (!isYearly || organization.billing.status !== 'live') {
        return;
      }

      // Only handle subscriptions where the currentBilling amount and nextBilling amount differ
      if (
        organization.billing.currentBilling &&
        organization.billing.currentBilling.amount === organization.billing.nextBilling.amount
      ) {
        return;
      }

      // Handle monthly update to subscription on its billing day-of-month
      if (organization.billing.nextBilling.date) {
        const billingDate = organization.billing.nextBilling.date.toDate();
        const today = new Date();

        // Do not perform any prorating for 23 plans until they take effect.
        const isPlanCode23 = organization.billing.planCode.includes('23');
        if (isYearly && isPlanCode23) {
          const isAlreadyOn23Plan = billingDate > new Date('2024-02-20');
          if (!isAlreadyOn23Plan) {
            // By Morgan's decree, we do not prorate the new plans until they take effect.
            return;
          }
        }

        billingDate.setFullYear(today.getFullYear());

        const todayDayOfMonth = today.getDate();
        let billingDayOfMonth = billingDate.getDate();

        // Handle current month with fewer days than the billing day-of-month
        const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        if (billingDayOfMonth > lastDayThisMonth) {
          billingDayOfMonth = lastDayThisMonth;
        }

        // Update Zoho addons only if the current date is not within a window of time on either side of the billing date
        const isSafetyWindow = Math.abs(billingDate.getTime() - today.getTime()) <= 2 * dayTime;

        if (billingDayOfMonth === todayDayOfMonth && !isSafetyWindow) {
          const addons = await organizationsService.getZohoAddons(organization.billing);
          console.log(
            'Prorating update:',
            orgSnapshot.id,
            organization.billing.status,
            organization.billing.planCode,
            billingDayOfMonth,
            addons
          );
          toUpdate.push([orgSnapshot, addons]);
        }
      }
    })
  );

  // Update Zoho, forcing immediate update
  console.log('Subscription addon updates to make (prorating yearly):', toUpdate.length);
  await updateAddonsZoho(toUpdate, true, 'Automated - Prorate yearly subscription by making monthly update to addons');
}

export async function handleBillingWarning(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Handle warnings for overages and significant cost increases from the current billing period to the next period
  const today = new Date();
  const warnDaysAheadOfBillingDate = 3;

  await Promise.all(
    organizations.map(async orgSnapshot => {
      const organization = orgSnapshot.data() as OrganizationDocument;

      try {
        if (organization.billing.nextBilling.date) {
          // Warn organization one time before the next billing date
          const warnDate = organization.billing.nextBilling.date.toDate();
          warnDate.setDate(warnDate.getDate() - warnDaysAheadOfBillingDate);
          const timeSinceWarnDate = today.getTime() - warnDate.getTime();

          if (timeSinceWarnDate > 0 && timeSinceWarnDate <= 1000 * 60 * 60 * 24) {
            // Check overages
            const overageCounts = {
              account: 0,
              location: 0,
              member: 0,
            };

            Object.keys(organization.billing.addons).forEach(addonKey => {
              if (
                (addonKey === 'location' || addonKey.indexOf('BL') > -1) &&
                organization.billing.addons[addonKey] > 0
              ) {
                overageCounts.location = organization.billing.addons[addonKey];
              } else if (addonKey === 'member' && organization.billing.addons[addonKey] > 0) {
                overageCounts.member = organization.billing.addons[addonKey];
              } else if (addonKey.indexOf('account') > -1 && organization.billing.addons[addonKey] > 0) {
                overageCounts.account = organization.billing.addons[addonKey];
              }
            });

            const isOverage = Object.values(overageCounts).find(v => v > 0) !== undefined;

            // Send notification about plan overages OR warning about plan cost increase
            if (isOverage || (organization.billing.warning && organization.billing.warning.isWarn)) {
              // Get emails for hub owners and billing contacts
              const emailsOwners = organizationsService.getOwnerEmails(organization);
              const emailsBillingContacts = organizationsService.getBillingContactEmails(organization);
              const emails = uniq(emailsOwners.concat(emailsBillingContacts));
              emails.push('brian.diloreto@powermyanalytics.com');

              // Warn about plan overages, except for Agency and À La Carte plans
              const ownerUserId = organizationsService.getOwnerUserId(organization);
              const isNotifyBilling = await UsersService.isSettingEnabled(ownerUserId, 'notifications.email.billing');
              if (
                isOverage &&
                isNotifyBilling &&
                organization.billing.planCode.indexOf('CART') === -1 &&
                organization.billing.planCode.indexOf('AGEN') === -1
              ) {
                const planName = organizationsService.getBillingPlanName(organization.billing.planCode);

                const emailSubstitutions = {
                  'ORG-ID': orgSnapshot.id,
                  'ORG-NAME': organization.name || 'Unnamed',
                  'BILLING-DATE': toShortISO(organization.billing.nextBilling.date.toDate()),
                  'PLAN-NAME': planName,
                  'OVERAGE-ACCOUNT': overageCounts.account.toString(),
                  'OVERAGE-LOCATION': overageCounts.location.toString(),
                  'OVERAGE-MEMBER': overageCounts.member.toString(),
                };

                const hubNotification = await emailsService.sendEmails(
                  'hub',
                  'billingOverage',
                  emails,
                  emailSubstitutions
                );
                if (hubNotification !== '') {
                  await notificationsService.notifyGeneric(
                    organizationsService.organizationRef(orgSnapshot.id),
                    hubNotification
                  );
                }
              }

              // Warn about plan cost increase
              if (organization.billing.warning && organization.billing.warning.isWarn) {
                const emailSubstitutions = {
                  'ORG-ID': orgSnapshot.id,
                  'ORG-NAME': organization.name || 'Unnamed',
                  'BILLING-DATE': toShortISO(organization.billing.nextBilling.date.toDate()),
                  'AMOUNT-CURRENT': '$' + organization.billing.currentBilling.amount.toFixed(2),
                  'AMOUNT-NEXT': '$' + organization.billing.nextBilling.amount.toFixed(2),
                };

                const hubNotification = await emailsService.sendEmails(
                  'hub',
                  'billingIncrease',
                  emails,
                  emailSubstitutions
                );
                if (hubNotification !== '') {
                  await notificationsService.notifyGeneric(
                    organizationsService.organizationRef(orgSnapshot.id),
                    hubNotification
                  );
                }

                // Log when the warning was sent
                const body = {
                  'billing.warning': {
                    isWarn: false,
                    lastWarned: new Date(),
                  },
                };

                await organizationsService.update(orgSnapshot.id, body);
              }
            }
          }
        }
      } catch (e) {
        console.log('Exception in handleBillingWarning():', e);
      }
    })
  );
}

export async function handleSubscriptionsWithoutPayment(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Pause subscriptions which have no payment method and where this is an Overdue invoice
  const toUpdate: FirebaseFirestore.QueryDocumentSnapshot[] = [];

  await Promise.all(
    organizations.map(async orgSnapshot => {
      const organization = orgSnapshot.data() as OrganizationDocument;

      if (organization.billing.status === 'live' && !organization.billing.paymentMethod) {
        toUpdate.push(orgSnapshot);
      }
    })
  );

  // Update Zoho subscriptions
  console.log('Live subscriptions with no payment:', toUpdate.length);
  await updateForMissingPaymentMethod(toUpdate);
}

async function updateAddonsZoho(
  updates: [FirebaseFirestore.QueryDocumentSnapshot, any[]][],
  forceImmediateUpdate = false,
  updateSource = ''
) {
  // Update Zoho, max 100 API calls per minute
  try {
    for (const orgUpdates of chunkArray(updates, 10)) {
      await Promise.all(
        orgUpdates.map(([orgSnapshot, addons]) =>
          subscriptionService.update(orgSnapshot, addons, forceImmediateUpdate, updateSource)
        )
      );
      await wait(10000);
    }
  } catch (e) {
    console.log('Exception in updateAddonsZoho(): ', e.message);
  }
}

async function updateForMissingPaymentMethod(updates: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Pause or cancel subscriptions that have no payment method and an overdue invoice
  const isCancel = true;
  const now = new Date();

  for (const orgSnapshot of updates) {
    const organization = orgSnapshot.data() as OrganizationDocument;

    // Get subscription from Zoho and update the payment method if it exists
    const subscription = await subscriptionService.get(organization.billing.subscriptionId, orgSnapshot);

    const paymentMethod = subscriptionService.createPaymentMethod(subscription, null);
    if (paymentMethod) {
      await organizationsService.update(orgSnapshot.id, {'billing.paymentMethod': paymentMethod});
      console.log(
        'Updated organization with missing payment method:',
        orgSnapshot.id,
        organization.billing.subscriptionId
      );
    } else {
      // Check if the latest invoice is Overdue
      const transactions: any[] = await subscriptionService.getCustomerTransactions(
        organization.billing.customerId,
        'INVOICE'
      );
      if (transactions.length > 0 && transactions[0].status === 'overdue') {
        const invoiceDate = new Date(transactions[0].date);
        const isUpdate = true;

        // Special handling for subscriptions that pay offline via wire trasfer (identified by property 'billing.paymentMethodIsOffline' manually set to true)
        // if (organization.billing.paymentMethodIsOffline && (now.getTime() - invoiceDate.getTime()) > monthTime) {
        //   isUpdate = false;
        // }

        if (isUpdate) {
          // Cancel or pause the subscription
          if (!isCancel) {
            // Log Zoho interaction
            const payload = {
              pmaContext: {
                action: 'Pause/Unpause subscription: ' + 'paused',
                source: 'Automated - Overdue invoices',
              },
            };
            const log = await SystemLogsService.log('zoho', {
              date: mysqlDate(new Date()),
              organizationId: orgSnapshot.id,
              subscriptionId: organization.billing.subscriptionId,
              updateType: 'to-zoho',
              payload: JSON.stringify(payload),
            });

            try {
              await subscriptionService.pauseToggleSubscription(
                organization.billing.subscriptionId,
                'paused',
                'Overdue invoices'
              );
              console.log(
                'Paused organization with no payment method and overdue invoices:',
                orgSnapshot.id,
                organization.billing.subscriptionId,
                invoiceDate,
                organization.billing.paymentMethodIsOffline,
                new Date().toISOString()
              );
            } catch (e) {
              await log.update({error: e.message});
              // throw e;
            }
          } else {
            // X days before cancelling the subscription, warn the organization that a payment method must be provided
            const cancelAfterDays = 3;
            const cancelDate = new Date(now.getTime());
            cancelDate.setDate(cancelDate.getDate() + cancelAfterDays);

            if (organization.billing.paymentMethodWarnDate) {
              const warnDate = organization.billing.paymentMethodWarnDate.toDate();

              if (now.getTime() - warnDate.getTime() > dayTime * cancelAfterDays) {
                // Log Zoho interaction
                const pmaContext = {
                  pmaContext: {
                    action: 'Cancel subscription',
                    source: 'Automated - No payment method',
                    paymentMethodIsOffline: organization.billing.paymentMethodIsOffline,
                    invoiceDate,
                  },
                };
                const payload = {...pmaContext, ...subscription};
                const log = await SystemLogsService.log('zoho', {
                  date: mysqlDate(new Date()),
                  organizationId: orgSnapshot.id,
                  subscriptionId: organization.billing.subscriptionId,
                  updateType: 'to-zoho',
                  payload: JSON.stringify(payload),
                });

                try {
                  // Cancel subscription
                  await subscriptionService.cancelSubscription(organization.billing.subscriptionId);
                  console.log(
                    'Cancelled organization with no payment method and overdue invoices:',
                    orgSnapshot.id,
                    organization.billing.subscriptionId,
                    invoiceDate,
                    organization.billing.paymentMethodIsOffline,
                    new Date().toISOString()
                  );
                } catch (e) {
                  await log.update({error: e.message});
                  // throw e;
                }
              }
            } else {
              // Send warning email
              const emails = organizationsService.getOwnerEmails(organization);
              const emailSubstitutions = {
                'ORG-ID': orgSnapshot.id,
                'ORG-NAME': organization.name,
                'CANCEL-DAYS': cancelAfterDays,
                'CANCEL-DATE': toShortISO(cancelDate),
              };
              await emailsService.sendEmails('hub', 'paymentRequired', emails, emailSubstitutions);

              // Hub notification
              await notificationsService.notifyGeneric(orgSnapshot.ref, 'Payment method required', 'trialEnded'); // Re-use 'trialEnded' action

              // Set payment warning date
              const updateBody = {'billing.paymentMethodWarnDate': new Date()};
              await organizationsService.update(orgSnapshot.id, updateBody);

              console.log(
                'Warned organization with no payment method and overdue invoices:',
                orgSnapshot.id,
                organization.billing.subscriptionId,
                invoiceDate,
                organization.billing.paymentMethodIsOffline,
                new Date().toISOString()
              );
            }
          }
        }
      }
    }

    await wait(500);
  }
}

const opts: functions.RuntimeOptions = {
  timeoutSeconds: 540,
  memory: '8GB',
};

export const cronBilling = functions
  .runWith(opts)
  .pubsub.schedule('0 0 * * *')
  .onRun(() => billingCron());
