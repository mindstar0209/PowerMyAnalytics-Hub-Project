import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {brandUsers, LinkedInAuthenticationConfig, linkedinAuthenticationConfig} from './linkedin.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {LinkedInCompaniesSubAccount} from './linkedin.companies.connector';
import {LinkedInAdsSubAccount} from './linkedin.ads.connector';
import {NotificationsService} from '../../services/notifications/notifications.service';
import {AuthorizationError} from '../../utils/errors/errors';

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

  // URN String = URN name
  async dictionary(token: Token, map: string) {
    const dictionary: any = {};
    let entities: any[];

    switch (map) {
      // dictionary path 1
      case 'seniorities':
      case 'industries':
      case 'functions':
        entities = await this.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => dictionary[p['$URN']] = p.name.localized.en_US);
        break;
      // dictionary path 2
      case 'regions':
      case 'countries':
        entities = await this.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => dictionary[p['$URN']] = p.name.value);
        break;
    }
    return dictionary;
  }

  // support regular pagination for non-report entities
  async requestSync(path: string, token: Token, type: string, otherParams: any = {}): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const req: DataResponse = await this.request(path, token, type, pagination.page || otherParams);
      const response = req.data as any;
      data = data.concat(response.elements);

      pagination = req.extras.length > 0 ? req.extras[0] as PaginationComplexResponse : null;
    }

    return data;
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, useStringParams: boolean = false): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + this.queryString(otherParams);

    console.info('requesting LinkedIn', url, token, type, otherParams);

    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
    const json = await res.json();

    if ('serviceErrorCode' in json) {
      console.error(json);
      if (json.serviceErrorCode === 65601) {
        throw new AuthorizationError(json.message);
      }
      throw new Error(json.message);
    }

    const extras = [];
    if ('paging' in json) {
      if (json.elements.length === json.paging.count) { // regular pagination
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
      projection: '(*,profilePicture(displayImage~digitalmediaAsset:playableStreams))'
    });
    const account = accountReq.data as any;
    account.name = account.localizedFirstName + ' ' + account.localizedLastName;

    // get email
    const handles = await this.requestSync('/v2/clientAwareMemberHandles', token, 'email', {
      q: 'members',
      projection: '(elements*(primary,type,handle~))'
    });

    const primary = handles.find((e: any) => e.primary === true);
    const email = primary.type === 'EMAIL' ? primary['handle~'].emailAddress : primary['handle~'].phoneNumber.number;

    // TODO remove after few months from release V3 (2020-05-01)
    // Users that in V2 have Organizations Brand and now have Organizations
    // notify about the change
    if (organizationRef && brandUsers.indexOf(email) > -1) {
      await NotificationsService.notifyGeneric(organizationRef, 'In your recent LinkedIn login, note that "Organizations Brand" are now called "Organizations".');
    }

    return {
      id: account.id,
      name: account.name,
      email,
      photoURL: account.profilePicture ? account.profilePicture['displayImage~'].elements[0].identifiers[0].identifier : null
    };
  }
}
