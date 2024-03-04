import {
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {admin} from '@pma-functions/core/src/firebase';
import {HubspotAccount, HubSpotCustomObject, HubSpotCustomProperty} from '../hubspot.account';

import {FirebaseDatabase} from '@firebase/database-types';
import {wait} from '@pma/shared/utils/wait/wait';
import {TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {
  canSplitDateRange,
  canSplitTime,
  equallySplitDateRange,
  equallySplitTime,
} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {HubspotPropertiesTypes, HubSpotReportDataConfig} from '../connectors/hubspot/constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import fetch from 'node-fetch';
import {createBody} from '../connectors/hubspot/reports/utils';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class HubspotAPIClient {
  apiUrl = 'https://api.hubapi.com/';

  static rtdb: FirebaseDatabase;

  ref: admin.database.Reference = HubspotAPIClient.rtdb.ref().child('requests').child('hubspot');

  constructor(private account: HubspotAccount) {}

  async me(accessToken: string) {
    // scopes and domain
    const access = await this.accessTokens(accessToken);

    // account data
    const ownerReq = await this.owners();
    const owner = ownerReq.find((e: any) => e.email === access.user.toLowerCase());

    // timezone and currency
    const me = await this.accountDetails();
    if (owner) {
      delete owner.portalId;

      return {
        id: String(access.hub_id),
        name: `${owner.firstName} ${owner.lastName} - ${access.hub_domain}`,
        email: owner.email,
        photoURL: null,
        domain: access.hub_domain,
        scopes: access.scopes,
        timezone: me.timeZone,
        currency: me.currency,
        ...owner,
      };
    }
    // Token belongs to someone else
    return {
      id: String(access.hub_id),
      name: `${access.user} - ${access.hub_domain}`,
      email: access.user,
      photoURL: null,
      domain: access.hub_domain,
      scopes: access.scopes,
      timezone: me.timeZone,
      currency: me.currency,
      ...access,
    };
  }

  private async accountDetails() {
    // https://legacydocs.hubspot.com/docs/methods/get-account-details
    const meReq = await this.request('integrations/v1/me');

    return meReq.data;
  }

  private async request(path: string, otherParams = {}, body = null, method = 'GET') {
    // https://developers.hubspot.com/docs/api/usage-details#rate-limits
    // each report might have a few nested requests, but we should limit only search request's
    if (path.endsWith('/search')) {
      let timeToWait;
      do {
        timeToWait = await this.APILockRetryTime(this.account.token.access_token);
        await wait(timeToWait);
      } while (timeToWait);
    }

    const url = `${this.apiUrl}${path}?${new URLSearchParams(otherParams)}`;
    const headers = {
      authorization: 'Bearer ' + this.account.token.access_token,
      'content-type': 'application/json',
    };
    const actualBody = body ? {body: JSON.stringify(body)} : {};
    // console.info('requesting HubSpot', url, token.access_token, type, otherParams, actualBody, method);
    console.info('requesting HubSpot');
    console.info(url);
    console.info(this.account.token.access_token);
    const res = await fetch(url, {...actualBody, headers, method});

    if (res.status === 414) {
      throw new UnrecoverableError('Request-URI Too Large'); // TODO find a solution
    }

    console.log('Status', res.status);

    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      console.error(e);
      console.log(text);
      throw new TryAgainSoonError('could not parse json, got html');
    }

    if ('status' in json && json.status === 'error') {
      console.error(json);
      if (
        json.message.indexOf('does not have proper permissions!') > -1 ||
        json.message.indexOf('Insufficient scopes') > -1
      ) {
        throw new UnrecoverableError("Your account's hubspot plan doesn't have access to this report");
      }
      if (json.message.indexOf('You have reached your secondly limit.') > -1) {
        throw new TryAgainSoonError('Search endpoints secondly limit');
      }

      throw new Error(json.message);
    }
    const extras = [];
    if (json.offset < json.total) {
      extras.push(new PaginationComplexResponse({offset: json.offset}));
    }

    return new DataResponse(json, extras);
  }

  // split date range - search CRM 10,000 entities limit per request
  private splitDateRange(json: any, body: any) {
    console.log('total entities before split', json.total);
    const dateRange = {
      start: new Date((body as any).filterGroups[0].filters[0].value),
      end: new Date((body as any).filterGroups[0].filters[1].value),
      exclusive: true,
    };

    if (dateRange.start && dateRange.end && canSplitDateRange(dateRange)) {
      const dateRanges = equallySplitDateRange(dateRange);

      console.info('Data limit reached. Splitting request by date', dateRanges);

      return new DataResponse(
        [],
        dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
      );
    } else {
      if (canSplitTime(dateRange)) {
        const dateRanges = equallySplitTime(dateRange);

        console.info('Data limit reached. Splitting request by time', dateRanges);

        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end))
        );
      }
      throw new Error('Investigate. Split by days or time is not enough...');
    }
  }

  async searchByType(type: string, config: HubSpotReportDataConfig, dateRange: DateRange, properties: any) {
    const body: any = createBody(config, dateRange, properties);
    const req = await this.request(`crm/v3/objects/${type}/search`, {}, body, 'POST');
    // pagination
    if (req.data.paging) {
      return this.paginationData(req.data);
    }

    return req;
  }

  async customObject(customObjectId: string, config: HubSpotReportDataConfig, dateRange: DateRange, properties: any) {
    const body: any = createBody(config, dateRange, properties, 'hs_createdate');

    // https://developers.hubspot.com/docs/api/crm/search
    const req = await this.request(`crm/v3/objects/${customObjectId}/search`, {}, body, 'POST');

    //split date range - search CRM 10,000 entities limit per request
    if (req.data.total > 10000) {
      return this.splitDateRange(req.data, body);
    }

    // pagination CRM
    if (req.data.paging) {
      return this.paginationCRM(req.data);
    }

    return new DataResponse(req.data.results);
  }

  private paginationData(json: any): DataResponse {
    return new DataResponse(json, [new PaginationComplexResponse(json.paging.next.after)]);
  }

  private paginationCRM(json: any): DataResponse {
    return new DataResponse(json.results, [new PaginationComplexResponse(json.paging.next.after)]);
  }

  async associations(body: any) {
    // https://developers.hubspot.com/docs/api/crm/associations/v3
    return await this.request('crm/v3/associations/line_items/deals/batch/read', {}, body, 'POST');
  }

  async companies(properties: any, page: any) {
    // https://developers.hubspot.com/docs/api/crm/companies
    const req = await this.request('crm/v3/objects/companies', {
      properties: properties,
      limit: 100,
      after: page || 0,
    });

    const json = req.data;

    // pagination CRM
    if (json.paging) {
      return new DataResponse(json, [new PaginationComplexResponse(json.paging.next.after)]);
    }

    return req;
  }

  async emailStatistics(page: any) {
    // https://legacydocs.hubspot.com/docs/methods/cms_email/get-all-marketing-email-statistics
    const req = await this.request('marketing-emails/v1/emails/with-statistics', {
      limit: 300,
      ...page,
    });

    const json = req.data;

    if (json.offset + json.limit < json.total) {
      req.extras.push(new PaginationComplexResponse({offset: json.offset + json.limit}));
    }

    return req;
  }

  async formsTotal(start: string, end: string, page: any) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-by-object
    const req = await this.request('analytics/v2/reports/forms/total', {
      start,
      end,
      ...page,
    });

    const extras = [];
    if (req.data.offset < req.data.total) {
      extras.push(new PaginationComplexResponse({offset: req.data.offset}));
    }

    return new DataResponse(req.data, extras);
  }

  async formsDaily(start: string, end: string) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-by-object
    return await this.request('analytics/v2/reports/forms/summarize/daily', {
      start,
      end,
    });
  }

  async geo() {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
    const req = await this.request('analytics/v2/reports/geolocation/total');

    return req.data.breakdowns;
  }

  async landingPages(start: string, end: string) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-by-object
    const req = await this.request('analytics/v2/reports/landing-pages/total', {
      start,
      end,
    });

    return req.data.breakdowns;
  }

  async landingPagesDimensions(page: any) {
    // https://legacydocs.hubspot.com/docs/methods/pages/get_pages
    const req = await this.request('content/api/v2/pages', {
      limit: 1000,
      ...page,
    });

    const json = req.data;

    if (json.offset + json.limit < json.total) {
      req.extras.push(new PaginationComplexResponse({offset: json.offset + json.limit}));
    }
    return req;
  }

  async formsDimensions() {
    // https://legacydocs.hubspot.com/docs/methods/forms/v2/get_forms
    return await this.request('forms/v2/forms', {formTypes: 'ALL'});
  }

  async formReq(formId: string) {
    // https://legacydocs.hubspot.com/docs/methods/forms/v2/get_form
    const req = await this.request(`forms/v2/forms/${formId}`, 'form');

    return req.data;
  }

  async contacts(properties: any, page: any) {
    // https://developers.hubspot.com/docs/api/crm/contacts
    const req = await this.request('crm/v3/objects/contacts', {
      properties: properties,
      limit: 100,
      ...page,
    });

    const json = req.data;

    // pagination CRM
    if (json.paging) {
      return new DataResponse(json, [new PaginationComplexResponse(json.paging.next.after)]);
    }

    return req;
  }

  async pagesTotal(start: string, end: string) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-by-object
    const req = await this.request('analytics/v2/reports/pages/total', {
      start,
      end,
    });

    return new DataResponse(req.data.breakdowns);
  }

  async contactLists(page: any) {
    // https://legacydocs.hubspot.com/docs/methods/lists/get_lists
    const res = await this.request('contacts/v1/lists', {
      count: 250,
      ...page,
    });

    const json = res.data;
    // pagination
    if ('has-more' in json && json['has-more'] === true) {
      res.extras.push(new PaginationComplexResponse({offset: json.offset}));
    }

    return res;
  }

  async utm(type: string, start: string, end: string) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
    const req = await this.request(`analytics/v2/reports/utm-${type}s/total`, {start, end});

    return req.data.breakdowns;
  }

  async posts() {
    // https://legacydocs.hubspot.com/docs/methods/social_media/get_broadcasts
    const req = await this.request('broadcast/v1/broadcasts');

    return req.data;
  }

  async sources(start: string, end: string) {
    // https://legacydocs.hubspot.com/docs/methods/analytics/get-analytics-data-breakdowns
    const req = await this.request('analytics/v2/reports/sources/daily', {
      start,
      end,
    });

    return req.data;
  }

  async owners() {
    // https://legacydocs.hubspot.com/docs/methods/owners/get_owners
    const req = await this.request('owners/v2/owners');

    return req.data;
  }

  async accessTokens(accessToken: string) {
    // https://legacydocs.hubspot.com/docs/methods/oauth2/get-access-token-information
    const req = await this.request(`oauth/v1/access-tokens/${accessToken}`, 'access token data');

    return req.data;
  }

  async properties(type: string): Promise<{default: any[]; custom: any[]}> {
    const version = HubspotPropertiesTypes[type];
    // get all contact/deal/ticket properties, include custom hubspot properties (account uniques)
    const req = await this.request(`properties/${version}/${type}/properties`, type);
    const properties = req.data;

    return {
      default: properties.filter((p: any) => p.hubspotDefined),
      custom: properties.filter((p: any) => !p.hubspotDefined),
    };
  }

  // get all contact persona (for resolving 'hubspot_owner_id' in deals report)
  async contactPersona(): Promise<Dictionary> {
    const res = await this.properties('contacts');
    const contactPersona: Dictionary = {};
    res.default
      .find(p => p.name === 'hs_persona')
      .options.forEach((option: any) => {
        contactPersona[option.value] = option.description;
      });

    return contactPersona;
  }

  // get all deal owners (for resolving 'hubspot_owner_id' in deals report)
  async dealOwners(): Promise<Dictionary> {
    // https://legacydocs.hubspot.com/docs/methods/owners/get_owners
    const req = await this.request('owners/v2/owners');
    const owners = req.data;

    const dealOwners: Dictionary = {};
    owners.forEach((owner: any) => {
      if (owner.firstName === '' && owner.lastName === '') {
        // name is sometimes blank
        dealOwners[owner.ownerId] = owner.email || null;
      } else {
        dealOwners[owner.ownerId] = owner.firstName + ' ' + owner.lastName;
        if (owner.firstName === '') {
          dealOwners[owner.ownerId] = owner.lastName;
        }
        if (owner.lastName === '') {
          dealOwners[owner.ownerId] = owner.firstName;
        }
      }
    });

    return dealOwners;
  }

  // get all customised deal stages (for resolving 'dealstage' id in deals report)
  // get all customised ticket stages (for resolving 'hs_pipeline' and 'hs_pipeline_stage' id in deals report)
  async pipelineStages(type: string): Promise<Dictionary> {
    //https://legacydocs.hubspot.com/docs/methods/pipelines/get_pipelines_for_object_type
    const req = await this.request(`crm-pipelines/v1/pipelines/${type}`);
    const pipelines = req.data.results;

    const stages: Dictionary = {};
    pipelines.forEach((pipeline: any) => {
      const pipelineId = pipeline.pipelineId;
      stages[pipelineId] = {label: pipeline.label, stages: {}};
      pipeline.stages.forEach((stage: any) => {
        stages[pipelineId].stages[stage.stageId] = stage.label;
      });
    });

    return stages;
  }

  // https://developers.hubspot.com/docs/api/crm/crm-custom-objects
  async accountCustomObjects(account: HubspotAccount): Promise<Dictionary<HubSpotCustomObject>> {
    if (!account.scopes.find((s: any) => s === 'crm.objects.custom.read')) {
      return {};
    }

    const req = await this.request('crm/v3/schemas');
    const res = (req.data as any).results;

    const customObjects: Dictionary = {};
    res.map((t: any) => {
      const tableId = `custom_obj_${t.name}`;
      customObjects[tableId] = {};

      customObjects[tableId].id = t.fullyQualifiedName;
      customObjects[tableId].name = t.labels.plural;
      customObjects[tableId].searchableProperties = t.searchableProperties;
      customObjects[tableId].properties = t.properties.map((p: any) => this.getPropertyRequiredFields(p));
    });

    return customObjects;
  }

  // https://legacydocs.hubspot.com/docs/methods/contacts/get_contact_property
  async contactStages(): Promise<Dictionary> {
    const contactLifecycleStages = await this.request('properties/v1/contacts/properties/named/lifecyclestage');
    return (contactLifecycleStages.data as any).options.reduce((acc: any, curr: any) => {
      acc[curr.value] = curr.label;
      return acc;
    }, {});
  }

  private getPropertyRequiredFields(p: any): HubSpotCustomProperty {
    return {
      name: p.name,
      label: p.label,
      description: p.description,
      type: p.type,
    };
  }

  async APILockRetryTime(accessToken: string): Promise<number> {
    return new Promise<number>(async (resolve, reject) => {
      await this.ref.child(accessToken).transaction(lock => {
        const currentSec = Math.floor(Date.now() / 1000);
        if (lock) {
          if (currentSec === lock.sec) {
            if (lock.count < 4) {
              return {sec: lock.sec, count: ++lock.count};
            } else {
              resolve(1000 - (Date.now() % 1000)); // wait the rest of the second
              return; // Abort transaction
            }
          }
        }
        return {sec: currentSec, count: 1};
      });
      resolve(0);
    });
  }

  id(account: HubspotAccount) {
    return `hubspot-${account.id}`;
  }
}
