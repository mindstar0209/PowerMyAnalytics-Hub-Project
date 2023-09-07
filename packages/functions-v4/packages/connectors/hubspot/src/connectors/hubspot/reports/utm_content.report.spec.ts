import {HubspotUtmContentReport} from './utm_content.report';

describe('HubspotUtmContentReport', () => {
  let report: HubspotUtmContentReport;

  beforeEach(() => {
    report = new HubspotUtmContentReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
