import { BaseModel } from './base.model';

export enum UserPermission {
  Owner = 'owner',
  Editor = 'editor',
  Viewer = 'viewer'
}

export interface UserModel extends BaseModel {
  uid: string;
  displayName: string;
  photoURL: string;
}
