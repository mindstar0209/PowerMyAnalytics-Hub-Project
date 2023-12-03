import fetch from 'node-fetch';
import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonAdsAccount, AmazonAdsSubAccount} from '../amazon.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import {amazonAdsRegions, amazonFieldsLegacyToAPI} from '../connectors/amazon/constants';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {AmazonAdsReportDataConfig} from '../connectors/amazon/reports/_baseDimensionsReport';
import {RemoteUnZipper} from '@pma-functions/utils-zip/src/remote';

export class AmazonAPIClient {
  apiUrl = {account: 'https://api.amazon.com/user/profile'};
  fieldsMapper = new FieldsMapper(amazonFieldsLegacyToAPI);

  constructor(private account: AmazonAdsAccount) {}
  baseHeaders = {
    'Amazon-Advertising-API-ClientId': this.account.token.clientId,
    Authorization: 'Bearer ' + this.account.token.access_token,
  };

  fixIds(txt: string) {
    // campaignId and adGroupId are numbers (javascript cant handle big integers, convert to string)
    return txt
      .replace(/"campaignId": ?(\d+)/g, '"campaignId":$1,"newCampaignId":"$1"')
      .replace(/"adGroupId": ?(\d+)/g, '"adGroupId":$1,"newAdGroupId":"$1"');
  }

  private async request(path: string, method = 'GET', headers = {}, body: any = null, otherParams: any = {}) {
    const url = Object.keys(otherParams).length === 0 ? path : `${path}?${new URLSearchParams(otherParams)}`;

    console.info('requesting Amazon Ads', url, headers, otherParams, body);

    const actualBody = body ? {body: JSON.stringify(body)} : {};

    const res = await fetch(url, {method, ...actualBody, headers});
    if (res.status === 429) {
      // #2828 may support exponential backoff https://advertising.amazon.com/API/docs/en-us/concepts/rate-limiting
      throw new TryAgainSoonError();
    }
    const text = this.fixIds(await res.text());
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new Error('invalid json response: ' + text + ':' + path);
    }

    if (!res.ok) {
      console.error('json', json);
      throw new Error(json.code ? json.code + ': ' + json.details : json.message);
    }

    // pagination
    const extras = [];
    if (otherParams.count && json.length === otherParams.count) {
      extras.push(new PaginationComplexResponse(otherParams.startIndex + otherParams.count));
    }
    if (json.nextToken) {
      extras.push(new PaginationComplexResponse(json.nextToken));
    }

    return new DataResponse(json, extras);
  }

  async me() {
    return this.request(this.apiUrl.account, 'GET', {
      Authorization: 'Bearer ' + this.account.token.access_token,
    });
  }

  private async getProfiles(): Promise<Dictionary<AmazonAdsSubAccount>> {
    const profiles: Dictionary<AmazonAdsSubAccount> = {};

    // https://advertising.amazon.com/API/docs/en-us/reference/2/profiles
    const adAccountsReq = await this.request(
      `${amazonAdsRegions[this.account.token.region].apiUrl}v2/profiles`,
      'GET',
      this.baseHeaders
    );

    const adAccounts = adAccountsReq.data;
    adAccounts.forEach((account: any) => {
      // Amazon Ads reporting support only seller and vendor accounts (for example, type agency is not allowed)
      if (account.accountInfo.type === 'seller' || account.accountInfo.type === 'vendor') {
        const profileId = String(account.profileId);

        profiles[profileId] = {
          id: profileId,
          name: account.accountInfo.name,
          type: account.accountInfo.type,
          currency: account.currencyCode,
          marketplaceId: account.accountInfo.marketplaceStringId,
          timezone: account.timezone,
        };
      }
    });

    return profiles;
  }

  private async getManagedProfiles(): Promise<Dictionary<AmazonAdsSubAccount>> {
    const managedProfiles: Dictionary<AmazonAdsSubAccount> = {};

    // https://advertising.amazon.com/API/docs/en-us/reference/1-0/managerAccount#/Manager%20Accounts/createManagerAccount
    const adAccountsReq = await this.request(
      `${amazonAdsRegions[this.account.token.region].apiUrl}managerAccounts`,
      'GET',
      this.baseHeaders
    );

    const managerAdAccounts = adAccountsReq.data.managerAccounts;
    managerAdAccounts.forEach((m: any) => {
      m.linkedAccounts.forEach((account: any) => {
        // Amazon Ads reporting support only seller and vendor accounts (for example, type agency is not allowed)
        const accountType = account.accountType.toLowerCase();
        if (accountType === 'seller' || accountType === 'vendor') {
          const profileId = account.profileId;
          managedProfiles[profileId] = {
            id: account.profileId,
            name: account.accountName,
            type: accountType,
            marketplaceId: account.marketplaceId,
          };
        }
      });
    });
    return managedProfiles;
  }

  async profiles(): Promise<AmazonAdsSubAccount[]> {
    const managedProfiles = await this.getManagedProfiles();
    const profiles = await this.getProfiles();

    return Object.values({...managedProfiles, ...profiles}); // order matter, managedProfiles doesn't have info about the account currency and timezone
  }

  buildHeaders(config: any): Promise<any> {
    const headers: any = {
      'Amazon-Advertising-API-ClientId': this.account.token.clientId,
      'Amazon-Advertising-API-Scope': config.profile_id,
      Authorization: 'Bearer ' + this.account.token.access_token,
    };
    if (config.campaignType === 'sd') {
      return headers;
    }
    const singularType = config.type.slice(0, -1);
    const contentType =
      config.campaignType === 'sp'
        ? `application/vnd.sp${singularType}.v3+json`
        : `application/vnd.sb${singularType}resource.v4+json`;

    headers['Accept'] = contentType;
    headers['Content-Type'] = contentType;

    return headers;
  }

  async adGroupsAndCampaigns(config: AmazonAdsReportDataConfig, reportType: string) {
    // const headers: any = {
    //   'Amazon-Advertising-API-ClientId': this.account.token.clientId,
    //   'Amazon-Advertising-API-Scope': config.profile_id,
    //   Authorization: 'Bearer ' + this.account.token.access_token,
    // };

    let method,
      path,
      // contentType,
      otherParams = {};
    let body: Dictionary | null = {};
    const headers = this.buildHeaders(config);
    if (config.campaignType !== 'sd') {
      // https://advertising.amazon.com/API/docs/en-us/sponsored-products/3-0/openapi/prod#tag/Campaigns/operation/ListSponsoredProductsCampaigns
      if (config.page) {
        body.nextToken = config.page;
      }
      // body.includeExtendedDataFields = 'true';
      body.stateFilter = {
        include: ['ARCHIVED', 'PAUSED', 'ENABLED'],
      };

      // const singularType = config.type.slice(0, -1);
      // contentType = config.campaignType === 'sp' ?`application/vnd.sp${singularType}.v3+json` : `application/vnd.sbadgroupresource.v4+json`;
      // headers['Accept'] = contentType;
      // headers['Content-Type'] = contentType;
      const pathSp = `${amazonAdsRegions[this.account.token.region].apiUrl}${config.campaignType}/${config.type}/list`;
      const pathSb = `${amazonAdsRegions[this.account.token.region].apiUrl}${config.campaignType}/v4/${
        config.type
      }/list`;
      path = config.campaignType === 'sp' ? pathSp : pathSb;
      method = 'POST';
    } else {
      body = null;
      path = `${amazonAdsRegions[this.account.token.region].apiUrl}${config.campaignType}/${config.type}`;
      method = 'GET';
      otherParams = {
        count: 5000, // max 5000
        startIndex: config.page || 0,
      };
    }

    const req = await this.request(path, method, headers, body, otherParams);
    return new DataResponse(req.data, req.extras);
  }

  async generatePerformanceReports(body: any, campaignType: string, recordType: string, profile_id: string) {
    let path;
    if (campaignType === 'sp') {
      // https://advertising.amazon.com/API/docs/en-us/offline-report-prod-3p#/Asynchronous%20Reports/createAsyncReport
      path = `${amazonAdsRegions[this.account.token.region].apiUrl}reporting/reports`;
    } else {
      const version = campaignType === 'sd' ? '' : 'v2/';
      const type = campaignType === 'sb' ? 'hsa' : campaignType;
      // https://advertising.amazon.com/API/docs/en-us/reporting/v2/report-types
      path = `${amazonAdsRegions[this.account.token.region].apiUrl}${version}${type}/${recordType}/report`;
    }

    const req = await this.request(
      path,
      'POST',
      {
        ...this.baseHeaders,
        'Amazon-Advertising-API-Scope': profile_id,
        'Content-Type': 'application/json',
      },
      body
    );

    return new AsyncDataResponse(req.data.reportId);
  }

  async getReportStatus(reportId: string, config: AmazonAdsReportDataConfig) {
    const version: string = config.campaignType === 'sp' ? 'reporting' : 'v2';
    const req = await this.request(
      `${amazonAdsRegions[this.account.token.region].apiUrl}${version}/reports/${reportId}`,
      'GET',
      {
        ...this.baseHeaders,
        'Amazon-Advertising-API-Scope': config.profile_id,
      }
    );
    return req.data;
  }

  fixIds(txt: string) {
    // campaignId and adGroupId are numbers (javascript cant handle big integers, convert to string)
    return txt
      .replace(/"campaignId": ?(\d+)/g, '"campaignId":$1,"newCampaignId":"$1"')
      .replace(/"adGroupId": ?(\d+)/g, '"adGroupId":$1,"newAdGroupId":"$1"');
  }

  async downloadReport(reportStatus: any, config: AmazonAdsReportDataConfig) {
    let downloadUrl = reportStatus.url; // v3
    if (reportStatus.location) {
      // v2
      const res = await fetch(reportStatus.location, {
        headers: {
          'Amazon-Advertising-API-ClientId': this.account.token.clientId,
          'Amazon-Advertising-API-Scope': config.profile_id,
          Authorization: 'Bearer ' + this.account.token.access_token,
        },
        redirect: 'manual',
      });

      downloadUrl = res.headers.get('location');
    }
    const content = await new RemoteUnZipper(downloadUrl as string, 'gz').load();
    console.info('done downloading');
    const report = this.fixIds(content as string);

    return this.fieldsMapper.buildData(JSON.parse(report as string));
  }
}
