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
  process.env.GCLOUD_PROJECT === 'power-my-analytics' ? GoogleAnalyticsConfigProduction : GoogleAnalyticsConfigStaging;
