import {BingSearchReport} from './search.report';

describe('BingSearchReport', () => {
  let report: BingSearchReport;

  beforeEach(() => {
    report = new BingSearchReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
