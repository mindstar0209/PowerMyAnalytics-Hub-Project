import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonAdsAccount} from '../../../amazon.account';
import {AmazonConnector} from '../amazon.connector';
import {AmazonAdGroupsReport} from './adGroups.report';
import {AmazonAPIClient} from '../../../api/amazon.api';
import {AmazonAuth} from '../../../auth/amazon.auth';
import fs from 'fs';
import path from 'path';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';

describe('AmazonAdGroupsReport', () => {
  const account = {profiles: [{id: '123456', type: 'seller'}]} as unknown as AmazonAdsAccount;

  let report: AmazonAdGroupsReport;
  let dateRange: DateRange;
  let config: AmazonAdsReportDataConfig;
  let data: any;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonAdGroupsReport();
    config = {type: 'adGroups', profile_id: '123456', campaignType: 'sb'};
    dateRange = {start: new Date('2023-04-01'), end: new Date('2023-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'adGroupReport.json'))));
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
    new AmazonAdGroupsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'adGroups', profile_id: '123456', campaignType: 'sb'}
  );

  it('should get adGroups report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].adGroupName).toEqual(data.adGroups[0].adGroupName);
    expect(res.data[0]).not.toHaveProperty('name');
  });

  it('should get sp adGroups report', async () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'adGroupReportSp.json'))));
    setupMockReport(() => new DataResponse(data));
    config.campaignType = 'sp';
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]).toHaveProperty('adGroupName');
    expect(res.data[0]).not.toHaveProperty('name');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({adGroups: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith({...config, page: 1000}, 'adGroups');

    expect(res).toEqual(new DataResponse([], extras));
  });
});
