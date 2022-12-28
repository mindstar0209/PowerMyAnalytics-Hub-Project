import {BingAdGroupsReport} from './adgroups.report';

describe('BingAdGroupsReport', () => {
  let report: BingAdGroupsReport;

  beforeEach(() => {
    report = new BingAdGroupsReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
