import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';

class MockAppleSearchAdsDimensionsBaseReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'mock';
  path = 'mock';

  buildData(res: DataResponse): any {
    return res;
  }
}

describe('Base dimension Report', () => {
  const account = {id: '123456'} as unknown as AppleSearchAdsAccount;

  let report: AppleSearchAdsBaseDimensionsReport;

  beforeEach(() => {
    report = new MockAppleSearchAdsDimensionsBaseReport();
  });

  it('should get the correct queries', async () => {
    const res = report.queries(account);

    expect(res).toEqual([{account_id: '123456'}]);
  });
});
