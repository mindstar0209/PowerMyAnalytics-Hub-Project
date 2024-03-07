import {Component, OnDestroy, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable, forkJoin} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {dayTime} from '@pma/shared/utils/date/date';
import {BaseComponent} from '@shared/components/base/base.component';
import {StopSyncTemplateStatuses, SyncTemplateStatuses} from '@store/connectors/connectors.actions';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {EntityLogModel} from '@pma/shared/types/logs';
import {filter, map, takeUntil, tap} from 'rxjs/operators';
import {UserModel} from '@pma/shared/types/user';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ProgressComponent} from 'src/app/components/progress/progress.component';

@Component({
  selector: 'app-downtime-status',
  templateUrl: './downtime-status.component.html',
  styleUrls: ['./downtime-status.component.scss'],
})
export class DowntimeStatusComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  days = new Array(7)
    .fill(Date.now())
    .map((d, i) => new Date(d - i * dayTime).getDate())
    .reverse();
  logBuckets: Dictionary<EntityLogModel[]> = {};

  isAdmin = false;

  connectorsOutage: Dictionary<boolean> = {}; // Key is the connection and value is whether the connector outage is caused by PMA
  connectorsOmit = [
    'google_bigquery',
    'google_campaign_manager',
    'google_cloud_spanner',
    'google_cloud_sql',
    'google_display_and_video_360',
    'google_extract_data',
    'google_file_upload',
    'google_ad_manager',
    'google_cloud_storage',
    'google_sheets',
    'google_storage',
    'google_storage_postgre',
    'google_search_ads_360',
    'sql',
  ];

  constructor(private store: Store, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });

    setTimeout(() => {
      if (this.loaderDialog) {
        this.loaderDialog.close();
      }
    }, 5000);

    this.store.dispatch(new SyncTemplateStatuses());

    const connectorsLoaded$ = this.connectorsState$.pipe(
      filter(state => Boolean(state.historicStatuses)),
      tap(({historicStatuses, templateStatus, collection}) => {
        this.logBuckets = {};
        collection.forEach(c => (this.logBuckets[c.type] = []));

        historicStatuses.forEach(log => {
          if (log.params.connector in this.logBuckets) {
            this.logBuckets[log.params.connector].push(log);
          }
        });

        Object.keys(this.logBuckets).forEach(k => {
          this.logBuckets[k] = this.logBuckets[k].sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
        });

        // Get latest status for each connector. A connector is experiencing an outage when the template status is false and logs exist
        this.connectorsOutage = {};
        collection.forEach(connnector => {
          const logsCount = this.logBuckets[connnector.type].length;

          if (!templateStatus[connnector.type] && logsCount > 0) {
            // Determine type of outage from last log
            let outageIsPma = false;
            let message = '';
            const logLast = this.logBuckets[connnector.type][logsCount - 1];

            if (logLast.params.messages) {
              message = logLast.params.messages.join('');
              if (message.indexOf('"executionId"') > -1) {
                outageIsPma = true;
              }
            }

            this.connectorsOutage[connnector.type] = outageIsPma;
          }
          // console.log('Connector outage:', connnector.type, templateStatus[connnector.type], logsCount);
        });
      }),
      takeUntil(this.ngUnsubscribe)
    );

    const userLoaded$ = this.user$.pipe(
      filter(Boolean),
      map((user: UserModel) => Boolean(user.isAdmin)),
      tap(isAdmin => {
        this.isAdmin = isAdmin;
      }),
      takeUntil(this.ngUnsubscribe)
    );

    forkJoin([connectorsLoaded$, userLoaded$]).subscribe({
      complete: () => {
        this.loaderDialog.close();
      },
    });
  }

  ngOnDestroy() {
    this.store.dispatch(new StopSyncTemplateStatuses());
  }

  getByTime(connector: string, day: number) {
    return this.logBuckets[connector].filter(log => log.createdAt.getDate() === day);
  }

  logColor(log: EntityLogModel) {
    if (!log.params.messages) {
      return 'orange';
    }

    const message = log.params.messages.join('');
    return message.indexOf('"executionId"') > -1 ? 'red' : 'orange';
  }

  getExecutionId(message: string) {
    const match = message.match(/"executionId":"(.*?)"/);
    if (!match) {
      return null;
    }
    return match[1];
  }

  getLogOffset(log: EntityLogModel) {
    const now = new Date();
    const denominator = now.getDate() === log.createdAt.getDate() ? now.getHours() + now.getMinutes() / 60 : 24;
    return (100 * (log.createdAt.getHours() + log.createdAt.getMinutes() / 60)) / denominator;
  }

  isOmitConnector(connector: string): boolean {
    if (this.connectorsOmit.indexOf(connector) > -1) {
      return true;
    }
    return false;
  }
}
