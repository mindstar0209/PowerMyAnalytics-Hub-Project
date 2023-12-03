import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CodedError} from '@pma-functions/shared/src/errors';
import {yearTime} from '@pma/shared/utils/date/date';
import * as httpErrors from 'http-errors';

const Mailchimp = require('mailchimp-api-v3');

interface MailchimpEntity {
  id: string;
  name: string;
}

interface MetadataSuccessResponse {
  dc: string;
  role: string;
  user_id: string;
  accountname: string;
  login?: {
    email?: string;
    avatar?: string;
  };
}

interface MetadataErrorResponse {
  error: string;
  error_description: string;
}

export class MailchimpAPIClient {
  client?: any;

  constructor(private accessToken: string) {}

  setDC(dc: string) {
    this.client = new Mailchimp(this.accessToken + '-' + dc);
    return this;
  }

  private async request(
    path: string,
    count: number | null = null,
    objectName?: string,
    offset = 0
  ): Promise<DataResponse> {
    let newPath = path;
    if (count) {
      newPath += newPath.includes('?') ? '&' : '?';
      newPath += 'count=' + count;
      if (offset) {
        newPath += '&offset=' + offset;
      }
    }

    console.info('Mailchimp Request', newPath);

    try {
      const data = await this.client.get({path: newPath});
      const extras = [];

      if (objectName && count && data[objectName].length === count) {
        extras.push(new PaginationComplexResponse(offset + count));
      }
      return new DataResponse(objectName ? data[objectName] : data, extras);
    } catch (e) {
      console.log(e);
      const errorText = `${e.title} - ${e.detail}`;
      // User Disabled, Permissions
      if (e.status === 401) {
        // TODO commented at 2020-09-06 , check tasker behavior || (e.status === 403 && e.title === 'User Disabled')) {
        throw new httpErrors.Unauthorized(errorText);
      }
      if (e.status === 403) {
        throw new httpErrors.Forbidden(errorText);
      }
      if (e.status === 404) {
        throw new httpErrors.NotFound(errorText);
      }
      throw e;
    }
  }

  private async requestSync(path: string, count: number | null = null, objectName?: string): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(path, count, objectName, pagination.page);
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }
    return data;
  }

  async metadata() {
    const res = await fetch('https://login.mailchimp.com/oauth2/metadata', {
      headers: {Authorization: 'OAuth ' + this.accessToken},
    });
    const metadata = (await res.json()) as MetadataSuccessResponse | MetadataErrorResponse;

    if ('error' in metadata) {
      if (metadata.error === 'invalid_token') {
        throw new httpErrors.Unauthorized(metadata.error_description);
      } else {
        throw new CodedError(res.status, metadata.error + ' - ' + metadata.error_description);
      }
    }

    this.setDC(metadata.dc);

    return metadata as MetadataSuccessResponse;
  }

  async me() {
    const root = await this.request('/');
    return root.data;
  }

  async lists(): Promise<MailchimpEntity[]> {
    const res = await this.requestSync('/lists?fields=lists.id,lists.name', 1000, 'lists');
    return res.map((l: any) => ({id: l.id, name: l.name}));
  }

  async campaigns(): Promise<MailchimpEntity[]> {
    const yearAgo = new Date(Date.now() - yearTime);
    const res = await this.requestSync(
      '/campaigns?fields=campaigns.id,campaigns.settings.title&since_send_time=' + yearAgo.toISOString(),
      1000,
      'campaigns'
    );

    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }

  async automations(): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(
      '/automations?fields=automations.id,automations.settings.title',
      1000,
      'automations'
    );

    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }
  async customerJourneys(): Promise<MailchimpEntity[]> {
    const res = await this.request(
      '/customer-journeys/journeys?fields=journeys.id,journeys.journey_name',
      1000,
      'journeys'
    );

    return res.data.map((c: any) => ({id: c.id, name: c.journey_name}));
  }

  async listsReport(page?: number) {
    return this.request(
      '/lists?exclude_fields=lists.modules,lists._links,_links,total_items',
      1000,
      'lists',
      page || 0
    );
  }

  async campaignsReport(page?: number) {
    return this.request(
      '/reports?exclude_fields=reports._links,reports.timeseries,_links,total_items',
      1000,
      'reports',
      page || 0
    );
  }

  async unsubscribesReport(campaignId: string, page?: number) {
    return this.request(
      `/reports/${campaignId}/unsubscribed?exclude_fields=unsubscribes._links`,
      1000,
      'unsubscribes',
      page || 0
    );
  }

  async automationsReport(page?: number) {
    return this.request(
      '/automations?exclude_fields=automations._links,_links,total_items',
      1000,
      'automations',
      page || 0
    );
  }

  async automationEmailsReport(automationId: string, page?: number) {
    return this.request(`/automations/${automationId}/emails?exclude_fields=emails._links`, 1000, 'emails', page || 0);
  }

  async customerJourneysReport(customerJourneyId: string, page?: number) {
    return this.request(
      `/customer-journeys/journeys/${customerJourneyId}/steps?exclude_fields=steps.action_details.email._links,steps.action_settings`,
      1000,
      'steps',
      page || 0
    );
  }

  async listGrowthReport(listId: string, page?: number) {
    return this.request(`/lists/${listId}/growth-history?exclude_fields=history._links`, 1000, 'history', page || 0);
  }

  async campaignsDimensionsReport(page?: number) {
    return this.request(
      '/campaigns?exclude_fields=campaigns.emails_sent,campaigns.recipients,campaigns.variate_settings,campaigns.rss_opts,campaigns.ab_split_opts,campaigns.social_card,campaigns.report_summary,campaigns._links,campaigns.delivery_status,_links,total_items',
      1000,
      'campaigns',
      page || 0
    );
  }

  async landingPagesReport(page?: number) {
    return this.request(
      '/reporting/landing-pages?exclude_fields=landing_pages._links,landing_pages.signup_tags,landing_pages.timeseries,total_items,_links',
      1000,
      'landing_pages',
      page || 0
    );
  }
}
