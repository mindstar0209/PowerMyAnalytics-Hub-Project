import {MailchimpCampaignsReport} from './campaigns.report';
import {MailChimpAccount} from '../../../../../../../../functions/src/connectors/mailchimp/mailchimp.oauth';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailChimpReportDataConfig} from '../../../../../../../../functions/src/connectors/mailchimp/mailchimp.connector';

describe('Mailchimp Campaigns report', () => {
  let reporter: MailchimpCampaignsReport;
  let account: MailChimpAccount;
  let dateRange: DateRange;
  let config: MailChimpReportDataConfig;

  beforeEach(() => {
    reporter = new MailchimpCampaignsReport();
    account = {id: '33369841'} as MailChimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns'};
  });

  it('should get the correct queries', async () => {
    const queries = reporter.queries(account);

    expect(queries).toEqual([{account_id: '33369841'}]);
  });


  function setupMockReport (func: CallableFunction) {
    class MockMailchimpAPI {
      async campaignsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'campaignsReport');
  }

  it('should get an empty report', async () => {
    setupMockReport(()=> new DataResponse([]));

    const report = await reporter.report(account, dateRange , config);

    expect(report).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const campaignsReportSpyOn = setupMockReport(()=> new DataResponse([], extras));

    const report = await reporter.report(account, dateRange , {...config, page: 1000});

    expect(campaignsReportSpyOn).toHaveBeenCalledWith(1000);

    expect(report).toEqual(new DataResponse([], extras));
  });
});
