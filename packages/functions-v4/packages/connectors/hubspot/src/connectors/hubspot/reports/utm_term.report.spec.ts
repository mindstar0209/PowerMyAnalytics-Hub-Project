import {HubspotUtmTermReport} from './utm_term.report';

describe('HubspotUtmTermReport', () => {
  let report: HubspotUtmTermReport;

  beforeEach(() => {
    report = new HubspotUtmTermReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
