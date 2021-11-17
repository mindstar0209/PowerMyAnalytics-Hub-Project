import {Injectable} from '@angular/core';
import {environment} from '../../environments/environment';

declare var dataLayer; 

@Injectable({
  providedIn: 'root'
})
export class TrackingService {
  trackers: any = null;

  constructor() {
  }

  setTrackers(organizationId: string, tracking: any) {
    // Push trackers into GA dataLayer one time for the organization
    
    this.trackers = {
      'hub_organization_id': organizationId,
      'hub_subscription_id': tracking.subscriptionId,
      'hub_trackers': {
          'latestClientId': tracking.latestClientId,
          'initialClientId': tracking.initialClientId
      }
    };
  }

  log(event: string, connector: string) {
    let eventGa = '';

    if (event.match(/^report/)) {
      eventGa = 'addon_' + event; // ['addon_report_added', 'addon_report_updated']
    }
    else {
      eventGa = 'addon_selected_' + event; // funnel of 'report-creation' steps [account, config, dates, fields, options]
    }

    // Log event only if trackers have been set (when selecting an organization)
    
    if (this.trackers && environment.production) {
      console.log('Tracking log:', event, eventGa, connector, this.trackers);

      if (event == 'organization') {
        dataLayer.push({
          ...this.trackers,
          event: eventGa,
          'provider_type': connector
        });
      }
      else {
        dataLayer.push({
          event: eventGa,
          'provider_type': connector
        });
      }
    }
  }
}
