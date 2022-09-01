import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';

export interface ReportFilterDocument extends BaseDocument {
  organization: AdminDocumentReference;
  organizationId: string;
  connector: string;
  id: string;
  name: string;
  filterJson: string;
}
