import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAccountReport} from './_baseAdAccountsReport';

class MockSnapchatAccountReport extends SnapchatAccountReport {
  type = 'mock';
}

describe('SnapchatAccountReport', () => {
  const account = {adAccounts: [{id: '123456'}, {id: '7890'}]} as unknown as SnapchatAccount;

  let report: MockSnapchatAccountReport;

  beforeAll(() => {
    report = new MockSnapchatAccountReport();
  });

  describe('report', () => {
    it('should get the correct queries', () => {
      const queries = report.queries(account);

      expect(queries).toEqual([{ad_account: '123456'}, {ad_account: '7890'}]);
    });

    it('empty account should get empty queries', () => {
      const request = report.queries({} as any);

      expect(request).toEqual([]);
    });
  });
});
