import {BaseModel} from '../base/base.model';

export interface UserModel extends BaseModel {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  isAdmin: boolean;
  apiToken: string | null;
  settings?: {
    email: any,
    defaultOrganization: string;
  };
}
