import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {ListSubscriptionActivities, ListSubscriptionZohoRequests} from '@store/organizations/organizations.actions';
import {ZohoSubscriptionActivity} from '@pma/shared/interfaces/zoho-subscriptions.interface';
import {MatTableDataSource} from '@angular/material/table';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {getDateConvertTimezone} from '../../../../../app/shared/utils/timezone';

interface HistoryItem {
  date: string;
  source: string;
  description: string;
  context: string;
}

@Component({
  selector: 'app-billing-activities',
  templateUrl: './billing-activities.component.html',
  styleUrls: ['./billing-activities.component.scss'],
})
export class BillingActivitiesComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.organizations.zohoActivities) zohoActivities$: Observable<ZohoSubscriptionActivity[]>;
  @Select(state => state.organizations.zohoRequests) zohoRequests$: Observable<any[]>;

  organizationId: string;

  isLoading = true;
  history: HistoryItem[] = [];
  dataSource: MatTableDataSource<HistoryItem>;
  displayedColumns: string[] = ['date', 'source', 'description', 'context'];

  constructor(private store: Store) {
    super();
  }

  ngOnInit() {
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.isLoading = true;
          this.store.dispatch([
            new ListSubscriptionActivities(this.organizationId),
            new ListSubscriptionZohoRequests(this.organizationId),
          ]);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    combineLatest([this.zohoActivities$, this.zohoRequests$])
      .pipe(
        filter(([zohoActivities, zohoRequests]) => Boolean(zohoActivities && zohoRequests)),
        distinctUntilChanged(),
        tap(([zohoActivities, zohoRequests]: [ZohoSubscriptionActivity[], any[]]) => {
          // Create subscription history by conbining Zoho activites and Zoho requests
          this.history = [];
          // console.log('Activities:', zohoActivities);
          // console.log('Requests:', zohoRequests);

          // Prepare Zoho activites
          zohoActivities.forEach(activity => {
            // Translate activity source
            let source = activity.commented_by;

            if (source === 'Amit') {
              source = 'PMA';
            }

            if (source === 'Zoho Subscriptions') {
              source = 'Zoho Automation';
            }

            // Convert Zoho activity date ('03/10/2022 05:42 AM') to format that Moment can parse, then convert from EST to UTC for consistency with Zoho request date ('2022-03-10T10:42:00.000Z')
            const activityDate = new Date(activity.activity_time_formatted);
            let activityDateString = this.formatDate(activityDate);
            activityDateString = getDateConvertTimezone(activityDateString, 'America/New_York', 'UTC').replace(
              '00Z',
              '00.000Z'
            );
            // console.log('Activity date:', activity.activity_time_formatted, activityDateString);

            const historyItem = {
              date: activityDateString,
              description: activity.description,
              source,
              context: '',
            } as HistoryItem;

            this.history.push(historyItem);
          });

          // Prepare Zoho requests
          const keyPmaContext = 'pmaContext';
          const keyPmaContextSource = 'source';
          const keyPmaContextAction = 'action';
          zohoRequests.forEach(request => {
            // Extract info from request payload
            const payload = JSON.parse(request.payload);

            // Include request if it has a PMA context
            if (keyPmaContext in payload) {
              const pmaContext = payload[keyPmaContext];

              if (keyPmaContextAction in pmaContext && keyPmaContextSource in pmaContext) {
                // Get additional context
                let context = '';
                Object.keys(pmaContext).forEach(key => {
                  if (
                    typeof pmaContext[key] === 'string' &&
                    key !== keyPmaContextSource &&
                    key !== keyPmaContextAction
                  ) {
                    const info = key + ' = ' + pmaContext[key] + '\n';
                    context = context + info;
                  }
                });

                // Subtract 1 minute from Zoho request date to be consistent with Zoho activity logs
                const requestDate = new Date(request.date);
                requestDate.setMinutes(requestDate.getMinutes() - 1);

                const historyItem = {
                  date: requestDate.toISOString(),
                  description: pmaContext[keyPmaContextAction],
                  source: pmaContext[keyPmaContextSource],
                  context,
                } as HistoryItem;

                this.history.push(historyItem);
              }
            }
          });

          // Filter Zoho activity webhooks and other useless Zoho activities
          this.history = this.history.filter(a => a.description.indexOf('Webhook') === -1);
          this.history = this.history.filter(
            a => a.description.indexOf('Subscription updated without any line-item changes') === -1
          );

          // Sort combined history on date string
          this.history.sort((a, b) => (a.date > b.date ? -1 : 1));

          // History is loaded
          this.isLoading = false;
          this.dataSource = new MatTableDataSource(this.history);
          // console.log('History:', this.history);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  formatDate(date: Date) {
    // Format date like: "2022-06-05 17:42:00"

    let day = String(date.getDate());
    day = day.length === 1 ? '0' + day : day;

    let month = String(date.getMonth() + 1);
    month = month.length === 1 ? '0' + month : month;

    let hour = String(date.getHours());
    hour = hour.length === 1 ? '0' + hour : hour;

    let minute = String(date.getMinutes());
    minute = minute.length === 1 ? '0' + minute : minute;

    const dateString = [date.getFullYear(), month, day].join('-') + ' ' + [hour, minute, '00'].join(':');
    return dateString;
  }
}
