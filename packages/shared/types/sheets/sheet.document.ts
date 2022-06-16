import {Timestamp} from 'firebase/firestore';
import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';
import {Sheet} from './sheet.interface';

export interface SheetDocument extends BaseDocument, Sheet {
  organizations: Array<AdminDocumentReference>;
  connectors: Array<AdminDocumentReference>;
  users: Array<AdminDocumentReference>;
  accessedAt?: Timestamp;
}
