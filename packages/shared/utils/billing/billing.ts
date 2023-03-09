import {ConnectorUsage, Organization, SubscriptionPlan} from '../../types/organization';
import {PricingInterface} from '../../interfaces/zoho-subscriptions.interface';
import {Dictionary} from '../../interfaces/dictionary.interface';
import {Timestamp} from 'firebase/firestore';
import {getAllAccountUsage, getAllAccountUsageOld} from '../usage/usage';

export function calculateBilling(organization: Organization, pricing: PricingInterface, useOldUsage: boolean = false) {
  // Return data for backend process or for billing webpage

  // Set plan info
  const planCode = organization.billing.planCode;

  if (!planCode) {
    throw new Error(`Subscription has no plan code for organization '${organization.name}'`);
  }

  const planIsYearly = planCode.indexOf('YRLY') > -1;
  const plan = pricing.plans.find(p => [p.monthlyCode, p.yearlyCode].indexOf(planCode) > -1);

  if (!plan) {
    throw new Error(`Unrecognized subscription plan code '${planCode}' for organization '${organization.name}'`);
  }

  // Set plan addon limits explicitly, using -1 to mean infinity
  const planLimits = {
    accounts: plan.accounts || 0,
    businessLocations: plan.businessLocations || 0,
    members: plan.members || -1,
    dataSources: plan.dataSources || -1,
    spreadsheets: plan.spreadsheets || 0,
  };

  // Calculate addons used
  const planAddons = {
    accounts: 0,
    businessLocations: 0,
    members: 0,
    dataSources: 0,
    spreadsheets: 0,
  };

  // Spreadsheet addon is billable when the lastUsed date is within the current billing period and when the integration status is 'live'
  const planIncludesSpreadsheet = plan.spreadsheets && plan.spreadsheets === 1;

  if (
    !planIncludesSpreadsheet &&
    organization.integrations &&
    organization.integrations.sheets &&
    organization.integrations.sheets.usedLast
  ) {
    const integrationStatus = organization.integrations.sheets.status;
    let integrationUsedLast = organization.integrations.sheets.usedLast;

    if (!(integrationUsedLast instanceof Date)) {
      integrationUsedLast = (integrationUsedLast as Timestamp).toDate();
    }

    if (integrationStatus === 'live') {
      let lastPeriodEnd = new Date('2020-01-01');
      if (organization.billing.lastBilling && organization.billing.lastBilling.date) {
        lastPeriodEnd = organization.billing.lastBilling.date;

        if (!(lastPeriodEnd instanceof Date)) {
          lastPeriodEnd = (lastPeriodEnd as Timestamp).toDate();
        }
      }

      if (integrationUsedLast.getTime() > lastPeriodEnd.getTime()) {
        planAddons.spreadsheets = 1;
      }
    }
  }

  // Member addons (exclude powermyanalytics)
  const usersCount = organization.usersData
    ? organization.usersData.filter(u => u.email && !u.email.endsWith('@powermyanalytics.com')).length
    : 0;
  planAddons.members = planLimits.members === -1 ? 0 : Math.max(0, usersCount - planLimits.members);

  // Business location addons
  const {dataSources, dataSourceBreadkdownData} = calculateUsageBreakdown(organization, useOldUsage);
  dataSourceBreadkdownData.forEach(breakdown => {
    planAddons.businessLocations += Math.max(0, breakdown.businessLocations - planLimits.businessLocations);
  });

  // Account addons:  Reduce each connector accounts usage by the allowed accounts, but only for the most-used datasources up to the datasource limit of the plan
  dataSourceBreadkdownData.sort((a, b) => (a.accounts > b.accounts ? -1 : 1));

  // Connector addons
  const {dataSourceAddon, connectorBreakdownData} = calculateUsageBreakdown(organization, useOldUsage);
  connectorBreakdownData.forEach(breakdown => {
    planAddons.businessLocations += Math.max(0, breakdown.connectors - planLimits.dataSources);
  });
  // const connectorCount += Math.max(0, breakdown.dataSources - planLimits.businessLocations);
  // planAddons.connectors = planLimits.dataSources === -1 ? 0 : Math.max(0, connectorCount - planLimits.dataSources);

  dataSourceBreadkdownData.forEach((connectorUsage, i) => {
    if (planLimits.dataSources === -1 || i < planLimits.dataSources) {
      connectorUsage.accountsAllowed = planLimits.accounts;

      // Agency subscriptions only charge for account overages for the single most-used data source
      if (
        (planCode.indexOf('PRO23') > -1 && i > 0) ||
        (planCode.indexOf('BIZ23') > -1 && i > 0) ||
        (planCode.indexOf('SNGL23') > -1 && i > 0)
      ) {
        connectorUsage.accountsAddon = 0;
      } else {
        connectorUsage.accountsAddon = Math.max(0, connectorUsage.accounts - planLimits.accounts);
      }
    } else {
      connectorUsage.accountsAllowed = 0;
      connectorUsage.accountsAddon = connectorUsage.accounts;
    }

    planAddons.accounts += connectorUsage.accountsAddon;
  });

  // Build cost breakdown
  const costBreakDown = calculateCostBreakdown(planCode, planIsYearly, plan, planAddons, pricing);

  // Handle coupon
  let totalCost = costBreakDown.totals.totalGrand;
  if (organization.billing.coupon) {
    totalCost = totalCost - organization.billing.coupon.discountAmount;
  }

  // Return data
  return {
    planCode: planCode,
    planIsYearly: planIsYearly,
    plan: plan,
    connectors: connectors,
    connectorBreadkdownData: connectorBreadkdownData,
    dataSources: dataSources,
    dataSourceBreadkdownData: dataSourceBreadkdownData,
    costBreakDown: costBreakDown,
    totalCost: totalCost,
    addons: planAddons,
    limits: planLimits,
  };
}

export function calculateBillingEstimate(estimateInput: any, pricing: PricingInterface) {
  // Calculate cost estimate for each plan
  const estimates: any[] = [];

  pricing.plans.forEach((plan: SubscriptionPlan) => {
    const planIsYearly = estimateInput.planIsYearly;
    const planCode = plan.monthlyCode;

    // Set plan addon limits, using -1 to mean unlimited
    const planLimits = {
      accounts: plan.accounts || 0,
      businessLocations: plan.businessLocations || 0,
      members: plan.members || -1,
      dataSources: plan.dataSources || -1,
      spreadsheets: plan.spreadsheets || 0,
    };

    // Set plan addons used
    const planAddons = {
      accounts: Math.max(0, estimateInput.accounts - planLimits.accounts),
      businessLocations: Math.max(0, estimateInput.locations - planLimits.businessLocations),
      members: planLimits.members === -1 ? 0 : Math.max(0, estimateInput.users - planLimits.members),
      dataSources: 2, // Even though dataSource is not an addon, include for consistency with the plan limits
      spreadsheets: Math.max(0, (estimateInput.spreadsheet ? 1 : 0) - planLimits.spreadsheets),
    };

    const costBreakDown = calculateCostBreakdown(planCode, planIsYearly, plan, planAddons, pricing);
    const costBreakDownPlus = {
      planCode: planCode,
      ...costBreakDown,
    };

    estimates.push(costBreakDownPlus);
  });

  return estimates;
}

function calculateUsageBreakdown(org: Organization, useOldUsage: boolean = false) {
  // Get connector usage
  const dataSourceBreadkdownData: any[] = [];
  const data: Dictionary = {};

  let connectorUsage: ConnectorUsage[] = [];
  if (useOldUsage) {
    connectorUsage = getAllAccountUsageOld(org);
  } else {
    connectorUsage = getAllAccountUsage(org);
  }

  connectorUsage.forEach(u => {
    if (!(u.connector in data)) {
      data[u.connector] = {
        accounts: 0,
        businessLocations: 0,
        connectors: 0,
      };
    }

    // Increment accounts only for those that are active
    if (u.usageIsActive) {
      if (u.connector !== 'google_mybusiness') {
        data[u.connector].accounts++;
      } else {
        data[u.connector].businessLocations++;
      }
    }

    // Increment connectors only for those that are active
    if (u.usageIsActive) {
      if (u.connector !== 'google_mybusiness') {
        if (u.connector !== 'google_mybusiness') {
          data[u.connector].connectorAddon++;
        }
      }
    }
  });

  // Build connector usage breakdown
  Object.keys(data).forEach(connector => {
    dataSourceBreadkdownData.push({
      connector,
      businessLocations: data[connector].businessLocations,
      businessLocationsCost: 0,
      accounts: data[connector].accounts,
      accountsAddon: 0, // The number of account addons that will be counted towards the bill
      accountsAllowed: 0, // The number of accounts allowed by the plan
      accountsCost: 0,
      connectors: data[connector].connectors,
      connectorAddon: 0, // The number of connector addons that will be counted towards the bill
      connectorCost: 0,
    });
  });

  return {
    connectors: data,
    connectorBreadkdownData: dataSourceBreadkdownData,
    dataSources: data,
    dataSourceBreadkdownData: dataSourceBreadkdownData,
  };
}

function calculateCostBreakdown(
  planCode: string,
  planIsYearly: boolean,
  plan: SubscriptionPlan,
  planAddons: any,
  pricing: any
): any {
  // Plan
  const planCurrentCodeBase = planCode.split('-')[0];
  const planPrice = planCurrentCodeBase === 'CART' ? 0 : planIsYearly ? plan.yearlyPrice : plan.monthlyPrice; // Plan price, 0 for alacarte

  // Addons
  const addonLocation = pricing.addons.find((a: any) => a.id === (plan.locationAddonId ?? 'location'));
  const addonUser = pricing.addons.find((a: any) => a.id === 'member');
  const addonSpreadsheet = pricing.addons.find((a: any) => a.id === 'spreadsheets');
  const addonAccount = pricing.addons.find((a: any) => a.id === plan.accountAddonId);
  const addonConnector = pricing.addons.find((a: any) => a.id === 'connector');

  // Addons pricing
  const addonAccountPrice = calculateAddonPrice(planAddons.accounts, addonAccount, planIsYearly);
  const addonLocationPrice = calculateAddonPrice(planAddons.businessLocations, addonLocation, planIsYearly);
  const addonConnectorPrice = calculateAddonPrice(planAddons.dataSources, addonConnector, planIsYearly);

  // Totals
  const totalPlan = planPrice;
  const totalAddonAccounts = planAddons.accounts * addonAccountPrice;
  const totalAddonLocations = planAddons.businessLocations * addonLocationPrice;
  const totalAddonMembers = planAddons.members * (planIsYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice);
  const totalAddonSpreadsheets =
    planAddons.spreadsheets * (planIsYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice);
  const totalAddonConnectors = planAddons.dataSources * addonConnectorPrice;
  const totalAddons = totalAddonAccounts + totalAddonLocations + totalAddonMembers + totalAddonSpreadsheets;
  // const totalConnectors = 1;

  const totals = {
    totalPlan: totalPlan,
    totalAddons: totalAddons,
    totalGrand: totalPlan + totalAddons,
  };

  // Build cost breakdown
  const costBreakdownData = [];

  // Header
  costBreakdownData.push({
    rowType: 'header',
    rowLabel: '',
    plan: 'planTitle',
    accounts: 'columnCostAccounts',
    locations: 'columnCostLocations',
    users: 'columnCostUsers',
    spreadsheets: 'columnCostSpreadsheets',
    connectors: 'columnCostConnectors',
  });

  // Price
  costBreakdownData.push({
    rowType: 'price',
    rowLabel: 'columnCostUnitPrice',
    plan: planPrice,
    accounts: addonAccountPrice,
    locations: addonLocationPrice,
    users: planIsYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice,
    spreadsheets: planIsYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice,
    connectors: addonConnectorPrice,
  });

  // Quantity
  costBreakdownData.push({
    rowType: 'quantity',
    rowLabel: 'columnCostQuantity',
    plan: 1,
    accounts: planAddons.accounts,
    locations: planAddons.businessLocations,
    users: planAddons.members,
    spreadsheets: planAddons.spreadsheets,
    connectors: planAddons.dataSources,
  });

  // Totals
  costBreakdownData.push({
    rowType: 'total',
    rowLabel: 'columnCostTotals',
    plan: totalPlan,
    accounts: totalAddonAccounts,
    locations: totalAddonLocations,
    users: totalAddonMembers,
    spreadsheets: totalAddonSpreadsheets,
    connectors: totalAddonConnectors,
  });

  // Return data
  return {
    totals: totals,
    costBreakdownData: costBreakdownData,
    addonAccountPrice: addonAccountPrice,
    addonLocationPrice: addonLocationPrice,
    addonConnectorPrice: addonConnectorPrice,
  };
}

function calculateAddonPrice(addonQuantity: number, planAddon: any, planIsYearly: boolean) {
  // Get addon price, handling volume pricing. E.G. {1: 9.95, 3: 8.35, 8: 6.25}

  let addonPrice = 0;
  let volumePricing;

  if (planIsYearly && planAddon.yearlyPriceVolume) {
    volumePricing = planAddon.yearlyPriceVolume;
  } else if (!planIsYearly && planAddon.monthlyPriceVolume) {
    volumePricing = planAddon.monthlyPriceVolume;
  }

  if (volumePricing) {
    const volumeMinimums = Object.keys(volumePricing)
      .map(volume => parseInt(volume, 10))
      .sort((a, b) => b - a);
    for (const volumeMinimum of volumeMinimums) {
      if (addonQuantity >= volumeMinimum) {
        addonPrice = volumePricing[volumeMinimum.toString()];
        break;
      }
    }
  } else if (planIsYearly) {
    addonPrice = planAddon.yearlyPrice;
  } else {
    addonPrice = planAddon.monthlyPrice;
  }

  return addonPrice;
}
