import {BaseModel} from '../base/base.model';


export interface UserModel extends BaseModel {
  uid: string;
  displayName: string;
  photoURL: string;
  isAdmin: boolean;
  apiToken: string;
}
