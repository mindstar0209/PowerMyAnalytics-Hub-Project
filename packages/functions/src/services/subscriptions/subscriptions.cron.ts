import * as functions from 'firebase-functions';
import {OrganizationsService} from '../organizations/organizations.service';
import {Organization, OrganizationDocument} from '../../../../shared/types/organization';
import {subscriptionService} from './zoho.service';
import {calculateBilling} from '../../../../shared/utils/billing/billing';
import {mysqlDate} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {SystemLogsService} from '../system-logs/system-logs.service';
import {wait} from '../../../../shared/utils/wait/wait';
import {dayTime} from '../../../../shared/utils/date/date';

export async function billingCron() {
  const organizations = await OrganizationsService.listActive();

  // Handle prorating for yearly 'live' subscriptions with monthly updates
  await handleProrating(organizations);

  // Handle billing cost mismatches
  await handleBillingMismatch(organizations);
}

async function handleBillingMismatch(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Compare Zoho billing to PMA billing
  const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];
  const logEntries: any[] = [];

  // Get pricing so its cached
  const pricing = await subscriptionService.getPricing();

  await Promise.all(organizations.map(async orgSnapshot => {
    const organization = orgSnapshot.data() as OrganizationDocument;

    try {
      const billing = calculateBilling(organization as any as Organization, pricing);
      const billingTotalCost = Number(billing.totalCost.toFixed(2));

      if (organization.billing.nextBilling.amount !== billingTotalCost) {
        const addons = await OrganizationsService.getZohoAddons(organization.billing);

        console.log('Billing incorrect:', orgSnapshot.id, organization.billing.status, organization.billing.planCode, organization.billing.nextBilling.amount, billingTotalCost);
        toUpdate.push([orgSnapshot, addons]);

        // Log to SQL
        const addonsInfo = addons.map(a => a.quantity == 0 ? '' : a.addon_code + '=' + a.quantity.toString()).join(',');
        logEntries.push({
          date: mysqlDate(new Date()),
          organizationId: orgSnapshot.id,
          planCode: organization.billing.planCode,
          addons: addonsInfo,
          couponCode: organization.billing.coupon ? organization.billing.coupon.code : null,
          couponAmount: organization.billing.coupon ? organization.billing.coupon.discountAmount : null,
          totalCostZoho: organization.billing.nextBilling.amount,
          totalCostPma: billingTotalCost
        });
      }
    } catch(e) {
      console.error('Billing exception', e);
    }
  }));

  await SystemLogsService.log('billing', logEntries);

  // Update Zoho
  console.log('Subscription addon updates to make (billing mismatch):', toUpdate.length);
  await updateAddonsZoho(toUpdate, false);
}

export async function handleProrating(organizations: FirebaseFirestore.QueryDocumentSnapshot[]) {
  // Handle prorating for yearly 'live' subscriptions by making monthly updates to addons
  const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];

  await Promise.all(organizations.map(async orgSnapshot => {
    const organization = orgSnapshot.data() as OrganizationDocument;

    // Only handle yearly 'live' subscriptions
    const isYearly = organization.billing.planCode !== undefined && organization.billing.planCode.indexOf('YRLY') > -1;
    if (!isYearly || organization.billing.status !== 'live') {
      return;
    }

    // Only handle subscriptions where the currentBilling amount and nextBilling amount differ
    if (organization.billing.currentBilling && organization.billing.currentBilling.amount === organization.billing.nextBilling.amount) {
      return;
    }

    // Handle monthly update to subscription on its billing day-of-month
    if (organization.billing.nextBilling.date) {
      const today = new Date();
      const billingDate = organization.billing.nextBilling.date.toDate();
      billingDate.setFullYear(today.getFullYear());

      const todayDayOfMonth = today.getDate();
      let billingDayOfMonth = billingDate.getDate();

      // Handle current month with fewer days than the billing day-of-month
      const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() +1, 0).getDate();
      if (billingDayOfMonth > lastDayThisMonth) {
        billingDayOfMonth = lastDayThisMonth;
      }

      // Update Zoho addons only if the current date is not within a window of time on either side of the billing date
      const isSafetyWindow = Math.abs(billingDate.getTime() - today.getTime()) <= 2 * dayTime;

      if (billingDayOfMonth === todayDayOfMonth && !isSafetyWindow) {
        const addons = await OrganizationsService.getZohoAddons(organization.billing);
        console.log('Prorating update:', orgSnapshot.id, organization.billing.status, organization.billing.planCode, billingDayOfMonth, addons);
        toUpdate.push([orgSnapshot, addons]);
      }
    }
  }));

  // Update Zoho, forcing immediate update
  console.log('Subscription addon updates to make (prorating yearly):', toUpdate.length);
  await updateAddonsZoho(toUpdate, true);
}

async function updateAddonsZoho(updates: [FirebaseFirestore.QueryDocumentSnapshot, any[]][], forceImmediateUpdate = false) {
  // Update Zoho, max 100 API calls per minute
  for (const orgUpdates of chunkArray(updates, 10)) {
    await Promise.all(orgUpdates.map(([orgSnapshot, addons]) => subscriptionService.update(orgSnapshot, addons, forceImmediateUpdate)));
    await wait(10000);
  }
}

export const cronBilling = functions.pubsub.schedule('0 0 * * *').onRun(() => billingCron());
