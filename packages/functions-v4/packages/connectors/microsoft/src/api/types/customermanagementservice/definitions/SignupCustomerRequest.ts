import {Customer} from './Customer';
import {Account} from './Account';
import {UserInvitation} from './UserInvitation';

/** SignupCustomerRequest */
export interface SignupCustomerRequest {
  /** Customer */
  Customer?: Customer;
  /** Account */
  Account?: Account;
  /** xs:long */
  ParentCustomerId?: string;
  /** UserInvitation */
  UserInvitation?: UserInvitation;
  /** xs:long */
  UserId?: string;
}
