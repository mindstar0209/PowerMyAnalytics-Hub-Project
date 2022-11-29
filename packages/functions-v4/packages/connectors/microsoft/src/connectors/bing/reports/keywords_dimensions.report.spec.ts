import {BingKeywordsDimensionsReport} from './keywords_dimensions.report';

describe('BingKeywordsDimensionsReport', () => {
  let report: BingKeywordsDimensionsReport;

  beforeEach(() => {
    report = new BingKeywordsDimensionsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
