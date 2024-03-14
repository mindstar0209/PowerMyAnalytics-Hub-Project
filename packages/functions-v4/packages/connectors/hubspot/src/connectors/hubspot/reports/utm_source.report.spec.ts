import {HubspotUtmSourceReport} from './utm_source.report';

describe('HubspotUtmSourceReport', () => {
  let report: HubspotUtmSourceReport;

  beforeEach(() => {
    report = new HubspotUtmSourceReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
