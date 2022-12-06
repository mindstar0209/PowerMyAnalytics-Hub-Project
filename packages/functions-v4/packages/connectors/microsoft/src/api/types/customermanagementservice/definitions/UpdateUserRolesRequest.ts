import {NewAccountIds} from './NewAccountIds';

/** UpdateUserRolesRequest */
export interface UpdateUserRolesRequest {
  /** xs:long */
  CustomerId?: string;
  /** xs:long */
  UserId?: string;
  /** xs:int */
  NewRoleId?: string;
  /** NewAccountIds */
  NewAccountIds?: NewAccountIds;
  /** NewCustomerIds */
  NewCustomerIds?: NewAccountIds;
  /** xs:int */
  DeleteRoleId?: string;
  /** DeleteAccountIds */
  DeleteAccountIds?: NewAccountIds;
  /** DeleteCustomerIds */
  DeleteCustomerIds?: NewAccountIds;
}
