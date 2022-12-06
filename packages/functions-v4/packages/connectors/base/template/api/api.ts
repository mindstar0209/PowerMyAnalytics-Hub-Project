import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';

export class __PROVIDER_NAME__APIClient {
  constructor(private account: __PROVIDER_NAME__Account) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse
  __REQUEST_METHODS__;
}
