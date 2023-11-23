import {SnapchatStatsGenderAgeBucketReport} from './stats_gender_age_bucket.report';

describe('SnapchatStatsGenderAgeBucketReport', () => {
  let report: SnapchatStatsGenderAgeBucketReport;

  beforeEach(() => {
    report = new SnapchatStatsGenderAgeBucketReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
