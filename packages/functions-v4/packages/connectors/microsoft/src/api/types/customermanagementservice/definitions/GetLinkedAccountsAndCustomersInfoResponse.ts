import {AccountsInfo} from './AccountsInfo';
import {LinkedAgencies} from './LinkedAgencies';

/** GetLinkedAccountsAndCustomersInfoResponse */
export interface GetLinkedAccountsAndCustomersInfoResponse {
  /** AccountsInfo */
  AccountsInfo?: AccountsInfo;
  /** CustomersInfo */
  CustomersInfo?: LinkedAgencies;
}
