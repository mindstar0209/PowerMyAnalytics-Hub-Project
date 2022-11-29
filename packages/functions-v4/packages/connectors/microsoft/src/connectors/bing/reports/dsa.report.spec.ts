import {BingDsaReport} from './dsa.report';

describe('BingDsaReport', () => {
  let report: BingDsaReport;

  beforeEach(() => {
    report = new BingDsaReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
