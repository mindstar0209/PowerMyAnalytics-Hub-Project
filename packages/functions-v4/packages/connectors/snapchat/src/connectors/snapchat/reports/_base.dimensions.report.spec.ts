import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAPIClient} from '../../../api/snapchat.api';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {SnapchatBaseDimensionsReport} from './_base.dimensions.report';

class MockSnapchatBaseDimensionsReport extends SnapchatBaseDimensionsReport {
  type = 'mock';
}

export function setupMockBaseDimensionsReport(func: CallableFunction) {
  class MockSnapchatAPI {
    async requestReports(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockSnapchatAPI() as unknown as SnapchatAPIClient;
  jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'requestReports');
}

describe('SnapchatBaseDimensionsReport', () => {
  const account = {adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: MockSnapchatBaseDimensionsReport;

  beforeAll(() => {
    report = new MockSnapchatBaseDimensionsReport();
  });

  it('should get the correct queries', () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{ad_account: '123456'}, {ad_account: '7890'}]);
  });

  it('empty account should get empty queries', () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });
});
