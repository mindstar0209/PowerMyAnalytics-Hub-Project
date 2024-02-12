import * as ua from 'universal-analytics';
import {GoogleAnalyticsConfig} from './ga.config';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Analytics as ga4} from './ga4';
export class Analytics {
  static visitor(clientId: string | null, organizationId: string | null): ua.Visitor {
    const uid = organizationId || '';
    const cid = clientId || undefined;
    const params: ua.VisitorOptions = {...GoogleAnalyticsConfig.visitorOptions, uid, cid};
    return ua(params);
  }

  static event(
    clientId: string | null,
    userId: string | null,
    organizationId: string,
    event: {action: string; category: string; label?: string; value?: number},
    extraParams?: Dictionary<string>
  ) {
    ga4.event(clientId, userId, organizationId, event, extraParams);
    const options: ua.EventParams = {
      ...GoogleAnalyticsConfig.hitOptions,
      ...extraParams,
      cd1: userId,
      cd2: organizationId,
      cd9: clientId,
    };
    // If no document path in extraParams then set to home page.
    if (!('dp' in options)) {
      options.dp = '/';
    }

    const visitor = Analytics.visitor(clientId, organizationId);

    return new Promise<void>(resolve => {
      try {
        visitor.event(event.category, event.action, event.label || '', event.value || '', options, err => {
          if (err) {
            throw err;
          } else {
            resolve();
          }
        });
      } catch (err) {
        console.error('GA event error', err);
        resolve(); // Continue without error...
      }
    });
  }

  static pageView(
    clientId: string | null,
    userId: string | null,
    organizationId: string | null,
    page: {path: string; title: string},
    extraParams?: Dictionary<string>
  ) {
    ga4.pageView(clientId, userId, organizationId, page, extraParams);

    const options: ua.PageviewParams = {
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

    return new Promise<void>(resolve => {
      try {
        visitor.pageview(options, err => {
          if (err) {
            throw err;
          } else {
            resolve();
          }
        });
      } catch (err) {
        console.error('GA pageView error', err);
        resolve(); // Continue without error...
      }
    });
  }

  static error(
    clientId: string | null,
    userId: string,
    organizationId: string,
    category: string,
    message: string,
    fatal = true
  ) {
    ga4.error(clientId, userId, organizationId, category, message, fatal);
    console.info('Tracking GA error', userId, organizationId, message, fatal);

    const visitor = Analytics.visitor(clientId, organizationId);

    return Promise.all([
      Analytics.event(clientId, userId, organizationId, {
        category: 'exceptions',
        action: category,
        label: message,
        value: Number(fatal),
      }),
      new Promise<void>(resolve => {
        try {
          visitor.exception(category + ': ' + message, fatal, err => {
            if (err) {
              throw err;
            } else {
              resolve();
            }
          });
        } catch (err) {
          console.error('GA exception error', err);
          resolve(); // Continue without error...
        }
      }),
    ]);
  }

  static transaction(
    clientId: string | null,
    userId: string | null,
    organizationId: string | null,
    transaction: {order: ua.TransactionParams; item: ua.ItemParams}
  ) {
    ga4.transaction(clientId, userId, organizationId, transaction);
    //  const visitor2 = Analytics.visitor(clientId, organizationId);
    console.info('transaction order', transaction.order);
    console.info('transaction item', transaction.item);
    // return new Promise<void>(resolve => {
    //   try {
    //     visitor.transaction(transaction.order, err => {
    //       if (err) {
    //         throw err;
    //       } else {
    //         visitor.item(transaction.item).send();
    //         resolve();
    //       }
    //     });
    //   } catch (err) {
    //     console.error('GA transaction error', err);
    //     resolve(); // Continue without error...
    //   }
    // });
  }
}
