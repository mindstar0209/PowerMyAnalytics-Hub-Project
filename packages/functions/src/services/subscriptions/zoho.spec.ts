///<reference path="../../http/type.d.ts" />

import {SubscriptionsService} from './zoho.service';
import * as expect from 'expect';
import {SubscriptionPlan} from '../../../../shared/types/organization';
import {subscriptionService} from '../index';


const zoho: SubscriptionsService = subscriptionService as SubscriptionsService;

describe('Zoho', async function () {
  this.timeout(10000);

  const {plans} = await zoho.getPricing();
  plans.forEach((plan: SubscriptionPlan) => {
    [plan.monthlyCode, plan.yearlyCode].forEach((code: string) => {

      it(`Plan code "${code}" should exist`, async () => {
        const res = await zoho.request(`addons?plan_code=${code}`);
        console.log(res);
        expect(res).toBeFalsy();
      });
    });
  });
});
