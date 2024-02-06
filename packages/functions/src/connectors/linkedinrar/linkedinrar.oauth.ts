import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {linkedinRARAuthenticationConfig, LinkedInRARAuthenticationConfig} from './linkedinrar.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {AuthorizationError} from '../../utils/errors/errors';
import {cacheImage} from '../../firebase';
import {LinkedInAdsSubAccount} from '../linkedin/linkedin.ads.connector';

export interface LinkedInRARAccount extends ProviderAccountDocument {
  accounts?: LinkedInAdsSubAccount[]; // TODO
}

export class LinkedInRAROAuthProvider extends ConnectorGrantOAuthProvider<
  LinkedInRARAccount,
  LinkedInRARAuthenticationConfig
> {
  title = 'LinkedInRAR';
  color = {base: '#0077b5', contrast: 'white'};

  constructor() {
    super('linkedinrar', linkedinRARAuthenticationConfig);
  }

  // support regular pagination for non-report entities
  async requestSync(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const req: DataResponse = await this.request(path, token, type, pagination.page || otherParams, headers);
      const response = req.data;
      data = data.concat(response.elements);

      pagination = req.extras.length > 0 ? (req.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }

  async request(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<DataResponse> {
    const url = this.config.apiUrl + path;

    console.info('requesting LinkedIn', url, token, type, otherParams, headers);

    let body = this.queryString(otherParams);
    if (type === 'accounts') {
      // must not encode uri
      body = decodeURIComponent(body);
    }

    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
        'content-type': 'application/x-www-form-urlencoded',
        'x-http-method-override': 'GET',
        ...headers,
      },
      method: 'POST',
      body,
    });
    const json = await res.json();

    if ('serviceErrorCode' in json) {
      console.error(json);
      if (json.serviceErrorCode === 65601 || json.serviceErrorCode === 65608) {
        // Member is restricted
        throw new AuthorizationError(json.message);
      }
      throw new Error(json.message);
    }

    const extras = [];
    if ('metadata' in json) {
      if (json.metadata.nextPageToken) {
        console.log('in nexPageToken pagination');
        otherParams.pageToken = json.metadata.nextPageToken;

        extras.push(new PaginationComplexResponse(otherParams));
      }
    } else if ('paging' in json) {
      if (json.elements.length === json.paging.count) {
        // regular pagination
        console.log('in pagination');
        otherParams.count = json.paging.count;
        otherParams.start = json.paging.start + json.paging.count;

        extras.push(new PaginationComplexResponse(otherParams));
      }
    }

    return new DataResponse(json, extras);
  }

  async account(token: Token, organizationRef?: FirebaseFirestore.DocumentReference) {
    const accountReq = await this.request('/v2/me', token, 'profile', {
      projection: '(*,profilePicture(displayImage~digitalmediaAsset:playableStreams))',
    });
    const account = accountReq.data;
    account.name = account.localizedFirstName + ' ' + account.localizedLastName;

    // get email
    const handles = await this.requestSync('/v2/clientAwareMemberHandles', token, 'email', {
      q: 'members',
      projection: '(elements*(primary,type,handle~))',
    });

    const primary = handles.find((e: any) => e.primary === true);
    const email = primary.type === 'EMAIL' ? primary['handle~'].emailAddress : primary['handle~'].phoneNumber.number;

    let photoURL = account.profilePicture
      ? account.profilePicture['displayImage~'].elements[0].identifiers[0].identifier
      : null;
    if (photoURL) {
      photoURL = await cacheImage(photoURL, `linkedin/accounts/${account.id}.jpeg`);
    }

    return {
      id: account.id,
      name: account.name,
      email,
      photoURL,
    };
  }
}
