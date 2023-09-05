import nodeFetch from 'node-fetch';
import {
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {admin} from '@pma-functions/core/src/firebase';
import {HubspotAccount, HubSpotCustomObject, HubSpotCustomProperty} from '../hubspot.account';

import {FirebaseDatabase} from '@firebase/database-types';
import {wait} from '@pma/shared/utils/wait/wait';
import {AuthorizationError, TryAgainSoonError, UnrecoverableError} from '@pma-functions/shared/src/errors';
import {
  canSplitDateRange,
  canSplitTime,
  equallySplitDateRange,
  equallySplitTime,
} from '@pma-functions/shared/src/split-date-range/split-date-range';

import {HubspotPropertiesTypes} from '../connectors/hubspot/constants';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class HubspotAPIClient {
  constructor(private account: HubspotAccount, private fetch: any = nodeFetch) {}

  apiUrl = 'https://api.hubapi.com/';
  static rtdb: FirebaseDatabase;
  ref: admin.database.Reference = admin.database().ref().child('requests').child('hubspot');

  private async request(path: string, type: string, otherParams = {}, body = null, method = 'GET') {
    if (type.startsWith('custom_obj_')) {
      // lock, 4 requests per second per authentication token.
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
    const res = await this.fetch(url, Object.assign(Object.assign({headers}, actualBody), {method}));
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
        throw new AuthorizationError("Your account's hubspot plan doesn't have access to this report");
      }
      if (json.message.indexOf('You have reached your secondly limit.') > -1) {
        throw new TryAgainSoonError('Search endpoints secondly limit');
      }
      throw new Error(json.message);
    }
    // split date range - search CRM 10,000 entities limit per request
    if ((['deals', 'tickets', 'line_items'].includes(type) || type.startsWith('custom_obj_')) && json.total > 10000) {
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
    // pagination
    const extras = [];
    switch (type) {
      case 'lists':
        if ('has-more' in json && json['has-more'] === true) {
          extras.push(new PaginationComplexResponse({offset: json.offset}));
        }
        break;
      case 'emails':
      case 'landing_pages_dimensions':
        if (json.offset + json.limit < json.total) {
          extras.push(new PaginationComplexResponse({offset: json.offset + json.limit}));
        }
        break;
    }
    // pagination CRM
    if (
      (['contacts', 'companies', 'deals', 'tickets', 'line_items'].includes(type) || type.startsWith('custom_obj_')) &&
      json.paging
    ) {
      extras.push(new PaginationComplexResponse(json.paging.next.after));
    }
    return new DataResponse(json, extras);
  }

  async getCustomObjects(customObjectId: string, type: string, body: any) {
    return await this.request(`crm/v3/objects/${customObjectId}/search`, type, {}, body, 'POST');
  }

  async getCompaines(properties: any, page: any) {
    const req = await this.request('crm/v3/objects/companies', 'companies', {
      properties: properties,
      limit: 100,
      after: page || 0,
    });
    return new DataResponse(req.data.results);
  }

  async me() {
    return await this.request('integrations/v1/me', 'me');
  }

  async owners() {
    return await this.request('owners/v2/owners', 'owners');
  }

  async accessTokensRequest(accessToken: string) {
    return await this.request(`oauth/v1/access-tokens/${accessToken}`, 'access token data');
  }

  async properties(type: string, version: string): Promise<{default: any[]; custom: any[]}> {
    const req = await this.request(`properties/${version}/${type}/properties`, type);
    const properties = req.data;

    return {
      default: properties.filter((p: any) => p.hubspotDefined),
      custom: properties.filter((p: any) => !p.hubspotDefined),
    };
  }

  // get all contact persona (for resolving 'hubspot_owner_id' in deals report)
  async contactPersona(): Promise<Dictionary> {
    const res = await this.properties('contacts', HubspotPropertiesTypes['contacts'] as string);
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
    const req = await this.request('owners/v2/owners', 'dealOwners');
    const owners = req.data;

    const dealOwners: Dictionary = {};
    owners.forEach((owner: any) => {
      if (!owner.firstName && !owner.lastName) {
        dealOwners[owner.ownerId] = owner.email || null;
      } else {
        dealOwners[owner.ownerId] = owner.firstName || owner.lastName;
      }
    });

    return dealOwners;
  }

  // get all customised deal stages (for resolving 'dealstage' id in deals report)
  // get all customised ticket stages (for resolving 'hs_pipeline' and 'hs_pipeline_stage' id in deals report)
  async pipelineStages(type: string): Promise<Dictionary> {
    const req = await this.request(`crm-pipelines/v1/pipelines/${type}`, `${type}Stages`);
    const pipelines = (req.data as any).results;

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
  async customObjects(account: HubspotAccount): Promise<Dictionary<HubSpotCustomObject>> {
    if (!account.scopes.find((s: any) => s === 'crm.objects.custom.read')) {
      return {};
    }

    const req = await this.request('crm/v3/schemas', 'custom');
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

  getPropertyRequiredFields(p: any): HubSpotCustomProperty {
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
