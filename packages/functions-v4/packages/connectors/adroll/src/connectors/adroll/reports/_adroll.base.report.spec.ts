import {AdRollBaseReport} from './_adroll.base.report';
import {AdRollAccount} from '../../../adroll.account';

class MockAdRollBaseReport extends AdRollBaseReport {
  type = 'mock';
}

describe('Base Report', () => {
  let report: AdRollBaseReport;
  const account = {
    advertisables: [
      {eid: '123456789', name: 'Testy', currency: 'USD'},
      {eid: '987654321', name: 'Testing', currency: 'ILS'},
    ],
  } as unknown as AdRollAccount;

  beforeEach(() => {
    report = new MockAdRollBaseReport();
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const reportQueries = report.queries(account as any);

    expect(reportQueries).toEqual([{eid: '123456789'}, {eid: '987654321'}]);
  });
});
