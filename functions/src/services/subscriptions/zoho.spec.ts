///<reference path="../../http/type.d.ts" />

import * as expect from 'expect';
import {zohoSubscriptionsServiceConfig} from '../../config/zoho';
import {subscriptionService, ZohoSubscriptionsService} from './zoho.service';
import {ConnectorsList} from '../../connectors';
let addons: any[];

const zoho: ZohoSubscriptionsService = subscriptionService as ZohoSubscriptionsService;

describe('Zoho', async function () {
  this.timeout(10000);

  // @ts-ignore
  before(async () => {
    const res = await zoho.request(`addons?plan_code=${zohoSubscriptionsServiceConfig.planCode.monthly}`);
    addons = (res as any).addons;
  });

  ConnectorsList.forEach(connector => {
    const baseServiceName = connector.provider.type.toUpperCase();
    const serviceName = connector.type.toUpperCase();

    describe(connector.title, () => {
      it(`Addon code ${serviceName} should exists for Service Name in Zoho`, () => {
        expect(addons.find((e: any) => e.addon_code === serviceName)).toBeDefined();
      });

      if (serviceName !== baseServiceName) {
        it(`Addon code ${baseServiceName} should exists for Base Service Name in Zoho`, () => {
          expect(addons.find((e: any) => e.addon_code === baseServiceName)).toBeDefined();
        });
      }
    });
  });

  Object.keys(zohoSubscriptionsServiceConfig.planCode).forEach(planCode => {
    const addon = (planCode + "_volume").toUpperCase();
    it(`Addon code ${addon} should exists for Volume in Zoho`, () => {
      expect(addons.find((e: any) => e.addon_code === addon)).toBeDefined();
    });
  })
});
