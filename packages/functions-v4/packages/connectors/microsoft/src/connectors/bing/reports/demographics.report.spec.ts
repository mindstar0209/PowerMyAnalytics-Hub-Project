import {BingDemographicsReport} from './demographics.report';
import {MicrosoftAccount} from '../../../microsoft.account';

describe('BingDemographicsReport', () => {
  const account = {
    id: '123456',
    activeAccounts: [{Id: '123456', Name: 'Test Advertiser', currency: 'ILS'}],
  } as unknown as MicrosoftAccount;

  let report: BingDemographicsReport;

  beforeEach(() => {
    report = new BingDemographicsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);
    expect(queries).toEqual([{account: '123456'}]);
  });
});
