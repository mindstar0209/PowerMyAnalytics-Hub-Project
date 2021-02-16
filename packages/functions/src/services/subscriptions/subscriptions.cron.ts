import * as functions from 'firebase-functions';
import {OrganizationsService} from '../organizations/organizations.service';
import {Organization, OrganizationDocument} from '../../../../shared/types/organization';
import {subscriptionService} from './zoho.service';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {wait} from '../../../../shared/utils/wait/wait';
import {calculateBilling} from '../../../../shared/utils/billing/billing';

export async function subscriptionsCron() {
  const organizations = await OrganizationsService.listActive();

  const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];

  // Get pricing so its cached
  const pricing = await subscriptionService.getPricing();

  await Promise.all(organizations.map(async orgSnapshot => {
    const organization = orgSnapshot.data() as OrganizationDocument;

    const billing = calculateBilling(organization as any as Organization, pricing);
    const billingTotalCost = Number(billing.totalCost.toFixed(2));

    if (organization.billing.nextBilling.amount !== billingTotalCost) {
      const {addons} = await OrganizationsService.getAddonsLimits(organization.billing);
      if (addons.length === 0) {
        return;
      }

      console.log('Billing incorrect:', orgSnapshot.id, organization.billing.planCode, organization.billing.nextBilling.amount, billingTotalCost);
      toUpdate.push([orgSnapshot, addons]);
    }
  }));

  console.log('Billing updates to make:', toUpdate.length);

  // 100 API calls per minute
  for (const orgUpdates of chunkArray(toUpdate, 10)) {
    await Promise.all(orgUpdates.map(([orgSnapshot, addons]) => subscriptionService.update(orgSnapshot, addons)));
    await wait(10000);
  }
}

export const cronUpdateSubscriptions = functions.pubsub.schedule('0 0 * * *').onRun(() => subscriptionsCron());

