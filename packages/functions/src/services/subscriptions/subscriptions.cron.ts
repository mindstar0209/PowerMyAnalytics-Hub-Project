import * as functions from 'firebase-functions';
import {OrganizationsService} from '../organizations/organizations.service';
import {OrganizationDocument} from '../../../../shared/types/organization';
import {subscriptionService} from './zoho.service';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {wait} from '../../../../shared/utils/wait/wait';


export async function subscriptionsCron() {
  // const subscriptions = await subscriptionService.list();
  const organizations = await OrganizationsService.listActive();

  // const subscriptionsMap: Dictionary = {};
  // for (const sub of subscriptions) {
  //   subscriptionsMap[sub.subscription_id] = sub;
  // }

  const toUpdate: [FirebaseFirestore.QueryDocumentSnapshot, any[]][] = [];

  // Get pricing so its cached
  await subscriptionService.getPricing();

  await Promise.all(organizations.map(async orgSnapshot => {
    const organization = orgSnapshot.data() as OrganizationDocument;

    if ([0, 29.95, 74.95, 224.95].includes(organization.billing.nextBilling.amount)) { // Suspicious
      const {addons} = await OrganizationsService.getAddonsLimits(organization.billing);

      if (addons.length === 0) {
        return;
      }

      console.log('WILL update', orgSnapshot.id);
      toUpdate.push([orgSnapshot, addons]);
    }
  }));

  // 100 API calls per minute
  for (const orgUpdates of chunkArray(toUpdate, 10)) {
    await Promise.all(orgUpdates.map(([orgSnapshot, addons]) => subscriptionService.update(orgSnapshot, addons)));
    await wait(Math.random() * 10000);
  }
}

export const cronUpdateSubscriptions = functions.pubsub.schedule('0 0 * * *').onRun(() => subscriptionsCron());

