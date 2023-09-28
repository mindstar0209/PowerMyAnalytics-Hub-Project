import {PinterestAdsCampaignsReport} from './campaigns.report';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import * as fs from 'fs';
import path from 'path';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import {PinterestAuth} from '../../../auth/pinterest.auth';

describe('PinterestAdsCampaignsReport', () => {
  const account = {advertisers: [{id: '123'}, {id: '456'}]} as unknown as PinterestAccount;
  let report: PinterestAdsCampaignsReport;
  let dateRange: DateRange;
  let config: PinterestAdsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new PinterestAdsCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', advertiser_id: '123'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/campaignsReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockTikTokAPI {
      async dimensions(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTikTokAPI() as unknown as PinterestAPIClient;
    jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);
    jest.spyOn(api, 'dimensions');
  }

  it('should create', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(report).toBeTruthy();
    expect(res.data[0].campaign).toHaveProperty('campaign_budget_optimization_enabled');
    expect(res.data[0].campaign).toHaveProperty('flexible_daily_budgets_enabled');
    expect(res.data[0].campaign).not.toHaveProperty('is_campaign_budget_optimization');
    expect(res.data[0].campaign).not.toHaveProperty('is_flexible_daily_budgets');
  });
});
