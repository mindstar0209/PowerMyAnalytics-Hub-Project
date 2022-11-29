import {BingAccountReport} from './account.report';

describe('BingAccountReport', () => {
  let report: BingAccountReport;

  beforeEach(() => {
    report = new BingAccountReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
