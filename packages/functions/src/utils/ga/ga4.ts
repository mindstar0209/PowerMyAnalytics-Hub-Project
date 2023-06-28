import * as ua from 'universal-analytics';
import {GoogleAnalyticsConfig} from './ga.config';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import fetch from 'node-fetch';
import 'firebase/analytics';
// import fetchToCurl from 'fetch-to-curl';

export class Analytics {
  static visitor(clientId: string | null, organizationId: string | null): any {
    const measurement_id = `G-3EJ6ZMHZSQ`; // Replace with your GA4 Measurement ID
    const api_secret = `xlk3sp4uTjGmJfrfjcTEag`; // Replace with your API Secret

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
        // console.log(
        //   fetchToCurl(
        //     `https://www.google-analytics.com/mp/collect?measurement_id=${measurement_id}&api_secret=${api_secret}`,

        //     {
        //       method: 'POST',
        //       headers: {
        //         'Content-Type': 'application/json',
        //       },
        //       body,
        //     }
        //   )
        // );
        return fetch(
          `https://www.google-analytics.com/mp/collect?measurement_id=${measurement_id}&api_secret=${api_secret}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body,
          }
        );
      } catch (err) {
        console.error('GA event error', err);
      }
    };
  }
  static event(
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
      cagetory: event.category,
      label: event.label ?? '',
      value: event.value,
      userId,
    };
    // If no document path in extraParams then set to home page.
    if (!('dp' in options)) {
      options.dp = '/';
    }

    const visitor = Analytics.visitor(clientId, organizationId);
    return visitor('event', options);
  }

  static pageView(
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
      dt: page.title,
      cd1: userId,
      cd2: organizationId,
      cd9: clientId,
    };
    console.info('Tracking GA page', options);

    const visitor = Analytics.visitor(clientId, organizationId);

    return visitor('paageview', options);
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

  static transaction(
    clientId: string | null,
    userId: string | null,
    organizationId: string | null,
    transaction: {order: ua.TransactionParams; item: ua.ItemParams}
  ) {
    const visitor = Analytics.visitor(clientId, organizationId);
    console.info('transaction order', transaction.order);
    console.info('transaction item', transaction.item);
    return visitor('transaction', {
      order: transaction.order,
      item: transaction.item,
    });
  }
}
