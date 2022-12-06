import {GetAccountsInfoRequest} from '../definitions/GetAccountsInfoRequest';
import {GetAccountsInfoResponse} from '../definitions/GetAccountsInfoResponse';
import {FindAccountsRequest} from '../definitions/FindAccountsRequest';
import {FindAccountsResponse} from '../definitions/FindAccountsResponse';
import {AddAccountRequest} from '../definitions/AddAccountRequest';
import {AddAccountResponse} from '../definitions/AddAccountResponse';
import {UpdateAccountRequest} from '../definitions/UpdateAccountRequest';
import {UpdateAccountResponse} from '../definitions/UpdateAccountResponse';
import {GetCustomerRequest} from '../definitions/GetCustomerRequest';
import {GetCustomerResponse} from '../definitions/GetCustomerResponse';
import {UpdateCustomerRequest} from '../definitions/UpdateCustomerRequest';
import {UpdateCustomerResponse} from '../definitions/UpdateCustomerResponse';
import {SignupCustomerRequest} from '../definitions/SignupCustomerRequest';
import {SignupCustomerResponse} from '../definitions/SignupCustomerResponse';
import {GetAccountRequest} from '../definitions/GetAccountRequest';
import {GetAccountResponse} from '../definitions/GetAccountResponse';
import {GetCustomersInfoRequest} from '../definitions/GetCustomersInfoRequest';
import {GetCustomersInfoResponse} from '../definitions/GetCustomersInfoResponse';
import {DeleteAccountRequest} from '../definitions/DeleteAccountRequest';
import {DeleteAccountResponse} from '../definitions/DeleteAccountResponse';
import {DeleteCustomerRequest} from '../definitions/DeleteCustomerRequest';
import {DeleteCustomerResponse} from '../definitions/DeleteCustomerResponse';
import {UpdateUserRequest} from '../definitions/UpdateUserRequest';
import {UpdateUserResponse} from '../definitions/UpdateUserResponse';
import {UpdateUserRolesRequest} from '../definitions/UpdateUserRolesRequest';
import {UpdateUserRolesResponse} from '../definitions/UpdateUserRolesResponse';
import {GetUserRequest} from '../definitions/GetUserRequest';
import {GetUserResponse} from '../definitions/GetUserResponse';
import {GetCurrentUserRequest} from '../definitions/GetCurrentUserRequest';
import {GetCurrentUserResponse} from '../definitions/GetCurrentUserResponse';
import {DeleteUserRequest} from '../definitions/DeleteUserRequest';
import {DeleteUserResponse} from '../definitions/DeleteUserResponse';
import {GetUsersInfoRequest} from '../definitions/GetUsersInfoRequest';
import {GetUsersInfoResponse} from '../definitions/GetUsersInfoResponse';
import {GetCustomerPilotFeaturesRequest} from '../definitions/GetCustomerPilotFeaturesRequest';
import {GetCustomerPilotFeaturesResponse} from '../definitions/GetCustomerPilotFeaturesResponse';
import {GetAccountPilotFeaturesRequest} from '../definitions/GetAccountPilotFeaturesRequest';
import {GetAccountPilotFeaturesResponse} from '../definitions/GetAccountPilotFeaturesResponse';
import {GetPilotFeaturesCountriesRequest} from '../definitions/GetPilotFeaturesCountriesRequest';
import {GetPilotFeaturesCountriesResponse} from '../definitions/GetPilotFeaturesCountriesResponse';
import {GetAccessibleCustomerRequest} from '../definitions/GetAccessibleCustomerRequest';
import {GetAccessibleCustomerResponse} from '../definitions/GetAccessibleCustomerResponse';
import {FindAccountsOrCustomersInfoRequest} from '../definitions/FindAccountsOrCustomersInfoRequest';
import {FindAccountsOrCustomersInfoResponse} from '../definitions/FindAccountsOrCustomersInfoResponse';
import {UpgradeCustomerToAgencyRequest} from '../definitions/UpgradeCustomerToAgencyRequest';
import {UpgradeCustomerToAgencyResponse} from '../definitions/UpgradeCustomerToAgencyResponse';
import {AddPrepayAccountRequest} from '../definitions/AddPrepayAccountRequest';
import {AddPrepayAccountResponse} from '../definitions/AddPrepayAccountResponse';
import {UpdatePrepayAccountRequest} from '../definitions/UpdatePrepayAccountRequest';
import {UpdatePrepayAccountResponse} from '../definitions/UpdatePrepayAccountResponse';
import {MapCustomerIdToExternalCustomerIdRequest} from '../definitions/MapCustomerIdToExternalCustomerIdRequest';
import {MapCustomerIdToExternalCustomerIdResponse} from '../definitions/MapCustomerIdToExternalCustomerIdResponse';
import {MapAccountIdToExternalAccountIdsRequest} from '../definitions/MapAccountIdToExternalAccountIdsRequest';
import {MapAccountIdToExternalAccountIdsResponse} from '../definitions/MapAccountIdToExternalAccountIdsResponse';
import {SearchCustomersRequest} from '../definitions/SearchCustomersRequest';
import {SearchCustomersResponse} from '../definitions/SearchCustomersResponse';
import {AddClientLinksRequest} from '../definitions/AddClientLinksRequest';
import {AddClientLinksResponse} from '../definitions/AddClientLinksResponse';
import {UpdateClientLinksRequest} from '../definitions/UpdateClientLinksRequest';
import {UpdateClientLinksResponse} from '../definitions/UpdateClientLinksResponse';
import {SearchClientLinksRequest} from '../definitions/SearchClientLinksRequest';
import {SearchClientLinksResponse} from '../definitions/SearchClientLinksResponse';
import {SearchAccountsRequest} from '../definitions/SearchAccountsRequest';
import {SearchAccountsResponse} from '../definitions/SearchAccountsResponse';
import {SendUserInvitationRequest} from '../definitions/SendUserInvitationRequest';
import {SendUserInvitationResponse} from '../definitions/SendUserInvitationResponse';
import {SearchUserInvitationsRequest} from '../definitions/SearchUserInvitationsRequest';
import {SearchUserInvitationsResponse} from '../definitions/SearchUserInvitationsResponse';
import {ValidateAddressRequest} from '../definitions/ValidateAddressRequest';
import {ValidateAddressResponse} from '../definitions/ValidateAddressResponse';
import {GetLinkedAccountsAndCustomersInfoRequest} from '../definitions/GetLinkedAccountsAndCustomersInfoRequest';
import {GetLinkedAccountsAndCustomersInfoResponse} from '../definitions/GetLinkedAccountsAndCustomersInfoResponse';
import {GetUserMfaStatusRequest} from '../definitions/GetUserMfaStatusRequest';
import {GetUserMfaStatusResponse} from '../definitions/GetUserMfaStatusResponse';

export interface BasicHttpBindingICustomerManagementService {
  GetAccountsInfo(
    getAccountsInfoRequest: GetAccountsInfoRequest,
    callback: (err: any, result: GetAccountsInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  FindAccounts(
    findAccountsRequest: FindAccountsRequest,
    callback: (err: any, result: FindAccountsResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  AddAccount(
    addAccountRequest: AddAccountRequest,
    callback: (err: any, result: AddAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdateAccount(
    updateAccountRequest: UpdateAccountRequest,
    callback: (err: any, result: UpdateAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetCustomer(
    getCustomerRequest: GetCustomerRequest,
    callback: (err: any, result: GetCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdateCustomer(
    updateCustomerRequest: UpdateCustomerRequest,
    callback: (err: any, result: UpdateCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  SignupCustomer(
    signupCustomerRequest: SignupCustomerRequest,
    callback: (err: any, result: SignupCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetAccount(
    getAccountRequest: GetAccountRequest,
    callback: (err: any, result: GetAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetCustomersInfo(
    getCustomersInfoRequest: GetCustomersInfoRequest,
    callback: (err: any, result: GetCustomersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  DeleteAccount(
    deleteAccountRequest: DeleteAccountRequest,
    callback: (err: any, result: DeleteAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  DeleteCustomer(
    deleteCustomerRequest: DeleteCustomerRequest,
    callback: (err: any, result: DeleteCustomerResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdateUser(
    updateUserRequest: UpdateUserRequest,
    callback: (err: any, result: UpdateUserResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdateUserRoles(
    updateUserRolesRequest: UpdateUserRolesRequest,
    callback: (err: any, result: UpdateUserRolesResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetUser(
    getUserRequest: GetUserRequest,
    callback: (err: any, result: GetUserResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetCurrentUser(
    getCurrentUserRequest: GetCurrentUserRequest,
    callback: (err: any, result: GetCurrentUserResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  DeleteUser(
    deleteUserRequest: DeleteUserRequest,
    callback: (err: any, result: DeleteUserResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetUsersInfo(
    getUsersInfoRequest: GetUsersInfoRequest,
    callback: (err: any, result: GetUsersInfoResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetCustomerPilotFeatures(
    getCustomerPilotFeaturesRequest: GetCustomerPilotFeaturesRequest,
    callback: (
      err: any,
      result: GetCustomerPilotFeaturesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetAccountPilotFeatures(
    getAccountPilotFeaturesRequest: GetAccountPilotFeaturesRequest,
    callback: (
      err: any,
      result: GetAccountPilotFeaturesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetPilotFeaturesCountries(
    getPilotFeaturesCountriesRequest: GetPilotFeaturesCountriesRequest,
    callback: (
      err: any,
      result: GetPilotFeaturesCountriesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetAccessibleCustomer(
    getAccessibleCustomerRequest: GetAccessibleCustomerRequest,
    callback: (
      err: any,
      result: GetAccessibleCustomerResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  FindAccountsOrCustomersInfo(
    findAccountsOrCustomersInfoRequest: FindAccountsOrCustomersInfoRequest,
    callback: (
      err: any,
      result: FindAccountsOrCustomersInfoResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  UpgradeCustomerToAgency(
    upgradeCustomerToAgencyRequest: UpgradeCustomerToAgencyRequest,
    callback: (
      err: any,
      result: UpgradeCustomerToAgencyResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  AddPrepayAccount(
    addPrepayAccountRequest: AddPrepayAccountRequest,
    callback: (err: any, result: AddPrepayAccountResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdatePrepayAccount(
    updatePrepayAccountRequest: UpdatePrepayAccountRequest,
    callback: (
      err: any,
      result: UpdatePrepayAccountResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  MapCustomerIdToExternalCustomerId(
    mapCustomerIdToExternalCustomerIdRequest: MapCustomerIdToExternalCustomerIdRequest,
    callback: (
      err: any,
      result: MapCustomerIdToExternalCustomerIdResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  MapAccountIdToExternalAccountIds(
    mapAccountIdToExternalAccountIdsRequest: MapAccountIdToExternalAccountIdsRequest,
    callback: (
      err: any,
      result: MapAccountIdToExternalAccountIdsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  SearchCustomers(
    searchCustomersRequest: SearchCustomersRequest,
    callback: (err: any, result: SearchCustomersResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  AddClientLinks(
    addClientLinksRequest: AddClientLinksRequest,
    callback: (err: any, result: AddClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  UpdateClientLinks(
    updateClientLinksRequest: UpdateClientLinksRequest,
    callback: (err: any, result: UpdateClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  SearchClientLinks(
    searchClientLinksRequest: SearchClientLinksRequest,
    callback: (err: any, result: SearchClientLinksResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  SearchAccounts(
    searchAccountsRequest: SearchAccountsRequest,
    callback: (err: any, result: SearchAccountsResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  SendUserInvitation(
    sendUserInvitationRequest: SendUserInvitationRequest,
    callback: (err: any, result: SendUserInvitationResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  SearchUserInvitations(
    searchUserInvitationsRequest: SearchUserInvitationsRequest,
    callback: (
      err: any,
      result: SearchUserInvitationsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  ValidateAddress(
    validateAddressRequest: ValidateAddressRequest,
    callback: (err: any, result: ValidateAddressResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetLinkedAccountsAndCustomersInfo(
    getLinkedAccountsAndCustomersInfoRequest: GetLinkedAccountsAndCustomersInfoRequest,
    callback: (
      err: any,
      result: GetLinkedAccountsAndCustomersInfoResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetUserMFAStatus(
    getUserMfaStatusRequest: GetUserMfaStatusRequest,
    callback: (err: any, result: GetUserMfaStatusResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
}
