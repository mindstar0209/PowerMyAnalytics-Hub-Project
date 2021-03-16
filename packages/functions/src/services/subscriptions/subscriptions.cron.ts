import * as functions from 'firebase-functions';
import {OrganizationsService} from '../organizations/organizations.service';
import {Organization, OrganizationDocument} from '../../../../shared/types/organization';
import {subscriptionService} from './zoho.service';
import {calculateBilling} from '../../../../shared/utils/billing/billing';
import {mysqlDate} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {SystemLogsService} from '../system-logs/system-logs.service';
import {wait} from '../../../../shared/utils/wait/wait';


export async function billingCron() {
  // Compare Zoho billing to PMA billing
  const organizations = await OrganizationsService.listActive();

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

  console.log('Billing updates to make:', toUpdate.length);

  // Update Zoho, max 100 API calls per minute
  for (const orgUpdates of chunkArray(toUpdate, 10)) {
    await Promise.all(orgUpdates.map(([orgSnapshot, addons]) => subscriptionService.update(orgSnapshot, addons)));
    await wait(10000);
  }
}

export const cronBilling = functions.pubsub.schedule('0 0 * * *').onRun(() => billingCron());
