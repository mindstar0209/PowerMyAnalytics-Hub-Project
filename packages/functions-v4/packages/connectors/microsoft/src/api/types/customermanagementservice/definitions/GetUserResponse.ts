import {User} from './User';
import {CustomerRoles} from './CustomerRoles';

/** GetUserResponse */
export interface GetUserResponse {
  /** User */
  User?: User;
  /** CustomerRoles */
  CustomerRoles?: CustomerRoles;
}
