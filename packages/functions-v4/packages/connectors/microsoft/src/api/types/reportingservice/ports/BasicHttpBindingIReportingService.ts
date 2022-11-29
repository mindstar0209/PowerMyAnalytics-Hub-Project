import {SubmitGenerateReportRequest} from '../definitions/SubmitGenerateReportRequest';
import {SubmitGenerateReportResponse} from '../definitions/SubmitGenerateReportResponse';
import {PollGenerateReportRequest} from '../definitions/PollGenerateReportRequest';
import {PollGenerateReportResponse} from '../definitions/PollGenerateReportResponse';

export interface BasicHttpBindingIReportingService {
  SubmitGenerateReport(
    submitGenerateReportRequest: SubmitGenerateReportRequest,
    callback: (
      err: any,
      result: SubmitGenerateReportResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  PollGenerateReport(
    pollGenerateReportRequest: PollGenerateReportRequest,
    callback: (err: any, result: PollGenerateReportResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
}
