import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {LinkedInAuthenticationConfig, linkedinAuthenticationConfig} from './linkedin.config';
import fetch from 'node-fetch';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInCompaniesSubAccount} from './linkedin.companies.connector';
import {LinkedInAdsSubAccount} from './linkedin.ads.connector';

export interface LinkedInAccount extends ProviderAccountDocument {
  accounts?: LinkedInAdsSubAccount[];
  companies?: LinkedInCompaniesSubAccount[];
}

export class LinkedInOAuthProvider extends ConnectorGrantOAuthProvider<LinkedInAccount, LinkedInAuthenticationConfig> {
  title = 'LinkedIn';
  color = {base: '#0077b5', contrast: 'white'};

  constructor() {
    super('linkedin', linkedinAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, useStringParams: boolean = false): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.log('requesting LinkedIn', url, token, type, otherParams);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if ('serviceErrorCode' in json) {
      console.error(json);
      throw new Error(json.message);
    }

    return new DataResponse(json)
  }

  async account(token: Token) {
    const accountReq = await this.request('/v2/me', token, 'profile', {
      projection: '(*,profilePicture(displayImage~digitalmediaAsset:playableStreams))'
    });
    const account = accountReq.data as any;
    account.name = account.localizedFirstName + ' ' + account.localizedLastName;

    // get email
    const handlesReq = await this.request('/v2/clientAwareMemberHandles', token, 'email', {
      q: 'members',
      projection: '(elements*(primary,type,handle~))'
    });
    const handles = handlesReq.data as any;

    const primary = handles.elements.find((e: any) => e.primary === true);
    const email = primary.type === 'EMAIL' ? primary['handle~'].emailAddress : primary['handle~'].phoneNumber.number;

    return {
      id: account.id,
      name: account.name,
      email,
      photoURL: account.profilePicture ? account.profilePicture['displayImage~'].elements[0].identifiers[0].identifier : null
    };
  }
}
