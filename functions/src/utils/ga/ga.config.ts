import {Environment, environment} from '../../../firebase';
const GoogleAnalyticsConfigProduction = {
  accountId: 'UA-18249409-1'
};
const GoogleAnalyticsConfigStaging = {
  accountId: 'UA-18249409-1'
};
export const GoogleAnalyticsConfig = environment === Environment.production ? GoogleAnalyticsConfigProduction: GoogleAnalyticsConfigStaging;
