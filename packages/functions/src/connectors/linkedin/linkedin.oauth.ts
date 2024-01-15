import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {LinkedInAuthenticationConfig, linkedinAuthenticationConfig} from './linkedin.config';
import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {LinkedInCompaniesSubAccount} from './linkedin.companies.connector';
import {LinkedInAdsSubAccount} from './linkedin.ads.connector';
import {AuthorizationError} from '../../utils/errors/errors';
import {cacheImage} from '../../firebase';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {sql} from '../../services';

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
  async dictionary(token: Token, map: string): Promise<Dictionary> {
    const dictionary: any = {};
    let entities: any[];

    // https://learn.microsoft.com/en-us/linkedin/shared/references/v2/standardized-data/locations/regions (for example, change suffix for the others)
    switch (map) {
      // dictionary path 1
      case 'seniorities':
      case 'functions':
      case 'titles':
        entities = await this.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => (dictionary[p['$URN']] = p.name.localized.en_US));
        break;
      // dictionary path 2
      case 'regions':
      case 'countries':
        entities = await this.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => (dictionary[p['$URN']] = p.name.value));
        break;
      case 'geoRegions':
        entities = await sql.query('SELECT * FROM linkedin_ads_geo_resolver_region');
        entities.forEach((p: any) => (dictionary[`urn:li:geo:${p.geo_id}`] = p.member_region));
        break;
      case 'geoCountries':
        entities = await sql.query('SELECT * FROM linkedin_ads_geo_resolver_country');
        entities.forEach((p: any) => (dictionary[`urn:li:geo:${p.geo_id}`] = p.member_country));
        break;
      // industries new API
      case 'industries':
        // https://learn.microsoft.com/en-us/linkedin/shared/references/v2/standardized-data/industrytaxonomyversions
        entities = await this.requestSync('/v2/industryTaxonomyVersions/DEFAULT/industries', token, map);
        entities.forEach((p: any) => (dictionary[`urn:li:industry:${p.id}`] = p.name.localized.en_US));
        break;
    }
    return dictionary;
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
    let url = this.config.apiUrl + path;

    console.info('requesting LinkedIn', url, token, type, otherParams, headers);

    let body = this.queryString(otherParams);
    if (type === 'accounts') {
      // must not encode uri
      body = decodeURIComponent(body);
    }

    let res;
    if (type !== 'campaigns' && type !== 'campaigngroups') {
      res = await fetch(url, {
        headers: {
          authorization: 'Bearer ' + token.access_token,
          'content-type': 'application/x-www-form-urlencoded',
          'x-http-method-override': 'GET',
          ...headers,
        },
        method: 'POST',
        body,
      });
    } else {
      url = url + '?' + this.queryString(otherParams);
      url = url + '&search=(status:(values:List(ACTIVE)))';

      res = await fetch(url, {
        headers: {
          authorization: 'Bearer ' + token.access_token,
          ...headers,
        },
      });
    }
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
    if ('paging' in json) {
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
