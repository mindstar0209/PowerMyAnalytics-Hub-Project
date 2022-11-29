import {BingDemographicsProfessionalReport} from './demographics_professional.report';

describe('BingDemographicsProfessionalReport', () => {
  let report: BingDemographicsProfessionalReport;

  beforeEach(() => {
    report = new BingDemographicsProfessionalReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
