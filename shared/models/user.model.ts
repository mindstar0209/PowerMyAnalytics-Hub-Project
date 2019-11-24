import { BaseModel } from './base.model';


export interface UserModel extends BaseModel {
  uid: string;
  displayName: string;
  photoURL: string;
}
