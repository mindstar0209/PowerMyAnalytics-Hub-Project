import {BasePerformanceReport, outbrainFormulas, removeFormulas} from './_base.report';
import {OutbrainAccount} from '../../../outbrain.account';
import fs from 'fs';
import path from 'path';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

class MockOutbrainBaseReport extends BasePerformanceReport {
  type = 'mock';
  params = {};
  endpoint = 'mock';

  buildData(res: DataResponse, startDate?: string): DataResponse {
    return res;
  }
}

describe('Base Report', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;
  let report: BasePerformanceReport;
  let data: DataResponse;

  beforeEach(() => {
    report = new MockOutbrainBaseReport();
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/baseReport.json'))));
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  it('should remove formulas from the report', async () => {
    removeFormulas(data);

    outbrainFormulas.map(m => expect(data.at(0)).not.toHaveProperty(m));
  });
});
