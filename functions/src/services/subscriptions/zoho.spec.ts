///<reference path="../../http/type.d.ts" />

import {subscriptionService, ZohoSubscriptionsService} from './zoho.service';
import * as expect from 'expect';
import {SubscriptionPlan} from '../../../../shared/types/organization';


const zoho: ZohoSubscriptionsService = subscriptionService as ZohoSubscriptionsService;

describe('Zoho', async function () {
  this.timeout(10000);

  const plans = await zoho.getPlans();
  console.log({plans});
  plans.forEach((plan: SubscriptionPlan) => {
    [plan.monthlyCode, plan.yearlyCode].forEach((code: string) => {

      it(`Plan code "${code}" should exist`, async () => {
        const res = await zoho.request(`addons?plan_code=${code}`);
        console.log(res);
        expect(res).toBeFalsy();
      })
    });
  });
});
