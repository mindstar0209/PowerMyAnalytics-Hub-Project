import {Client as SoapClient, createClientAsync as soapCreateClientAsync} from 'soap';
import {SubmitGenerateReportRequest} from './definitions/SubmitGenerateReportRequest';
import {SubmitGenerateReportResponse} from './definitions/SubmitGenerateReportResponse';
import {PollGenerateReportRequest} from './definitions/PollGenerateReportRequest';
import {PollGenerateReportResponse} from './definitions/PollGenerateReportResponse';
import {ReportingService} from './services/ReportingService';

export interface ReportingServiceClient extends SoapClient {
  ReportingService: ReportingService;
  SubmitGenerateReportAsync(
    submitGenerateReportRequest: SubmitGenerateReportRequest
  ): Promise<[result: SubmitGenerateReportResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  PollGenerateReportAsync(
    pollGenerateReportRequest: PollGenerateReportRequest
  ): Promise<[result: PollGenerateReportResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
}

/** Create ReportingServiceClient */
export function createClientAsync(...args: Parameters<typeof soapCreateClientAsync>): Promise<ReportingServiceClient> {
  return soapCreateClientAsync(args[0], args[1], args[2]) as any;
}
