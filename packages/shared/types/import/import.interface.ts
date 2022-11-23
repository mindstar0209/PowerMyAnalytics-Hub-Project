export interface GoogleAnalyticsImport {
  id: string;
  ga: {
    accountId: string;
    webPropertyId: string;
    dataSourceId: string;
    profileId: string;
  };
  gaData?: {
    accountName: string | null;
    webPropertyName: string | null;
    internalWebPropertyId: string | null;
    dataSourceName: string | null;
    profileName: string | null;
  };
  connector: {
    type: string;
    accountId: string;
    config: any;
    filter: any;
  };
  settings: {
    timeOffset: number;
    defaultSource: string;
    defaultMedium: string;
  };
  migrationDetails: {
    subscriptionId: string;
  };
}
