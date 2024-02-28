import fetch from 'node-fetch';
import {GoogleAnalyticsConfig} from './ga.config';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';

type VisitFunc = (name: string, params: Dictionary<any>) => Promise<any>;
type ItemParams = {
  item_id: string;
  item_name: string;
  item_category?: string;
  affiliation?: string;
  coupon?: string;
  discount?: number;
  index?: number;
  item_brand?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
  [string: string]: string | number | undefined;
};

type PurchaseParams = {
  transaction_id: string;
  currency: string;
  value: number;
  coupon?: string;
  shipping?: number;
  tax?: number;
  items?: ItemParams[];
  [string: string]: string | number | ItemParams[] | undefined;
};

export class Analytics {
  static visitor(clientId: string | null, organizationId: string | null): VisitFunc {
    const measurement_id = `G-3EJ6ZMHZSQ`;
    const api_secret = `xlk3sp4uTjGmJfrfjcTEag`;

    return async (name: string, params: any): Promise<any> => {
      try {
        const fetchParams = {
          organizationId: organizationId ?? '',
          clientId: clientId ?? '',
          ...params,
        };
        for (const prop in fetchParams) {
          if (!fetchParams[prop]) {
            delete fetchParams[prop];
          }
        }
        const body = JSON.stringify({
          client_id: clientId ?? 'none',
          events: [
            {
              name,
              params: fetchParams,
            },
          ],
        });
        return fetch(
          `https://www.google-analytics.com/mp/collect?measurement_id=${measurement_id}&api_secret=${api_secret}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body,
          }
        ).catch(err => {
          console.error('GA event error', err);
        });
      } catch (err) {
        console.error('GA event error', err);
      }
    };
  }

  static async event(
    clientId: string | null,
    userId: string | null,
    organizationId: string,
    event: {action: string; category: string; label?: string; value?: number},
    extraParams?: Dictionary<string>
  ) {
    const options: any = {
      ...GoogleAnalyticsConfig.hitOptions,
      ...extraParams,
      action: event.action,
      category: event.category,
      label: event.label ?? '',
      value: event.value ?? 0,
      userId,
      cd1: userId,
      cd2: organizationId,
      cd9: clientId,
    };
    // If no document path in extraParams then set to home page.
    if (!('dp' in options)) {
      options.dp = '/';
    }

    const visitor = Analytics.visitor(clientId, organizationId);
    return visitor('event', options);
  }

  static async pageView(
    clientId: string | null,
    userId: string | null,
    organizationId: string | null,
    page: {path: string; title: string},
    extraParams?: Dictionary<string>
  ) {
    const options = {
      ...GoogleAnalyticsConfig.hitOptions,
      ...extraParams,
      dp: page.path,
      page_location: page.path,
      page_title: page.title ?? '',
      dt: page.title ?? '',
      cd1: userId ?? '',
      cd2: organizationId ?? '',
      cd9: clientId ?? '',
    };
    console.info('Tracking GA page', options);

    const visitor = Analytics.visitor(clientId, organizationId);

    return visitor('pageview', options);
  }

  static error(
    clientId: string | null,
    userId: string,
    organizationId: string,
    category: string,
    message: string,
    fatal = true
  ) {
    console.info('Tracking GA error', userId, organizationId, message, fatal);

    const visitor = Analytics.visitor(clientId, organizationId);
    return visitor('exception', {
      message: category + ': ' + message,
      fatal,
    });
  }

  static async purchase(clientId: string | null, organizationId: string | null, purchaseParams: PurchaseParams) {
    const visitor = Analytics.visitor(clientId, organizationId);
    return visitor('purchase', purchaseParams);
  }
}
