import {ConnectorUsage, Organization, SubscriptionPlan} from '../../types/organization';
import {PricingInterface} from '../../interfaces/zoho-subscriptions.interface';
import {Dictionary} from '../../interfaces/dictionary.interface';
import {Timestamp} from 'firebase/firestore';
import {getAllAccountUsage, getAllAccountUsageOld} from '../usage/usage';

export function calculateBilling(
  organization: Organization<any>,
  pricing: PricingInterface,
  useOldUsage: boolean = false
) {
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
    connectors: -1,
    members: plan.members || -1,
    dataSources: plan.dataSources || -1,
    spreadsheets: plan.spreadsheets || 0,
  };

  // Calculate addons used
  const planAddons = {
    accounts: 0,
    businessLocations: 0,
    members: 0,
    dataSources: 0, // dataSources reflects the additional connectors used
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

  if (planLimits.members > -1) {
    planAddons.members = Math.max(0, usersCount - planLimits.members);
  }

  // Business location addons
  const {dataSources, dataSourceBreakdownData, totalDataSources} = calculateUsageBreakdown(organization, useOldUsage);
  dataSourceBreakdownData.forEach(breakdown => {
    planAddons.businessLocations += Math.max(0, breakdown.businessLocations - planLimits.businessLocations);
  });

  // Account addons:
  // Reduce each connector accounts usage by the allowed accounts
  // only for the most-used data sources up to the data source limit of the plan
  dataSourceBreakdownData.sort((a, b) => (a.accounts > b.accounts ? -1 : 1));

  dataSourceBreakdownData.forEach((connectorUsage, i) => {
    if (planLimits.dataSources === -1 || i < totalDataSources) {
      connectorUsage.accountsAllowed = planLimits.accounts;
      // connectorUsage.dataSourcesAllowed = planLimits.dataSources;

      // SNGL23, PRO23 and BIZ23 subscriptions only charge for account overages for the single most-used data source
      if (plan.accountsOverageMax && i > 0) {
        connectorUsage.accountsAddon = 0;
        // connectorUsage.dataSourcesAllowed = 0;
      } else {
        connectorUsage.accountsAddon = Math.max(0, connectorUsage.accounts - planLimits.accounts);
        // connectorUsage.dataSourcesAllowed = Math.max(0, connectorUsage.dataSources - planLimits.dataSources);
      }
    } else {
      connectorUsage.accountsAllowed = 0;
      // connectorUsage.dataSourcesAllowed = 0;
      connectorUsage.accountsAddon = connectorUsage.accounts;
      // connectorUsage.dataSourcesAddon = connectorUsage.dataSources;
    }

    planAddons.accounts += connectorUsage.accountsAddon;
    // planAddons.dataSources = connectorUsage.dataSourcesAddon;
  });

  // Data source addons
  if (planLimits.dataSources > -1) {
    planAddons.dataSources = Math.max(0, totalDataSources - planLimits.dataSources);
  }

  // Build cost breakdown
  const costBreakDown = calculateCostBreakdown(planCode, planIsYearly, plan, planAddons, pricing);

  // Handle coupon
  let totalCost = costBreakDown.totals.totalGrand;
  if (organization.billing.coupon) {
    totalCost = totalCost - organization.billing.coupon.discountAmount;
  }
  console.log('datascourcebreakdown', dataSourceBreakdownData);
  // Return data
  return {
    planCode: planCode,
    planIsYearly: planIsYearly,
    plan: plan,
    dataSources: dataSources,
    dataSourceBreakdownData: dataSourceBreakdownData,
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
      dataSources: Math.max(0, estimateInput.dataSources - planLimits.dataSources), // Even though dataSource is not an addon, include for consistency with the plan limits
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

export function calculateUsageBreakdown(org: Organization<any>, useOldUsage: boolean = false) {
  // Get connector usage
  const dataSourceBreakdownData: any[] = [];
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
        dataSources: 0,
      };
    }
    // Increment accounts only for those that are active
    if (u.usageIsActive) {
      if (u.connector !== 'google_mybusiness') {
        data[u.connector].accounts++;
        // data[u.connector].dataSources++;
      } else {
        data[u.connector].businessLocations++;
      }

      // if (data[u.connector].dataSources > 1) {
      //   data[u.connector].dataSources = 1;
      // }
    }
  });

  // Data Sources Count

  const connectorCount: Set<string> = new Set();
  connectorUsage.forEach(u => {
    if (u.connector && u.usageIsActive) {
      connectorCount.add(u.connector);
    }
  });

  // Build connector usage breakdown
  Object.keys(data).forEach(connector => {
    dataSourceBreakdownData.push({
      connector,
      businessLocations: data[connector].businessLocations,
      businessLocationsCost: 0,
      dataSourcesCost: 0, // data[connector].dataSources
      accounts: data[connector].accounts,
      accountsAddon: 0, // The number of account addons that will be counted towards the bill
      accountsAllowed: 0, // The number of accounts allowed by the plan
      accountsCost: 0,
    });
  });
  return {
    dataSources: data,
    totalDataSources: connectorCount.size,
    dataSourceBreakdownData: dataSourceBreakdownData,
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
  const planPrice = planIsYearly ? plan.yearlyPrice : plan.monthlyPrice;

  // Addons
  const addonLocation = pricing.addons.find((a: any) => a.id === (plan.locationAddonId ?? 'location'));
  const addonUser = pricing.addons.find((a: any) => a.id === 'member');
  const addonSpreadsheet = pricing.addons.find((a: any) => a.id === 'spreadsheets');
  const addonAccount = pricing.addons.find((a: any) => a.id === plan.accountAddonId);
  const addonDataSources = pricing.addons.find((a: any) => a.id === plan.dataSourceAddonId);

  // Addons pricing
  const addonAccountPrice = calculateAddonPrice(planAddons.accounts, addonAccount, planIsYearly);
  const addonLocationPrice = calculateAddonPrice(planAddons.businessLocations, addonLocation, planIsYearly);
  const addonDataSourcesPrice = calculateAddonPrice(planAddons.dataSources, addonDataSources, planIsYearly);

  // Totals
  const totalPlan = planPrice;
  const totalAddonAccounts = planAddons.accounts * addonAccountPrice;
  const totalAddonLocations = planAddons.businessLocations * addonLocationPrice;
  const totalAddonDataSources = planAddons.dataSources * addonDataSourcesPrice;
  const totalAddonMembers = planAddons.members * (planIsYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice);
  const totalAddonSpreadsheets =
    planAddons.spreadsheets * (planIsYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice);
  const totalAddons =
    totalAddonAccounts + totalAddonLocations + totalAddonMembers + totalAddonSpreadsheets + totalAddonDataSources;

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
    dataSources: 'columnCostDataSources',
    locations: 'columnCostLocations',
    users: 'columnCostUsers',
    spreadsheets: 'columnCostSpreadsheets',
  });

  // Price
  costBreakdownData.push({
    rowType: 'price',
    rowLabel: 'columnCostUnitPrice',
    plan: planPrice,
    accounts: addonAccountPrice,
    dataSources: addonDataSourcesPrice,
    locations: addonLocationPrice,
    users: planIsYearly ? addonUser.yearlyPrice : addonUser.monthlyPrice,
    spreadsheets: planIsYearly ? addonSpreadsheet.yearlyPrice : addonSpreadsheet.monthlyPrice,
  });

  // Quantity
  costBreakdownData.push({
    rowType: 'quantity',
    rowLabel: 'columnCostQuantity',
    plan: 1,
    accounts: planAddons.accounts,
    dataSources: planAddons.dataSources,
    locations: planAddons.businessLocations,
    users: planAddons.members,
    spreadsheets: planAddons.spreadsheets,
  });

  // Totals
  costBreakdownData.push({
    rowType: 'total',
    rowLabel: 'columnCostTotals',
    plan: totalPlan,
    dataSources: totalAddonDataSources,
    accounts: totalAddonAccounts,
    locations: totalAddonLocations,
    users: totalAddonMembers,
    spreadsheets: totalAddonSpreadsheets,
  });

  // Return data
  return {
    totals: totals,
    costBreakdownData: costBreakdownData,
    addonAccountPrice: addonAccountPrice,
    addonLocationPrice: addonLocationPrice,
  };
}

export function calculateAddonPrice(addonQuantity: number, planAddon: SubscriptionPlan, planIsYearly: boolean) {
  if (addonQuantity === 0 || isNaN(addonQuantity)) {
    return 0;
  }

  // Get addon price, handling volume pricing. E.G. {1: 9.95, 3: 8.35, 8: 6.25}

  let addonPrice = 0;
  let volumePricing: SubscriptionPlan['yearlyPriceVolume'];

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
