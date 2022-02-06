import {BaseDocument} from '../base';
import {Export} from './export.interface';
import {AdminDocumentReference} from '../document-reference';

export interface ExportDocument extends Export, BaseDocument {
  id: string;
  organization: AdminDocumentReference;
  destinationAccount: AdminDocumentReference;
  report: AdminDocumentReference;
}
