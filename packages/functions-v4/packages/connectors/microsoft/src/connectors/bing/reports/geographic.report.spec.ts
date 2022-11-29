import {BingGeographicReport} from './geographic.report';

describe('BingGeographicReport', () => {
  let report: BingGeographicReport;

  beforeEach(() => {
    report = new BingGeographicReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
