import {HubspotUtmMediumReport} from './utm_medium.report';

describe('HubspotUtmMediumReport', () => {
  let report: HubspotUtmMediumReport;

  beforeEach(() => {
    report = new HubspotUtmMediumReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
