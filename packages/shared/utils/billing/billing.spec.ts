import {OrganizationDocument, SubscriptionPlan} from '../../types/organization';
import {calculateAddonPrice, calculateBilling, calculateUsageBreakdown} from './billing';
// import * as json from '../billing/0vE0pTHcceAimLXFmbUK.json';
// import { Organization, Pricing } from './types';
import expect from 'expect';
import 'jest';
// TODO import lodash
function deepCopy<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

describe('Billing', () => {
  const jsonFile = require('../../../../local scripts/0vE0pTHcceAimLXFmbUK.json');
  // if (jsonFile) {
  //   console.log('jsonFile', jsonFile);
  //   const collection = json.billing;
  //   console.log('collection', collection);
  // }
  // const organization: OrganizationDocument = require('../billing/0vE0pTHcceAimLXFmbUK.json') as OrganizationDocument;
  //
  const organization: OrganizationDocument = {
    connections: new Map(),
    billing: {
      planCode: 'testPlanCode',
      lastBilling: null,
      currentBilling: null,
      nextBilling: null,
      customerId: 'testCustomerId',
      subscriptionId: 'testSubscriptionId',
      status: 'live',
      provider: 'zoho',
      addons: {
        accountA: 80,
        accountB: 80,
      },
      users: [],
    },
    integrations: {
      // sheets: {
      //   usedFirst: Timestamp.now(),
      //   usedLast: Timestamp.now(),
      //   status: "live",
      // },
    },
  } as Partial<OrganizationDocument> as OrganizationDocument;

  const pricing: {
    addons: SubscriptionPlan[];
    plans: SubscriptionPlan[];
  } = require('../../../../local scripts/pricing_2023_03_20.json');

  it(`should get no data sources for empty organization`, () => {
    const newOrganization = deepCopy(organization);
    const result = calculateUsageBreakdown(newOrganization);
    expect(result.dataSources).toEqual({});
    expect(result.dataSourceBreakdownData).toEqual([]);
  });

  describe('new account counting behaviour', () => {
    function getOrganizationWithAccounts() {
      const newOrganization = deepCopy(organization);
      const accounts = 100;

      newOrganization.usage = new Map();
      newOrganization.connections = new Map();
      for (let dataSource of ['accountA', 'accountB']) {
        const account = new Map();
        const connector = new Map();
        newOrganization.connections.set(dataSource, {type: dataSource} as any);
        for (let i = 0; i < accounts; i++) {
          account.set(String(i), {
            date: '',
            name: 'Test',
            isActive: true,
          });
        }
        connector.set(dataSource, account);
        newOrganization.usage.set(dataSource, connector);
      }
      return newOrganization;
    }

    it(`Organization with 100 A accounts and 100 B accounts, and PRO plan should have 160 account addons`, () => {
      const newOrganization = getOrganizationWithAccounts();
      newOrganization.billing.planCode = 'PRO';

      const result = calculateBilling(newOrganization, pricing);

      expect(result.addons.accounts).toEqual(160);
    });
    it(`Organization with 100 A accounts and 100 B accounts, and PRO23 plan should have 80 account addons`, () => {
      const newOrganization = getOrganizationWithAccounts();
      newOrganization.billing.planCode = 'PRO23';

      const result = calculateBilling(newOrganization, pricing);

      expect(result.addons.accounts).toEqual(80);
    });
  });

  for (const plan of pricing.plans) {
    const codes = {
      [plan.monthlyCode]: plan.monthlyPrice,
      [plan.yearlyCode]: plan.yearlyPrice,
    };
    describe(`Plan ${plan.id}`, () => {
      for (const [code, price] of Object.entries(codes)) {
        const isYearly = code.includes('YRLY');
        const priceCode = isYearly ? 'yearlyPrice' : 'monthlyPrice';
        const memberPrice = pricing.addons.find(addon => addon.id === 'member')[priceCode];
        const dataSourceAddon = pricing.addons.find(addon => addon.id === plan.dataSourceAddonId);
        const accountAddon = pricing.addons.find(addon => addon.id === plan.accountAddonId);

        describe(`Code ${code}`, () => {
          const newBaseOrganization = deepCopy(organization);
          newBaseOrganization.billing.planCode = code;

          it(`should calculate billing total for plan ${code}, empty organization`, () => {
            const newOrganization = deepCopy(newBaseOrganization);
            const result = calculateBilling(newOrganization, pricing);
            expect(result.totalCost).toEqual(price);
          });

          it(`should calculate billing total for plan ${code}, with 100 members`, () => {
            const newOrganization = deepCopy(newBaseOrganization);
            const members = 100;

            newOrganization.usersData = new Array(members).fill({email: 'test@test.com'});
            const result = calculateBilling(newOrganization, pricing);
            const estimatedPrice = plan.members ? price + (members - plan.members) * memberPrice : price;
            expect(result.totalCost).toEqual(estimatedPrice);
          });

          it(`should calculate billing total for plan ${code}, with 100 data sources`, () => {
            const newOrganization = deepCopy(newBaseOrganization);
            const dataSources = 100;

            newOrganization.usage = new Map();
            newOrganization.connections = new Map();
            for (let i = 0; i < dataSources; i++) {
              const connector = new Map();
              const account = new Map();
              account.set(String(i), {
                date: '',
                name: 'Test',
                isActive: true,
              });
              connector.set(String(i), account);
              newOrganization.usage.set(String(i), connector);

              newOrganization.connections.set(String(i), {
                type: String(i),
              } as any);
            }

            // Neutralize account addon prices
            const newPricing = deepCopy(pricing);
            const accountAddons = new Set(newPricing.plans.map(plan => plan.accountAddonId));
            for (const addon of newPricing.addons) {
              if (accountAddons.has(addon.id)) {
                addon.monthlyPrice = addon.yearlyPrice = 0;
                addon.monthlyPriceVolume = addon.yearlyPriceVolume = {1: 0};
              }
            }

            const result = calculateBilling(newOrganization, newPricing);

            const billedDataSources = dataSources - plan.dataSources;
            const estimatedDataSourcesPrice =
              billedDataSources * calculateAddonPrice(billedDataSources, dataSourceAddon, isYearly);
            // const billedAccounts = dataSources - plan.accounts;
            // const estimatedAccountsPrice = billedAccounts * calculateAddonPrice(billedAccounts, accountAddon, isYearly);
            const estimatedPrice = plan.dataSources ? price + estimatedDataSourcesPrice : price;

            expect(result.totalCost).toEqual(estimatedPrice);
          });
        });
      }
    });
  }
});
