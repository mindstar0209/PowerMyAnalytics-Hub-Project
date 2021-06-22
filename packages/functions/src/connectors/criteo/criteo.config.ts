import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Currency} from '../../../../shared/utils/currencies/currencies';

export interface CriteoAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const criteoAuthenticationConfig: CriteoAuthenticationConfig = {
  tokenHost: 'https://api.criteo.com/',
  tokenPath: 'oauth2/token',
  apiUrl: 'https://api.criteo.com/'
};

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

// There are more currencies supported by criteo. We take only the ones that DS supports too.
// https://developers.criteo.com/marketing-solutions/docs/currencies-supported
export const criteoSupportedCurrencies: Dictionary<Currency> = {
  'USD': {name: 'US Dollar', symbol: '$'},
  'EUR': {name: 'Euro', symbol: '€'},
  'GBP': {name: 'British Pound Sterling', symbol: '£'},
  'ILS': {name: 'Israeli New Shekel', symbol: '₪'},

  'AED': {name: 'United Arab Emirates Dirham', symbol: 'dh'},
  'ALL': {name: 'Albanian Lek', symbol: 'Lek'},
  'ARS': {name: 'Argentine Pesos', symbol: '$'},
  'AUD': {name: 'Australian Dollar', symbol: '$'},
  'BDT': {name: 'Bangladeshi Taka', symbol: '৳'},
  'BGN': {name: 'Bulgarian Lev', symbol: 'lev'},
  'BOB': {name: 'Bolivian Boliviano', symbol: 'Bs'},
  'BRL': {name: 'Brazilian Real', symbol: 'R$'},
  'CAD': {name: 'Canadian Dollar', symbol: '$'},
  'CHF': {name: 'Swiss Franc', symbol: 'CHF'},
  'CLP': {name: 'Chilean Peso', symbol: '$'},
  'CNY': {name: 'Chinese Yuan', symbol: '¥'},
  'COP': {name: 'Colombian Peso', symbol: '$'},
  'CRC': {name: 'Costa Rican Colon', symbol: '₡'},
  'CZK': {name: 'Czech Koruna', symbol: 'Kč'},
  'DKK': {name: 'Danish Krone', symbol: 'kr.'},
  'DOP': {name: 'Dominican Peso', symbol: 'RD$'},
  'EGP': {name: 'Egyptian Pound', symbol: '£'},
  'ETB': {name: 'Ethiopian Birr', symbol: 'Birr'},
  'HKD': {name: 'Hong Kong Dollar', symbol: '$'},
  'HRK': {name: 'Croatian Kuna', symbol: 'kn'},
  'HUF': {name: 'Hungarian Forint', symbol: 'Ft'},
  'IDR': {name: 'Indonesian Rupiah', symbol: 'Rp'},
  'INR': {name: 'Indian Rupee', symbol: '₹'},
  'ISK': {name: 'Icelandic Krona', symbol: 'kr'},
  'JMD': {name: 'Jamaican Dollar', symbol: '$'},
  'JPY': {name: 'Japanese Yen', symbol: '¥'},
  'KRW': {name: 'South Korean Won', symbol: '₩'},
  'LKR': {name: 'Sri Lankan Rupee', symbol: 'Rs'},
  'LTL': {name: 'Lithuanian Litas', symbol: 'Lt'},
  'MNT': {name: 'Mongolian Tugrik', symbol: '₮'},
  'MXN': {name: 'Mexican Peso', symbol: '$'},
  'MYR': {name: 'Malaysian Ringgit', symbol: 'RM'},
  'NOK': {name: 'Norwegian Krone', symbol: 'kr'},
  'NZD': {name: 'New Zealand Dollar', symbol: '$'},
  'PAB': {name: 'Panamanian Balboa', symbol: 'B/.'},
  'PEN': {name: 'Peruvian Nuevo Sol', symbol: 'S/.'},
  'PHP': {name: 'Philippine Peso', symbol: '₱'},
  'PKR': {name: 'Pakistani Rupee', symbol: 'Rs'},
  'PLN': {name: 'Polish Zloty', symbol: 'zł'},
  'RON': {name: 'Romanian Leu', symbol: 'RON'},
  'RSD': {name: 'Serbian Dinar', symbol: 'din'},
  'RUB': {name: 'Russian Ruble', symbol: '₽'},
  'SAR': {name: 'Saudi Riyal', symbol: 'Rial'},
  'SEK': {name: 'Swedish Krona', symbol: 'kr'},
  'SGD': {name: 'Singapore Dollar', symbol: '$'},
  'THB': {name: 'Thai Baht', symbol: '฿'},
  'TRY': {name: 'Turkish Lira', symbol: '₺'},
  'TWD': {name: 'New Taiwan Dollar', symbol: 'NT$'},
  'TZS': {name: 'Tanzanian Shilling', symbol: 'TSh'},
  'UAH': {name: 'Ukrainian Hryvnia', symbol: 'грн.'},
  'UYU': {name: 'Uruguayan Peso', symbol: '$'},
  'VEF': {name: 'Venezuela Bolivar Fuerte', symbol: 'Bs'},
  'VND': {name: 'Vietnamese Dong', symbol: '₫'},
  'YER': {name: 'Yemeni Rial', symbol: 'Rial'},
  'ZAR': {name: 'South African Rand', symbol: 'R'},
};