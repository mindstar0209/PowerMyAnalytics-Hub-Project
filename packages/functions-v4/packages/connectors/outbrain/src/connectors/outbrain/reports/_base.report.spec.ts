import {_baseReport} from './_base.report';
import {OutbrainAccount} from '../../../outbrain.account';
import {outbrainFormulas} from '../constants';
import fs from 'fs';
import path from 'path';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

class MockOutbrainBaseReport extends _baseReport {
  type = 'mock';
  params = {};
  endpoint = 'mock';

  buildData(res: DataResponse, startDate?: string): DataResponse {
    return res;
  }
}

describe('Base Report', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;
  let report: _baseReport;
  let reportSpy: jest.SpyInstance;
  let data: DataResponse;

  beforeEach(() => {
    report = new MockOutbrainBaseReport();
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/baseReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainBaseReport {
      async removingFormulas(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainBaseReport() as unknown as _baseReport;
    reportSpy = jest.spyOn(api, 'removingFormulas');
    return reportSpy;
  }

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  it('should removing formulas from the report', async () => {
    setupMockReport(() => new DataResponse(data));

    report.removingFormulas(data);

    outbrainFormulas.map(m => expect(data.at(0)).not.toHaveProperty(m));
  });

  it('should expand custom conversions fields', async () => {
    setupMockReport(() => new DataResponse(data));
    const formatReport = await report.formatReportData(data);

    expect(formatReport.at(0)).toHaveProperty('conversions_30_Seconds');
    expect(formatReport.at(1)).not.toHaveProperty('conversions_30_Seconds');
  });
});
