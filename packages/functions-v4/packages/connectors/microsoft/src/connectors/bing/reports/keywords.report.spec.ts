import {BingKeywordsReport} from './keywords.report';

describe('BingKeywordsReport', () => {
  let report: BingKeywordsReport;

  beforeEach(() => {
    report = new BingKeywordsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
