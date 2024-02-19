import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonConnector} from '../amazon.connector';
import {AmazonCampaignsReport} from './campaigns.report';
import fs from 'fs';
import path from 'path';
import {AmazonAPIClient} from '../../../api/amazon.api';
import {AmazonAuth} from '../../../auth/amazon.auth';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

describe('AmazonCampaignsReport', () => {
  const account = {profiles: [{id: '123456', type: 'seller'}]} as unknown as AmazonAdsAccount;

  let report: AmazonCampaignsReport;
  let dateRange: DateRange;
  let config: AmazonAdsReportDataConfig;
  let data: any;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', profile_id: '123456', campaignType: 'sb'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'campaignsReportSp.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonAPI {
      async adGroupsAndCampaigns(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonAPI() as unknown as AmazonAPIClient;
    jest.spyOn(AmazonAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'adGroupsAndCampaigns');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AmazonCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    '',
    {type: 'campaigns', profile_id: '123456', campaignType: 'sp'}
  );

  it('should get sp campaign report', async () => {
    setupMockReport(() => new DataResponse(data));

    config.campaignType = 'sp';
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('campaignName');
    expect(res.data[0]).not.toHaveProperty('name');
    expect(res.data[0]).toHaveProperty('campaignTargetingType');
    expect(res.data[0]).not.toHaveProperty('targetingType');
    expect(res.data[0]).not.toHaveProperty('bidding');
    expect(res.data[0]).toHaveProperty('dailyBudget');
    expect(res.data[0]).not.toHaveProperty('budget');

    if (account.profiles) {
      expect(res.data[0].profileType).toEqual(account.profiles[0].type);
    }
  });

  it('should get sb campaign report', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'campaignsReport.json'))));

    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('campaignName');
    expect(res.data[0]).not.toHaveProperty('name');
    expect(res.data[0]).not.toHaveProperty('creative');
    if (account.profiles) {
      expect(res.data[0].profileType).toEqual(account.profiles[0].type);
      expect(res.data[0].isMultiAdGroupsEnabled).not.toBeNaN();
    }
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({campaigns: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({...config, page: 1000}, 'campaigns');

    expect(res).toEqual(new DataResponse([], extras));
  });
});
