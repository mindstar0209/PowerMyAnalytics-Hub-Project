import {OrganizationDocument, SubscriptionPlan} from '../../types/organization';
import {calculateAddonPrice, calculateBilling, calculateUsageBreakdown} from './billing';
import {expect} from 'expect';

// TODO import lodash
function deepCopy<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

describe('Billing', () => {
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
      addons: {},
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

  const pricing: {addons: SubscriptionPlan[]; plans: SubscriptionPlan[]} = require('./pricing_2023_03_16.json');

  it(`should get no data sources for empty organization`, () => {
    const newOrganization = deepCopy(organization);
    const result = calculateUsageBreakdown(newOrganization);
    expect(result.dataSources).toEqual({});
    expect(result.dataSourceBreakdownData).toEqual([]);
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
