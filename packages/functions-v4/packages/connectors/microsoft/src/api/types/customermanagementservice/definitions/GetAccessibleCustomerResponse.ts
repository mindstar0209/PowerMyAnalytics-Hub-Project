import {Customer} from './Customer';

/** GetAccessibleCustomerResponse */
export interface GetAccessibleCustomerResponse {
  /** AccessibleCustomer */
  AccessibleCustomer?: Customer;
  /** xs:int */
  ValidFields?: string;
}
