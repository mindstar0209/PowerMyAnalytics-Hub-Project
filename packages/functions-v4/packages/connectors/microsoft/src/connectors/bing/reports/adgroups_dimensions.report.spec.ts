import {BingAdGroupsDimensionsReport} from './adgroups_dimensions.report';

describe('BingAdGroupsDimensionsReport', () => {
  let report: BingAdGroupsDimensionsReport;

  beforeEach(() => {
    report = new BingAdGroupsDimensionsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
