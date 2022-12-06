import {Client as SoapClient, createClientAsync as soapCreateClientAsync} from 'soap';
import {GetAccountsInfoRequest} from './definitions/GetAccountsInfoRequest';
import {GetAccountsInfoResponse} from './definitions/GetAccountsInfoResponse';
import {FindAccountsRequest} from './definitions/FindAccountsRequest';
import {FindAccountsResponse} from './definitions/FindAccountsResponse';
import {AddAccountRequest} from './definitions/AddAccountRequest';
import {AddAccountResponse} from './definitions/AddAccountResponse';
import {UpdateAccountRequest} from './definitions/UpdateAccountRequest';
import {UpdateAccountResponse} from './definitions/UpdateAccountResponse';
import {GetCustomerRequest} from './definitions/GetCustomerRequest';
import {GetCustomerResponse} from './definitions/GetCustomerResponse';
import {UpdateCustomerRequest} from './definitions/UpdateCustomerRequest';
import {UpdateCustomerResponse} from './definitions/UpdateCustomerResponse';
import {SignupCustomerRequest} from './definitions/SignupCustomerRequest';
import {SignupCustomerResponse} from './definitions/SignupCustomerResponse';
import {GetAccountRequest} from './definitions/GetAccountRequest';
import {GetAccountResponse} from './definitions/GetAccountResponse';
import {GetCustomersInfoRequest} from './definitions/GetCustomersInfoRequest';
import {GetCustomersInfoResponse} from './definitions/GetCustomersInfoResponse';
import {DeleteAccountRequest} from './definitions/DeleteAccountRequest';
import {DeleteAccountResponse} from './definitions/DeleteAccountResponse';
import {DeleteCustomerRequest} from './definitions/DeleteCustomerRequest';
import {DeleteCustomerResponse} from './definitions/DeleteCustomerResponse';
import {UpdateUserRequest} from './definitions/UpdateUserRequest';
import {UpdateUserResponse} from './definitions/UpdateUserResponse';
import {UpdateUserRolesRequest} from './definitions/UpdateUserRolesRequest';
import {UpdateUserRolesResponse} from './definitions/UpdateUserRolesResponse';
import {GetUserRequest} from './definitions/GetUserRequest';
import {GetUserResponse} from './definitions/GetUserResponse';
import {GetCurrentUserRequest} from './definitions/GetCurrentUserRequest';
import {GetCurrentUserResponse} from './definitions/GetCurrentUserResponse';
import {DeleteUserRequest} from './definitions/DeleteUserRequest';
import {DeleteUserResponse} from './definitions/DeleteUserResponse';
import {GetUsersInfoRequest} from './definitions/GetUsersInfoRequest';
import {GetUsersInfoResponse} from './definitions/GetUsersInfoResponse';
import {GetCustomerPilotFeaturesRequest} from './definitions/GetCustomerPilotFeaturesRequest';
import {GetCustomerPilotFeaturesResponse} from './definitions/GetCustomerPilotFeaturesResponse';
import {GetAccountPilotFeaturesRequest} from './definitions/GetAccountPilotFeaturesRequest';
import {GetAccountPilotFeaturesResponse} from './definitions/GetAccountPilotFeaturesResponse';
import {GetPilotFeaturesCountriesRequest} from './definitions/GetPilotFeaturesCountriesRequest';
import {GetPilotFeaturesCountriesResponse} from './definitions/GetPilotFeaturesCountriesResponse';
import {GetAccessibleCustomerRequest} from './definitions/GetAccessibleCustomerRequest';
import {GetAccessibleCustomerResponse} from './definitions/GetAccessibleCustomerResponse';
import {FindAccountsOrCustomersInfoRequest} from './definitions/FindAccountsOrCustomersInfoRequest';
import {FindAccountsOrCustomersInfoResponse} from './definitions/FindAccountsOrCustomersInfoResponse';
import {UpgradeCustomerToAgencyRequest} from './definitions/UpgradeCustomerToAgencyRequest';
import {UpgradeCustomerToAgencyResponse} from './definitions/UpgradeCustomerToAgencyResponse';
import {AddPrepayAccountRequest} from './definitions/AddPrepayAccountRequest';
import {AddPrepayAccountResponse} from './definitions/AddPrepayAccountResponse';
import {UpdatePrepayAccountRequest} from './definitions/UpdatePrepayAccountRequest';
import {UpdatePrepayAccountResponse} from './definitions/UpdatePrepayAccountResponse';
import {MapCustomerIdToExternalCustomerIdRequest} from './definitions/MapCustomerIdToExternalCustomerIdRequest';
import {MapCustomerIdToExternalCustomerIdResponse} from './definitions/MapCustomerIdToExternalCustomerIdResponse';
import {MapAccountIdToExternalAccountIdsRequest} from './definitions/MapAccountIdToExternalAccountIdsRequest';
import {MapAccountIdToExternalAccountIdsResponse} from './definitions/MapAccountIdToExternalAccountIdsResponse';
import {SearchCustomersRequest} from './definitions/SearchCustomersRequest';
import {SearchCustomersResponse} from './definitions/SearchCustomersResponse';
import {AddClientLinksRequest} from './definitions/AddClientLinksRequest';
import {AddClientLinksResponse} from './definitions/AddClientLinksResponse';
import {UpdateClientLinksRequest} from './definitions/UpdateClientLinksRequest';
import {UpdateClientLinksResponse} from './definitions/UpdateClientLinksResponse';
import {SearchClientLinksRequest} from './definitions/SearchClientLinksRequest';
import {SearchClientLinksResponse} from './definitions/SearchClientLinksResponse';
import {SearchAccountsRequest} from './definitions/SearchAccountsRequest';
import {SearchAccountsResponse} from './definitions/SearchAccountsResponse';
import {SendUserInvitationRequest} from './definitions/SendUserInvitationRequest';
import {SendUserInvitationResponse} from './definitions/SendUserInvitationResponse';
import {SearchUserInvitationsRequest} from './definitions/SearchUserInvitationsRequest';
import {SearchUserInvitationsResponse} from './definitions/SearchUserInvitationsResponse';
import {ValidateAddressRequest} from './definitions/ValidateAddressRequest';
import {ValidateAddressResponse} from './definitions/ValidateAddressResponse';
import {GetLinkedAccountsAndCustomersInfoRequest} from './definitions/GetLinkedAccountsAndCustomersInfoRequest';
import {GetLinkedAccountsAndCustomersInfoResponse} from './definitions/GetLinkedAccountsAndCustomersInfoResponse';
import {GetUserMfaStatusRequest} from './definitions/GetUserMfaStatusRequest';
import {GetUserMfaStatusResponse} from './definitions/GetUserMfaStatusResponse';
import {CustomerManagementService} from './services/CustomerManagementService';

export interface CustomerManagementServiceClient extends SoapClient {
  CustomerManagementService: CustomerManagementService;
  GetAccountsInfoAsync(
    getAccountsInfoRequest: GetAccountsInfoRequest
  ): Promise<[result: GetAccountsInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  FindAccountsAsync(
    findAccountsRequest: FindAccountsRequest
  ): Promise<[result: FindAccountsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  AddAccountAsync(
    addAccountRequest: AddAccountRequest
  ): Promise<[result: AddAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdateAccountAsync(
    updateAccountRequest: UpdateAccountRequest
  ): Promise<[result: UpdateAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetCustomerAsync(
    getCustomerRequest: GetCustomerRequest
  ): Promise<[result: GetCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdateCustomerAsync(
    updateCustomerRequest: UpdateCustomerRequest
  ): Promise<[result: UpdateCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SignupCustomerAsync(
    signupCustomerRequest: SignupCustomerRequest
  ): Promise<[result: SignupCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetAccountAsync(
    getAccountRequest: GetAccountRequest
  ): Promise<[result: GetAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetCustomersInfoAsync(
    getCustomersInfoRequest: GetCustomersInfoRequest
  ): Promise<[result: GetCustomersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  DeleteAccountAsync(
    deleteAccountRequest: DeleteAccountRequest
  ): Promise<[result: DeleteAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  DeleteCustomerAsync(
    deleteCustomerRequest: DeleteCustomerRequest
  ): Promise<[result: DeleteCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdateUserAsync(
    updateUserRequest: UpdateUserRequest
  ): Promise<[result: UpdateUserResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdateUserRolesAsync(
    updateUserRolesRequest: UpdateUserRolesRequest
  ): Promise<[result: UpdateUserRolesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetUserAsync(
    getUserRequest: GetUserRequest
  ): Promise<[result: GetUserResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetCurrentUserAsync(
    getCurrentUserRequest: GetCurrentUserRequest
  ): Promise<[result: GetCurrentUserResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  DeleteUserAsync(
    deleteUserRequest: DeleteUserRequest
  ): Promise<[result: DeleteUserResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetUsersInfoAsync(
    getUsersInfoRequest: GetUsersInfoRequest
  ): Promise<[result: GetUsersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetCustomerPilotFeaturesAsync(
    getCustomerPilotFeaturesRequest: GetCustomerPilotFeaturesRequest
  ): Promise<[result: GetCustomerPilotFeaturesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetAccountPilotFeaturesAsync(
    getAccountPilotFeaturesRequest: GetAccountPilotFeaturesRequest
  ): Promise<[result: GetAccountPilotFeaturesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetPilotFeaturesCountriesAsync(
    getPilotFeaturesCountriesRequest: GetPilotFeaturesCountriesRequest
  ): Promise<[result: GetPilotFeaturesCountriesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetAccessibleCustomerAsync(
    getAccessibleCustomerRequest: GetAccessibleCustomerRequest
  ): Promise<[result: GetAccessibleCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  FindAccountsOrCustomersInfoAsync(
    findAccountsOrCustomersInfoRequest: FindAccountsOrCustomersInfoRequest
  ): Promise<[result: FindAccountsOrCustomersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpgradeCustomerToAgencyAsync(
    upgradeCustomerToAgencyRequest: UpgradeCustomerToAgencyRequest
  ): Promise<[result: UpgradeCustomerToAgencyResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  AddPrepayAccountAsync(
    addPrepayAccountRequest: AddPrepayAccountRequest
  ): Promise<[result: AddPrepayAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdatePrepayAccountAsync(
    updatePrepayAccountRequest: UpdatePrepayAccountRequest
  ): Promise<[result: UpdatePrepayAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  MapCustomerIdToExternalCustomerIdAsync(
    mapCustomerIdToExternalCustomerIdRequest: MapCustomerIdToExternalCustomerIdRequest
  ): Promise<[result: MapCustomerIdToExternalCustomerIdResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  MapAccountIdToExternalAccountIdsAsync(
    mapAccountIdToExternalAccountIdsRequest: MapAccountIdToExternalAccountIdsRequest
  ): Promise<[result: MapAccountIdToExternalAccountIdsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SearchCustomersAsync(
    searchCustomersRequest: SearchCustomersRequest
  ): Promise<[result: SearchCustomersResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  AddClientLinksAsync(
    addClientLinksRequest: AddClientLinksRequest
  ): Promise<[result: AddClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  UpdateClientLinksAsync(
    updateClientLinksRequest: UpdateClientLinksRequest
  ): Promise<[result: UpdateClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SearchClientLinksAsync(
    searchClientLinksRequest: SearchClientLinksRequest
  ): Promise<[result: SearchClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SearchAccountsAsync(
    searchAccountsRequest: SearchAccountsRequest
  ): Promise<[result: SearchAccountsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SendUserInvitationAsync(
    sendUserInvitationRequest: SendUserInvitationRequest
  ): Promise<[result: SendUserInvitationResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SearchUserInvitationsAsync(
    searchUserInvitationsRequest: SearchUserInvitationsRequest
  ): Promise<[result: SearchUserInvitationsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  ValidateAddressAsync(
    validateAddressRequest: ValidateAddressRequest
  ): Promise<[result: ValidateAddressResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetLinkedAccountsAndCustomersInfoAsync(
    getLinkedAccountsAndCustomersInfoRequest: GetLinkedAccountsAndCustomersInfoRequest
  ): Promise<[result: GetLinkedAccountsAndCustomersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetUserMFAStatusAsync(
    getUserMfaStatusRequest: GetUserMfaStatusRequest
  ): Promise<[result: GetUserMfaStatusResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
}

/** Create CustomerManagementServiceClient */
export function createClientAsync(
  ...args: Parameters<typeof soapCreateClientAsync>
): Promise<CustomerManagementServiceClient> {
  return soapCreateClientAsync(args[0], args[1], args[2]) as any;
}
