import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface CriteoAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const criteoAuthenticationConfig: CriteoAuthenticationConfig = {
  tokenHost: 'https://api.criteo.com/marketing/',
  tokenPath: 'oauth2/token',
  apiUrl: 'https://api.criteo.com/marketing/'
};


export type CriteoType = 'campaigns';
export const criteoTypes: CriteoType[] = ['campaigns'];

export const criteoMetrics = ['Clicks', 'Displays', 'AdvertiserCost', 'SalesPc', 'SameSalesPc', 'SalesPcNd', 'SalesPv', 'SalesPvNd', 'SalesPcPv', 'SalesAllPc', 'RevenueGeneratedPc', 'RevenueGeneratedPv', 'RevenueGeneratedPcPv', 'RevenueGeneratedPcNd', 'RevenueGeneratedPvNd', 'ExposedUsers', 'OverallCompetitionWin', 'Audience', 'Reach', 'AverageCart', 'ClickThroughRate', 'ConversionRate', 'ConversionRatePv', 'ECos', 'ECosPv', 'ECosPcPv', 'CostPerOrder', 'CostPerOrderPv', 'CostPerOrderPcPv', 'ECpc', 'ECpm', 'ReturnOnAdvertisingSpending', 'AdvertiserValue', 'CostOfAdvertiserValue'];
export const criteoRequiredFields = ['Clicks'];
export const criteoDimensions = new Set(['Advertiser_ID', 'Advertiser_Name', 'Campaign_ID', 'Campaign_Name', 'Currency', 'date', 'Month']);

// Criteo expects one name in the request, and returns a different name
export const fieldsToCriteoMetrics: { [key: string]: string } = {
  date: 'date',
  Clicks: 'Clicks',
  Impressions: 'Displays',
  Cost: 'AdvertiserCost',
  Sales: 'SalesPc',
  Same_Device_Sales: 'SameSalesPc',
  Sales_ND: 'SalesPcNd',
  Sales_PV: 'SalesPv',
  Sales_PV_ND: 'SalesPvNd',
  'FACTS.NAMES.SalesPcPv': 'SalesPcPv',
  All_Sales: 'SalesAllPc',
  Revenue: 'RevenueGeneratedPc',
  'FACTS.NAMES.RevenueGeneratedPv': 'RevenueGeneratedPv',
  Revenue_PC_PV: 'RevenueGeneratedPcPv',
  Revenue_ND: 'RevenueGeneratedPcNd',
  Revenue_PV: 'RevenueGeneratedPvNd',
  Exposed_Users: 'ExposedUsers',
  'Comp.Win': 'OverallCompetitionWin',
  Audience: 'Audience',
  Reach: 'Reach',
  'Avg.Cart': 'AverageCart',
  CTR: 'ClickThroughRate',
  CVR: 'ConversionRate',
  CVR_PV: 'ConversionRatePv',
  COS: 'ECos',
  COS_PV: 'ECosPv',
  COS_PC_PV: 'ECosPcPv',
  CPO: 'CostPerOrder',
  CPO_PV: 'CostPerOrderPv',
  CPO_PC_PV: 'CostPerOrderPcPv',
  CPC: 'ECpc',
  ECPM: 'ECpm',
  ROAS: 'ReturnOnAdvertisingSpending',
  'Adv.Value': 'AdvertiserValue',
  COV: 'CostOfAdvertiserValue',
};
