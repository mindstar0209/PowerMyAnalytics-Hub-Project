import {BaseDocument} from '../base';
import {AdminDocumentReference} from '../document-reference';

export interface UserDocument extends BaseDocument {
  displayName: string;
  email: string;
  photoURL: string;
  apiToken: string;
  isAdmin?: boolean;
  organizations: Array<AdminDocumentReference>;
  settings?: {
    email: any,
    defaultOrganization: string;
  };
}
