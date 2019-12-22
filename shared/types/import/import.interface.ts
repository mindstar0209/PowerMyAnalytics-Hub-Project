export interface GoogleAnalyticsImport {
  ga: {
    accountId: string,
    webPropertyId: string,
    dataSourceId: string,
    profileId: string
  },
  connector: {
    type: string,
    accountId: string,
    config: any
  },
  settings: {
    timeOffset: number,
    defaultSource: string,
    defaultMedium: string
  }
}
