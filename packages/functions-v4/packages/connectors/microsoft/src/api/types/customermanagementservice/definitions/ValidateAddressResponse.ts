import {BusinessAddress} from './BusinessAddress';
import {SuggestedAddresses} from './SuggestedAddresses';

/** ValidateAddressResponse */
export interface ValidateAddressResponse {
  /** OriginalAddress */
  OriginalAddress?: BusinessAddress;
  /** xs:string */
  Status?: string;
  /** SuggestedAddresses */
  SuggestedAddresses?: SuggestedAddresses;
}
