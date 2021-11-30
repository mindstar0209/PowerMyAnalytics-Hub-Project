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

export const criteoMetrics = ['Clicks', 'Displays', 'ViewableDisplays', 'NonViewableDisplays', 'UntrackableDisplays', 'AdvertiserCost', 'QualifiedVisits', 'Visits', 'CostPerVisit', 'BounceRate', 'PotentialDisplays', 'OverallCompetitionWin', 'SalesClientAttribution', 'SalesAllClientAttribution', 'SalesPc30d', 'SalesAllPc30d', 'SalesPv24h', 'SalesAllPv24h', 'SalesPc30dPv24h', 'SalesAllPc30dPv24h', 'SalesPc1d', 'SalesAllPc1d', 'SalesPc7d', 'SalesAllPc7d', 'RevenueGeneratedClientAttribution', 'RevenueGeneratedAllClientAttribution', 'RevenueGeneratedPc30d', 'RevenueGeneratedAllPc30d', 'RevenueGeneratedPv24h', 'RevenueGeneratedAllPv24h', 'RevenueGeneratedPc30dPv24h', 'RevenueGeneratedAllPc30dPv24h', 'RevenueGeneratedPc1d', 'RevenueGeneratedAllPc1d', 'RevenueGeneratedPc7d', 'RevenueGeneratedAllPc7d', 'ExposedUsers', 'Audience', 'Reach', 'AverageCartClientAttribution', 'AverageCartAllClientAttribution', 'AverageCartPc30d', 'AverageCartAllPc30d', 'AverageCartPv24h', 'AverageCartAllPv24h', 'AverageCartPc30dPv24h', 'AverageCartAllPc30dPv24h', 'AverageCartPc1d', 'AverageCartAllPc1d', 'AverageCartPc7d', 'AverageCartAllPc7d', 'ClickThroughRate', 'ConversionRateClientAttribution', 'ConversionRateAllClientAttribution', 'ConversionRatePc30d', 'ConversionRateAllPc30d', 'ConversionRatePv24h', 'ConversionRateAllPv24h', 'ConversionRatePc30dPv24h', 'ConversionRateAllPc30dPv24h', 'ConversionRatePc1d', 'ConversionRateAllPc1d', 'ConversionRatePc7d', 'ConversionRateAllPc7d', 'ECosClientAttribution', 'ECosAllClientAttribution', 'ECosPc30d', 'ECosAllPc30d', 'ECosPv24h', 'ECosAllPv24h', 'ECosPc30dPv24h', 'ECosAllPc30dPv24h', 'ECosPc1d', 'ECosAllPc1d', 'ECosPc7d', 'ECosAllPc7d', 'CostPerOrderClientAttribution', 'CostPerOrderAllClientAttribution', 'CostPerOrderPc30d', 'CostPerOrderAllPc30d', 'CostPerOrderPv24h', 'CostPerOrderAllPv24h', 'CostPerOrderPc30dPv24h', 'CostPerOrderAllPc30dPv24h', 'CostPerOrderPc1d', 'CostPerOrderAllPc1d', 'CostPerOrderPc7d', 'CostPerOrderAllPc7d', 'Cpc', 'ECpm', 'RoasClientAttribution', 'RoasAllClientAttribution', 'RoasPc30d', 'RoasAllPc30d', 'RoasPv24h', 'RoasAllPv24h', 'RoasPc30dPv24h', 'RoasAllPc30dPv24h', 'RoasPc1d', 'RoasAllPc1d', 'RoasPc7d', 'RoasAllPc7d', 'AdvertiserValue', 'AdvertiserAllValue', 'CostOfAdvertiserValue', 'PostInstallSales', 'AppInstalls', 'PostInstallConversionRate', 'PostInstallCostOfSale', 'PostInstallOrderValue', 'CostPerInstall', 'InstallRate', 'PostInstallCostPerOrder', 'PostInstallRoas', 'OmnichannelRoasClientAttribution', 'OmnichannelRoasPc30d', 'OmnichannelRoasAllPc30d', 'OmnichannelRoasPv24h', 'OmnichannelRoasAllPv24h', 'OmnichannelRevenueClientAttribution', 'OmnichannelRevenuePc30d', 'OmnichannelRevenueAllPc30d', 'OmnichannelRevenuePv24h', 'OmnichannelRevenueAllPv24h', 'OmnichannelsalesClientAttribution', 'OmnichannelSalesPc30d', 'OmnichannelSalesAllPc30d', 'OmnichannelSalesPv24h', 'OmnichannelSalesAllPv24h', 'RoasOfflinePc30d', 'RoasOfflinePv24h', 'SalesOfflinePc30d', 'SalesOfflinePv24h', 'RevenueGeneratedOfflinePc30d', 'RevenueGeneratedOfflinePv24h'];
export const criteoRequiredMetrics = ['Clicks'];
export const criteoDimensions = ['AdvertiserId', 'Advertiser', 'AdsetId', 'Adset', 'Day', 'Month']; // TODO add dimensions 'Week', 'Year' ~~~ 'Hour'
export const criteoRequiredDimensions = ['AdvertiserId'];
export const criteoLiveBreakdowns = ['CategoryId', 'Category', 'Device', 'Os'];

// Preserve legacy fields names -> API new names
export const criteoFieldsLegacyToAPI: Dictionary<string> = {
  date: 'Day',
  Advertiser_ID: 'AdvertiserId',
  Advertiser_Name: 'Advertiser',
  Campaign_ID: 'AdsetId',
  Campaign_Name: 'Adset',

  Clicks: 'Clicks',
  Impressions: 'Displays',
  Cost: 'AdvertiserCost',
  Sales: 'SalesAllClientAttribution',
  Same_Device_Sales: 'SalesClientAttribution', // not sure
  Sales_ND: 'SalesAllPc30d',
  // Sales_PV: 'SalesPv', // zeros for all lines in db
  Sales_PV_ND: 'SalesAllPv24h',
  'FACTS.NAMES.SalesPcPv': 'SalesAllPc30dPv24h',
  All_Sales: 'SalesAllClientAttribution',
  Revenue: 'RevenueGeneratedAllClientAttribution',
  'FACTS.NAMES.RevenueGeneratedPv': 'RevenueGeneratedAllPv24h',
  Revenue_PC_PV: 'RevenueGeneratedAllPc30dPv24h',
  Revenue_ND: 'RevenueGeneratedAllPc30d',
  Revenue_PV: 'RevenueGeneratedAllPv24h',
  Exposed_Users: 'ExposedUsers',
  'Comp.Win': 'OverallCompetitionWin',
  Audience: 'Audience',
  Reach: 'Reach',
  'Avg.Cart': 'AverageCartAllClientAttribution',
  CTR: 'ClickThroughRate',
  CVR: 'ConversionRateAllClientAttribution',
  CVR_PV: 'ConversionRateAllPv24h',
  COS: 'ECosAllClientAttribution',
  COS_PV: 'ECosAllPv24h',
  COS_PC_PV: 'ECosAllPc30dPv24h',
  CPO: 'CostPerOrderAllClientAttribution',
  CPO_PV: 'CostPerOrderAllPv24h',
  CPO_PC_PV: 'CostPerOrderAllPc30dPv24h',
  CPC: 'Cpc',
  ECPM: 'ECpm',
  ROAS: 'RoasAllClientAttribution',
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
