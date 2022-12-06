import {BingDemographicsReport} from './demographics.report';

describe('BingDemographicsReport', () => {
  let report: BingDemographicsReport;

  beforeEach(() => {
    report = new BingDemographicsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
