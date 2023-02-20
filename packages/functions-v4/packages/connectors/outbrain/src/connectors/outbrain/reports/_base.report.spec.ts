import {_baseReport} from './_base.report';
import {OutbrainAccount} from '../../../outbrain.account';

class MockOutbrainBaseReport extends _baseReport {
  type = 'mock';
  params = {};
  endpoint = 'mock';
  buildData(res: any[], startDate?: string): any[] {
    return [];
  }
}

describe('Base Report', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;
  let report: _baseReport;

  beforeEach(() => {
    report = new MockOutbrainBaseReport();
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });
});
