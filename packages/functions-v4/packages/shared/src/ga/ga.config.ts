import * as functions from 'firebase-functions';

const GoogleAnalyticsConfigProduction = {
  visitorOptions: {
    tid: 'UA-18249409-10',
    https: true,
  },
  hitOptions: {
    dh: 'hub.powermyanalytics.com',
  },
};

const GoogleAnalyticsConfigStaging = {
  visitorOptions: {
    tid: 'UA-18249409-10',
    https: true,
  },
  hitOptions: {
    dh: 'staging.powermyanalytics.com',
  },
};
export const GoogleAnalyticsConfig =
  functions.config()?.runtime?.env === 'production' ? GoogleAnalyticsConfigProduction : GoogleAnalyticsConfigStaging;
