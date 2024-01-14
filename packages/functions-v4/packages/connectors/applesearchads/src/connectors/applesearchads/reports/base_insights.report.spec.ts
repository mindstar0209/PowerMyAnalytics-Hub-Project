import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';

class MockAppleSearchAdsInsightsBaseReport extends AppleSearchAdsBaseInsightsReport {
  type = 'mock';
  path = 'mock';

  buildData(res: DataResponse): any {
    return 'mock';
  }
}

describe('Base insights Report', () => {
  const account = {id: '123456', campaigns: {123: 'abc', 456: 'xyz'}} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsBaseInsightsReport;

  beforeEach(() => {
    report = new MockAppleSearchAdsInsightsBaseReport();
  });

  it('should get the correct queries', async () => {
    const res = report.queries(account);

    expect(res).toEqual([
      {orgId: '123456', campaignId: '123'},
      {orgId: '123456', campaignId: '456'},
    ]);
  });
});
