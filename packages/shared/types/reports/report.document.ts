import {BaseDocument} from '../base';
import {Report, ReportGroup} from './report.interface';
import {AdminDocumentReference} from '../document-reference';

export interface ReportDocument extends BaseDocument, Report {
  organization: AdminDocumentReference;
}

export interface ReportGroupDocument extends ReportGroup {
  organization: AdminDocumentReference;
}
