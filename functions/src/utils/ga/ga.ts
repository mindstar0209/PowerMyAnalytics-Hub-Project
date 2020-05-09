import * as ua from 'universal-analytics'
import {GoogleAnalyticsConfig} from './ga.config';
import {Dictionary} from "../../../../shared/interfaces/dictionary.interface";

export class Analytics {
  static visitor(userId: string | null, organizationId: string | null, extraParams?: Dictionary<string>): ua.Visitor {
    const uid = userId || '';
    const visitor = ua(GoogleAnalyticsConfig.accountId, uid, { // TODO use the same ga id as the client
      https: true,
      uid
    });
    visitor.set('cd1', userId);
    visitor.set('cd2', organizationId);

    if(extraParams){
      Object.keys(extraParams).forEach(
        key => visitor.set(key,extraParams.key)
      )
    }
    return visitor;
  }

  static event(userId: string | null, organizationId: string, event: { action: string, category: string, label?: string, value?: number }, extraParams?: Dictionary<string>) {
    console.info('Tracking GA event', userId, organizationId, event);

    const visitor = Analytics.visitor(userId, organizationId, extraParams);

    return new Promise((resolve, reject) => {
      try {
        visitor.event(event.category, event.action, event.label || '', event.value || '', (err) => {
          if (err) {
            throw err;
          } else {
            resolve()
          }
        });
      } catch (err) {
        console.error('GA event error', err);
        resolve(); // Continue without error...
      }
    });
  }


  static pageView(userId: string | null, organizationId: string | null, page: { path: string, title: string }, extraParams?: Dictionary<string>) {
    console.info('Tracking GA page', userId, organizationId, page);

    const visitor = Analytics.visitor(userId, organizationId, extraParams);

    return new Promise((resolve, reject) => {
      try {
        visitor.pageview( page.path, 'https://hub.powermyanalytics.com/', page.title, (err) => {
          if (err) {
            throw err;
          } else {
            resolve()
          }
        });
      } catch (err) {
        console.error('GA pageView error', err);
        resolve(); // Continue without error...
      }
    });
  }


  static error(userId: string, organizationId: string, category: string, message: string, fatal: boolean = true) {
    console.info('Tracking GA error', userId, organizationId, message, fatal);

    const visitor = Analytics.visitor(userId, organizationId);

    return Promise.all([
      Analytics.event(userId, organizationId, {
        category: 'exceptions',
        action: category,
        label: message,
        value: Number(fatal)
      }),
      new Promise((resolve, reject) => {
        try {
          visitor.exception(category + ': ' + message, fatal, (err) => {
            if (err) {
              throw err;
            } else {
              resolve()
            }
          });
        } catch (err) {
          console.error('GA exception error', err);
          resolve(); // Continue without error...
        }
      })
    ]);
  }
}
