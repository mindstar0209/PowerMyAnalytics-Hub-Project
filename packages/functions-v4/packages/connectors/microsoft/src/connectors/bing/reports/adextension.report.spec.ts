import {BingAdExtensionReport} from './adextension.report';

describe('BingAdExtensionReport', () => {
  let report: BingAdExtensionReport;

  beforeEach(() => {
    report = new BingAdExtensionReport();
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });
});
