import {MicrosoftAccount} from '../microsoft.account';
import {AccountInfo, createClientAsync as createCustomerManagementService} from './types/customermanagementservice';
import {createClientAsync as createReportingService} from './types/reportingservice';
import {createClientAsync as createAdInsightsService} from './types/adinsightservice';
import * as soap from 'soap';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as httpErrors from 'http-errors';
import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {
  chainStreams,
  SkipLinesStream,
  SliceEndOfStream, streamAsyncGenerator,
  streamFileFromZip,
} from '@pma-functions/utils-stream/src/stream';

const bingRequestOptions = {
  postProcess: (_xml: string) => {
    // Apparently, when there are more than 40~ of these attributes, requests fail. And these are not necessary.
    return _xml.replace(/ xmlns:q1=.*?>/g, '>');
  },
};

export class MicrosoftAPIClient {
  constructor(private account: MicrosoftAccount) {
  }

  private handleReportError(e: any) {
    console.log(e.message);

    const authError = 'Authentication failed. Either supplied credentials are invalid or the account is inactive';
    if (e.message.includes(authError)) {
      throw new httpErrors.Unauthorized();
    }

    if (e.code && e.code > 0) {
      throw e;
    }

    if (e.cause) {
      const causeDetail = e.cause.root.Envelope.Body.detail;
      const faultDetail = e.cause.root.Envelope.Body.Fault.detail;
      console.error('cause', causeDetail || faultDetail);
      if (JSON.stringify(e.cause).includes('InvalidCredentials')) {
        throw new httpErrors.Unauthorized('Invalid Credentials');
      }

      // You can no longer use this personal Microsoft account to access Bing Ads. Please sign in using your work account instead.
      if (
        faultDetail &&
        faultDetail.AdApiFaultDetail &&
        faultDetail.AdApiFaultDetail.Errors &&
        faultDetail.AdApiFaultDetail.Errors.AdApiError &&
        faultDetail.AdApiFaultDetail.Errors.AdApiError.ErrorCode === 'PersonalIdentityMigratedToWork'
      ) {
        throw new httpErrors.BadRequest(faultDetail.AdApiFaultDetail.Errors.AdApiError.Message);
      }
    }

    throw e;
  }

  private async initClient(client: soap.Client) {
    client.addSoapHeader({
      'tns:AuthenticationToken': this.account.token.access_token,
      'tns:DeveloperToken': process.env.BING_DEVELOPER_TOKEN!,
    });

    const errorHandler = this.handleReportError.bind(this);
    const clientProxy = new Proxy(client, {
      get(target: typeof client, prop: string, receiver: any) {
        // Promise based API requests "prop=then"
        if (!(prop in target)) {
          return undefined;
        }

        return (...args: any[]) => target[prop](...args).catch(errorHandler);
      },
    });
    return clientProxy as typeof client;
  }

  private async getCustomerClient() {
    const client = await createCustomerManagementService(
      'https://clientcenter.api.bingads.microsoft.com/Api/CustomerManagement/v13/CustomerManagementService.svc?singleWsdl',
    );
    return this.initClient(client);
  }

  private async getReportClient() {
    const client = await createReportingService(
      'https://api.bingads.microsoft.com/Api/Advertiser/Reporting/v13/ReportingService.svc?singleWsdl',
    );
    return this.initClient(client);
  }

  private async getInsightsClient(accountId: string) {
    const client = await createAdInsightsService(
      'https://adinsight.api.bingads.microsoft.com/Api/Advertiser/AdInsight/v13/AdInsightService.svc?singleWsdl',
    );
    client.addSoapHeader({'tns:CustomerAccountId': accountId});
    return this.initClient(client);
  }

  async getUser() {
    const client = await this.getCustomerClient();
    const res = await client.GetUserAsync({}, bingRequestOptions);
    return res[0].User;
  }

  async getCustomer(customerId: string) {
    const client = await this.getCustomerClient();

    const res = await client.SearchCustomersAsync(
      {
        Predicates: [
          {
            Predicate: {
              Field: 'CustomerId',
              Operator: 'Equals',
              Value: customerId,
            },
          },
        ],
        PageInfo: {Index: 0, Size: 1000},
      },
      bingRequestOptions,
    );

    return res[0].Customers.Customer[0];
  }

  async getAccountsInfo(customerId?: string | null): Promise<AccountInfo[]> {
    const client = await this.getCustomerClient();

    const req = (body: Dictionary = {}) =>
      client.GetAccountsInfoAsync({...body, OnlyParentAccounts: false}, bingRequestOptions);

    let result;
    try {
      result = await req();
    } catch (e) {
      // re-send with optional parameter CustomerId solved this error #2778 (do not send for all clients, it loss the "Manager Accounts" #2925)
      if (e.message.includes('The specified customer life cycle status is invalid or not supported.')) {
        result = await req({CustomerId: customerId});
      } else {
        throw e;
      }
    }

    return result[0].AccountsInfo.AccountInfo.filter((a: AccountInfo) => Boolean(a.Id)); // Some accounts have no ID
  }

  async getAccount(accountId: string) {
    const client = await this.getCustomerClient();
    const res = await client.GetAccountAsync({AccountId: accountId}, bingRequestOptions);
    return res[0].Account;
  }

  async getAuctionInsightData(accountId: string, start: Date, end: Date, fields?: string[]) {
    const client = await this.getInsightsClient(accountId);

    const SearchParameter: any = [
      {
        attributes: {'xsi:type': 'DateRangeSearchParameter'},
        EndDate: {Day: end.getDate(), Month: end.getMonth() + 1, Year: end.getFullYear()},
        StartDate: {Day: start.getDate(), Month: start.getMonth() + 1, Year: start.getFullYear()},
      },
    ];

    if (fields && fields.includes('TimePeriod')) {
      SearchParameter.push({
        attributes: {'xsi:type': 'AuctionSegmentSearchParameter'},
        Segment: 'Day',
      });
    }

    const insights = await client.GetAuctionInsightDataAsync({
      EntityType: 'Account',
      SearchParameters: {
        SearchParameter,
      },
    });

    return insights[0].Result;
  }

  async generateDimensionsReport(accountId: string, type: string, fields: string[]) {
    const start = new Date('1970-01-01');
    const end = new Date();
    return this.generateReport(accountId, type, start, end, fields);
  }

  async generateReport(
    accountId: string,
    type: string,
    start: Date,
    end: Date,
    fields: string[],
  ): Promise<AsyncDataResponse> {
    if (fields.includes('FinalUrl') && !fields.includes('FinalUrlSuffix')) {
      fields.push('FinalUrlSuffix');
    }

    if (fields.includes('FullPosition') && !fields.includes('AveragePosition')) {
      fields.push('AveragePosition');
    }

    const reportRequest = {
      ReportRequest: {
        attributes: {'xsi:type': `${type}Request`},
        Format: 'Csv',
        FormatVersion: '2.0',
        ReportName: 'KeywordPerfTestReport_0612',
        Aggregation: fields.includes('TimePeriod') ? 'Daily' : 'Summary',
        Columns: {[`${type}Column`]: fields},
        Scope: {AccountIds: [{'q1:long': accountId}]},
        Time: {
          CustomDateRangeEnd: {Day: end.getDate(), Month: end.getMonth() + 1, Year: end.getFullYear()},
          CustomDateRangeStart: {Day: start.getDate(), Month: start.getMonth() + 1, Year: start.getFullYear()},
        },
      },
    };

    const client = await this.getReportClient();
    const response = await client.SubmitGenerateReportAsync(reportRequest);
    const result = response[0];
    const reportId = result.ReportRequestId;

    // Retry logic, in case report was created but no Id returned
    if (!reportId) {
      return this.generateReport(accountId, type, start, end, fields);
    }

    return new AsyncDataResponse(reportId);
  }

  async getReportInfo(reportRequestId: string) {
    const client = await this.getReportClient();

    const response = await client.PollGenerateReportAsync({ReportRequestId: reportRequestId});

    return response[0].ReportRequestStatus;
  }

  async downloadReport(downloadUrl: string) {
    const textStream = await streamFileFromZip(downloadUrl);
    const parser = require('csv-parser');
    const jsonStream = chainStreams([
      textStream as any,
      new SkipLinesStream(10),
      parser(),
      new SliceEndOfStream(2),
    ]);
    const generator = streamAsyncGenerator(jsonStream);
    return new DataResponse(generator);
  }
}
