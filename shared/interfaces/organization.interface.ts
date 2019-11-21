import { UserPermission } from '../models/user.model';


export interface OrganizationUsers {
  [userId: string]: UserPermission;
}

export interface OrganizationUserData {
  displayName: string;
  email: string;
  photoURL: string;
}

export interface OrganizationUsersData {
  [userId: string]: OrganizationUserData;
}
